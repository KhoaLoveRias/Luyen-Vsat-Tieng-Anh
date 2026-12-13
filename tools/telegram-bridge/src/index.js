import crypto from 'node:crypto';
import { Bot, InputFile } from 'grammy';
import { PromptBuffer, formatPromptPreview } from './buffer.js';
import {
  LOCAL_CONFIG_PATH,
  TMP_DIR,
  loadDotEnv,
  loadEnvConfig,
  loadLocalConfig,
  saveLocalConfig
} from './config.js';
import { formatContextTelegramMessage, readAntigravityContext } from './context.js';
import {
  CaffeinateManager,
  activateApp,
  bringAppToFront,
  captureMenuBarCrop,
  captureScreenshot,
  cleanupTmpDir,
  clickAt,
  getMousePosition,
  getSystemStatus,
  hasValidCoords,
  pasteAndSubmit,
  pressEnter,
  sleep
} from './macos.js';
import { executeGitPush, getGitStatus, previewVersionPush, runTestAndBuild } from './project.js';
import { createWhitelistMiddleware, escapeHtml } from './security.js';
import {
  ALL_MENU_BUTTONS,
  BTN,
  LEGACY_PUSH_BUTTON,
  buildMainKeyboard,
  buildPromptConfirmKeyboard,
  buildPushConfirmKeyboard,
  buildWatchStopKeyboard
} from './ui.js';

const WATCH_INTERVAL_MS = 60_000;
const WATCH_MAX_SHOTS = 15;
const MAX_DOCUMENT_BYTES = 1024 * 1024; // 1 MB
const PENDING_TTL_MS = 30 * 60 * 1000;

loadDotEnv();

let config;
try {
  config = loadEnvConfig(process.env);
} catch (err) {
  console.error(`[STARTUP ERROR] ${err.message}`);
  process.exit(1);
}

let localConfig = await loadLocalConfig(LOCAL_CONFIG_PATH);
await cleanupTmpDir(TMP_DIR);

const bot = new Bot(config.botToken);
bot.use(createWhitelistMiddleware(config.allowedUserId));

const promptBuffer = new PromptBuffer(2500);
const caffeinate = new CaffeinateManager();
const pendingPrompts = new Map();
const pendingPushes = new Map();
const activePushIds = new Set();

let projectLock = false;
const watchState = {
  timer: null,
  count: 0,
  chatId: null
};

function prunePending(map) {
  const now = Date.now();
  for (const [id, item] of map.entries()) {
    if (now - item.createdAt > PENDING_TTL_MS) {
      map.delete(id);
    }
  }
}

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('vi-VN', { hour12: false });
}

function formatCoords(coords) {
  if (!coords || !Number.isFinite(Number(coords.x)) || !Number.isFinite(Number(coords.y))) {
    return 'Chưa ghim';
  }
  return `(${Math.round(coords.x)}, ${Math.round(coords.y)})`;
}

async function sendScreenshot(api, chatId, captionPrefix, extra = {}) {
  const shot = await captureScreenshot(TMP_DIR);
  try {
    const caption = `${captionPrefix}\n🖥 Màn hình logic: ${shot.width}×${shot.height} | 🕒 ${formatTime()}`;
    await api.sendPhoto(chatId, new InputFile(shot.filePath), {
      caption,
      ...extra
    });
  } finally {
    await shot.cleanup();
  }
}

async function dispatchPromptToAntigravity(
  api,
  chatId,
  text,
  meta = '',
  { newConversation = false } = {}
) {
  const actionDesc = newConversation
    ? 'đang tạo New Conversation và đẩy vào Antigravity'
    : 'đang đẩy vào Antigravity';
  await api.sendMessage(
    chatId,
    `${newConversation ? '✨' : '📨'} Đã nhận prompt (${text.length} ký tự${meta}) — ${actionDesc}...`
  );
  await pasteAndSubmit({
    text,
    appName: config.appName,
    submitKey: config.submitKey,
    chatCoords: localConfig.chatCoords,
    newChatCoords: newConversation ? localConfig.newChatPoint : null
  });
  await sleep(2500);
  const doneTitle = newConversation
    ? '✅ Đã tạo New Conversation & gửi prompt vào Antigravity'
    : '✅ Đã dán & gửi prompt vào Antigravity';
  await sendScreenshot(api, chatId, doneTitle);
}

async function handleIncomingPrompt(ctx, text, meta = '') {
  if (localConfig.confirmMode) {
    prunePending(pendingPrompts);
    const promptId = crypto.randomUUID().slice(0, 8);
    pendingPrompts.set(promptId, {
      text,
      meta,
      createdAt: Date.now()
    });
    const preview = escapeHtml(formatPromptPreview(text, 200));
    await ctx.reply(
      `📝 <b>Xác nhận trước khi gửi</b>\n` +
        `Độ dài: <b>${text.length}</b> ký tự${escapeHtml(meta)}\n\n` +
        `<b>200 ký tự đầu:</b>\n<pre>${preview}</pre>`,
      {
        parse_mode: 'HTML',
        reply_markup: buildPromptConfirmKeyboard(promptId)
      }
    );
    return;
  }

  await dispatchPromptToAntigravity(ctx.api, ctx.chat.id, text, meta);
}

function stopWatchLoop() {
  if (watchState.timer) {
    clearInterval(watchState.timer);
    watchState.timer = null;
  }
  const wasActive = watchState.count > 0 || watchState.chatId !== null;
  watchState.count = 0;
  watchState.chatId = null;
  return wasActive;
}

async function runWatchTick() {
  if (!watchState.chatId) {
    stopWatchLoop();
    return;
  }
  watchState.count += 1;
  const current = watchState.count;
  const chatId = watchState.chatId;

  try {
    await sendScreenshot(
      bot.api,
      chatId,
      `👀 Theo dõi tiến độ (${current}/${WATCH_MAX_SHOTS})`,
      { reply_markup: buildWatchStopKeyboard() }
    );
  } catch (err) {
    console.error('[Watch] Screenshot failed:', err);
    await bot.api.sendMessage(chatId, `⚠️ Lỗi chụp màn hình khi theo dõi: ${err.message}`).catch(() => {});
  }

  if (current >= WATCH_MAX_SHOTS) {
    stopWatchLoop();
    await bot.api
      .sendMessage(chatId, `⏹ Đã hoàn tất ${WATCH_MAX_SHOTS}/${WATCH_MAX_SHOTS} lần chụp theo dõi và tự động dừng.`)
      .catch(() => {});
  }
}

async function sendMenu(ctx) {
  const modeLabel = localConfig.confirmMode ? 'Confirm (xác nhận trước)' : 'Auto (gửi thẳng)';
  const msg =
    `🤖 <b>V-SAT Antigravity Telegram Bridge</b>\n` +
    `• App: <code>${escapeHtml(config.appName)}</code> | Gửi: <code>${escapeHtml(config.submitKey)}</code>\n` +
    `• Chế độ gửi prompt: <b>${modeLabel}</b>\n` +
    `• Tọa độ ô chat (<code>/setchat</code>): <code>${formatCoords(localConfig.chatCoords)}</code>\n` +
    `• Tọa độ + New Conversation (<code>/setnewchat</code>): <code>${formatCoords(localConfig.newChatPoint)}</code>\n` +
    `• Tọa độ nút Accept (<code>/setaccept</code>): <code>${formatCoords(localConfig.acceptCoords)}</code>\n\n` +
    `<b>Lệnh nhanh:</b>\n` +
    `<code>/ctx</code> · <code>/anti</code> · <code>/ss</code> · <code>/watch</code>\n` +
    `<code>/enter</code> · <code>/cmdenter</code> · <code>/click x y</code>\n` +
    `<code>/setchat</code> · <code>/setnewchat</code> · <code>/setaccept</code> · <code>/mode</code>\n` +
    `<code>/build</code> · <code>/status</code> · <code>/push [ghi chú]</code> · <code>/update [ghi chú]</code>\n` +
    `<code>/awake</code> · <code>/sys</code>\n\n` +
    `💡 Gửi tin nhắn văn bản (hỗ trợ prompt dài tự tách nhiều tin) hoặc file <code>.txt</code>/<code>.md</code> để đẩy vào Antigravity.`;

  await ctx.reply(msg, {
    parse_mode: 'HTML',
    reply_markup: buildMainKeyboard()
  });
}

async function handleScreenshot(ctx) {
  await sendScreenshot(ctx.api, ctx.chat.id, '📸 Ảnh chụp màn hình');
}

async function handleContextCheck(ctx) {
  const result = await readAntigravityContext({ appName: config.appName });
  if (result.status === 'fallback_crop') {
    const shot = await captureMenuBarCrop(TMP_DIR);
    try {
      await ctx.api.sendPhoto(ctx.chat.id, new InputFile(shot.filePath), {
        caption:
          `📊 Không đọc được trực tiếp text Context từ Language Server / Accessibility — ` +
          `gửi ảnh thanh menu bar để bạn xem trực tiếp.\n🕒 ${formatTime()}`
      });
    } finally {
      await shot.cleanup();
    }
    return;
  }

  await ctx.reply(formatContextTelegramMessage(result), { parse_mode: 'HTML' });
}

async function handleBringAntiToFront(ctx) {
  await bringAppToFront(config.appName);
  await sendScreenshot(
    ctx.api,
    ctx.chat.id,
    `🪟 Đã bật và đưa cửa sổ ${config.appName} lên phía trước`
  );
}

async function handleWatchToggle(ctx) {
  if (watchState.timer) {
    stopWatchLoop();
    await ctx.reply('⏹ Đã tắt chế độ theo dõi tiến độ.');
    return;
  }

  watchState.count = 0;
  watchState.chatId = ctx.chat.id;
  await ctx.reply(
    `👀 Bắt đầu theo dõi tiến độ mỗi 60 giây (tối đa ${WATCH_MAX_SHOTS} lần).`
  );
  await runWatchTick();

  if (watchState.chatId && watchState.count < WATCH_MAX_SHOTS) {
    watchState.timer = setInterval(() => {
      void runWatchTick();
    }, WATCH_INTERVAL_MS);
  }
}

async function handlePressEnter(ctx, useCmd) {
  await pressEnter({ appName: config.appName, useCmd });
  await sleep(1500);
  const label = useCmd ? '⌘+Enter' : 'Enter';
  await sendScreenshot(ctx.api, ctx.chat.id, `⏎ Đã bấm ${label} trong ${config.appName}`);
}

async function handlePinCoordinate(ctx, key, label) {
  await ctx.reply(
    `🎯 Đưa con trỏ chuột trên MacBook tới vị trí <b>${label}</b> trong vòng <b>3 giây</b>...`,
    { parse_mode: 'HTML' }
  );
  await sleep(3000);
  const pos = await getMousePosition();
  localConfig = await saveLocalConfig({ [key]: pos }, LOCAL_CONFIG_PATH);
  await ctx.reply(
    `✅ Đã lưu tọa độ <b>${label}</b>: <code>(${pos.x}, ${pos.y})</code>`,
    { parse_mode: 'HTML' }
  );
}

async function handleAcceptClick(ctx) {
  const coords = localConfig.acceptCoords;
  if (!coords || !Number.isFinite(Number(coords.x)) || !Number.isFinite(Number(coords.y))) {
    await ctx.reply('⚠️ Chưa ghim tọa độ nút Accept. Hãy di chuột lên nút Accept trên MacBook rồi gõ /setaccept.');
    return;
  }
  await activateApp(config.appName);
  await clickAt(coords.x, coords.y);
  await sleep(1500);
  await sendScreenshot(
    ctx.api,
    ctx.chat.id,
    `✅ Đã click Accept tại (${Math.round(coords.x)}, ${Math.round(coords.y)})`
  );
}

async function handleBuild(ctx) {
  if (projectLock) {
    await ctx.reply('⏳ Đang có tác vụ Build/Push khác đang chạy. Vui lòng đợi hoàn tất.');
    return;
  }

  projectLock = true;
  try {
    await ctx.reply('🧪 Đang chạy `npm run test:parser && npm run build`...', {
      parse_mode: 'Markdown'
    });
    const result = await runTestAndBuild(config.projectRoot);
    if (result.ok) {
      await ctx.reply(
        `✅ <b>PASS</b> — <code>test:parser</code> &amp; <code>build</code> thành công trong <b>${result.durationSec}s</b>.`,
        { parse_mode: 'HTML' }
      );
      return;
    }

    const tail = escapeHtml(result.tailLogs || 'Không có log chi tiết.');
    await ctx.reply(
      `❌ <b>FAIL</b> tại bước <code>${escapeHtml(result.failedStep)}</code> (${result.durationSec}s)\n\n` +
        `<pre>${tail}</pre>`,
      { parse_mode: 'HTML' }
    );
  } finally {
    projectLock = false;
  }
}

async function handleGitStatus(ctx) {
  const status = await getGitStatus(config.projectRoot);
  const lines = status.shortBranchOutput.split(/\r?\n/);
  const preview = lines.slice(0, 35).join('\n');
  const truncated = lines.length > 35 ? `\n... (+${lines.length - 35} dòng nữa)` : '';
  const warnText = status.scanResult.safe
    ? ''
    : `\n\n⚠️ <b>Cảnh báo file nhạy cảm:</b>\n<code>${escapeHtml(status.scanResult.blockedFiles.join('\n'))}</code>`;

  await ctx.reply(
    `📊 <b>Git Status</b>\n<pre>${escapeHtml(preview + truncated)}</pre>${warnText}`,
    { parse_mode: 'HTML' }
  );
}

async function handleGitPushRequest(ctx, customMessage = '') {
  if (projectLock) {
    await ctx.reply('⏳ Đang có tác vụ Build/Push khác đang chạy. Vui lòng đợi hoàn tất.');
    return;
  }

  const releaseNotes = customMessage.trim();
  const status = await getGitStatus(config.projectRoot);

  if (!status.scanResult.safe) {
    await ctx.reply(
      `🛑 <b>TỪ CHỐI PUSH — Phát hiện file nhạy cảm trong vùng Git:</b>\n` +
        `<pre>${escapeHtml(status.scanResult.blockedFiles.join('\n'))}</pre>\n` +
        `Vui lòng xóa hoặc đưa các file này vào <code>.gitignore</code> trước khi push.`,
      { parse_mode: 'HTML' }
    );
    return;
  }

  if (status.changedFileCount === 0 && status.aheadCount === 0) {
    await ctx.reply('✅ Hiện không có thay đổi nào mới để cập nhật lên remote.');
    return;
  }

  let versionPreview = null;
  try {
    versionPreview = await previewVersionPush(
      config.projectRoot,
      releaseNotes,
      status.unpushedRange
    );
  } catch (err) {
    await ctx.reply(`❌ Không thể kiểm tra phiên bản cập nhật: <code>${escapeHtml(err.message)}</code>`, {
      parse_mode: 'HTML'
    });
    return;
  }

  prunePending(pendingPushes);
  const pushId = crypto.randomUUID().slice(0, 8);
  pendingPushes.set(pushId, {
    releaseNotes,
    currentLabel: versionPreview.currentLabel,
    nextLabel: versionPreview.nextLabel,
    transitionLabel: versionPreview.transitionLabel,
    createdAt: Date.now()
  });

  const highlightsHtml = (versionPreview.highlights || [])
    .map((h) => `• ${escapeHtml(h)}`)
    .join('\n');

  const previewSource = status.shortStatusOutput || status.unpushedCommits || '';
  const allPreviewLines = previewSource ? previewSource.split(/\r?\n/) : [];
  const previewLines = allPreviewLines.slice(0, 15).join('\n');
  const moreCount = Math.max(0, allPreviewLines.length - 15);
  const moreText = moreCount > 0 ? `\n... (+${moreCount} dòng nữa)` : '';
  const previewTitle = status.shortStatusOutput ? 'Thay đổi chưa commit' : 'Commit chờ đẩy';
  const noteLine = releaseNotes ? `📝 Ghi chú: <code>${escapeHtml(releaseNotes)}</code>\n` : '';

  await ctx.reply(
    `🚀 <b>Chọn chế độ cập nhật lên remote</b>\n` +
      `📂 Trạng thái: <b>${status.changedFileCount}</b> file đang thay đổi · <b>${status.aheadCount}</b> commit chờ đẩy\n` +
      `🏷 Phiên bản hiện tại: <b>${escapeHtml(versionPreview.currentLabel)}</b>\n` +
      `🔔 Nếu có thông báo: <b>${escapeHtml(versionPreview.transitionLabel)}</b> (bật pop-up)\n` +
      `🔕 Nếu không thông báo: giữ nguyên <b>${escapeHtml(versionPreview.currentLabel)}</b> (không pop-up)\n` +
      `${noteLine}\n` +
      `✨ <b>Highlight dự kiến nếu bật thông báo:</b>\n${highlightsHtml}\n\n` +
      (previewLines
        ? `<b>${previewTitle}:</b>\n<pre>${escapeHtml(previewLines + moreText)}</pre>`
        : ''),
    {
      parse_mode: 'HTML',
      reply_markup: buildPushConfirmKeyboard(pushId)
    }
  );
}

async function handleToggleMode(ctx) {
  const nextConfirm = !Boolean(localConfig.confirmMode);
  localConfig = await saveLocalConfig({ confirmMode: nextConfirm }, LOCAL_CONFIG_PATH);
  const label = nextConfirm ? 'Confirm (xác nhận trước khi gửi)' : 'Auto (gửi thẳng vào Antigravity)';
  await ctx.reply(`⚙️ Đã chuyển chế độ gửi prompt sang: <b>${label}</b>`, {
    parse_mode: 'HTML'
  });
}

async function handleAwakeToggle(ctx) {
  const active = caffeinate.toggle();
  await ctx.reply(
    active
      ? '☕ Đã <b>BẬT</b> chống ngủ màn hình (<code>caffeinate -dimsu</code>).'
      : '💤 Đã <b>TẮT</b> giữ máy thức.',
    { parse_mode: 'HTML' }
  );
}

async function handleSystemStatus(ctx) {
  const st = await getSystemStatus({
    appName: config.appName,
    caffeinateActive: caffeinate.isActive()
  });
  await ctx.reply(
    `🔋 <b>Pin / Nguồn:</b> ${escapeHtml(st.batteryText)}\n` +
      `☕ <b>Giữ máy thức:</b> ${st.caffeinateActive ? 'Đang BẬT' : 'Đang TẮT'}\n` +
      `🤖 <b>${escapeHtml(config.appName)}:</b> ${st.antigravityRunning ? 'Đang mở' : 'Không chạy'}\n` +
      `⚡ <b>Vite dev server:</b> ${st.viteRunning ? 'Đang chạy' : 'Đang tắt'}`,
    { parse_mode: 'HTML' }
  );
}

// Commands
bot.command(['start', 'help', 'menu'], sendMenu);
bot.command(['ctx', 'context'], handleContextCheck);
bot.command(['open', 'anti'], handleBringAntiToFront);
bot.command('ss', handleScreenshot);
bot.command('watch', handleWatchToggle);
bot.command('enter', (ctx) => handlePressEnter(ctx, false));
bot.command('cmdenter', (ctx) => handlePressEnter(ctx, true));
bot.command('setchat', (ctx) => handlePinCoordinate(ctx, 'chatCoords', 'Ô nhập chat'));
bot.command('setnewchat', (ctx) => handlePinCoordinate(ctx, 'newChatPoint', 'Nút + New Conversation'));
bot.command('setaccept', (ctx) => handlePinCoordinate(ctx, 'acceptCoords', 'Nút Accept'));
bot.command('accept', handleAcceptClick);
bot.command('mode', handleToggleMode);
bot.command('build', handleBuild);
bot.command('status', handleGitStatus);
bot.command('awake', handleAwakeToggle);
bot.command('sys', handleSystemStatus);

bot.command('click', async (ctx) => {
  const rawArgs = (ctx.match || '').trim();
  const match = rawArgs.match(/^(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)$/);
  if (!match) {
    await ctx.reply('⚠️ Cú pháp đúng: <code>/click x y</code> (ví dụ: <code>/click 640 420</code>)', {
      parse_mode: 'HTML'
    });
    return;
  }
  const x = Math.round(Number(match[1]));
  const y = Math.round(Number(match[2]));
  await clickAt(x, y);
  await sleep(1500);
  await sendScreenshot(ctx.api, ctx.chat.id, `🖱 Đã click tại (${x}, ${y})`);
});

bot.command(['push', 'update'], async (ctx) => {
  await handleGitPushRequest(ctx, ctx.match || '');
});

// Reply Keyboard Button Handlers (registered BEFORE catch-all message:text)
bot.hears(BTN.SCREENSHOT, handleScreenshot);
bot.hears(BTN.WATCH, handleWatchToggle);
bot.hears(BTN.CONTEXT, handleContextCheck);
bot.hears(BTN.OPEN_ANTI, handleBringAntiToFront);
bot.hears(BTN.ENTER, (ctx) => handlePressEnter(ctx, config.submitKey === 'cmd+enter'));
bot.hears(BTN.ACCEPT, handleAcceptClick);
bot.hears(BTN.BUILD, handleBuild);
bot.hears([BTN.PUSH, LEGACY_PUSH_BUTTON], (ctx) => handleGitPushRequest(ctx, ''));
bot.hears(BTN.STATUS, handleGitStatus);
bot.hears(BTN.AWAKE, handleAwakeToggle);
bot.hears(BTN.SYS, handleSystemStatus);
bot.hears(BTN.MODE, handleToggleMode);

// Inline Callback Queries
bot.callbackQuery(/^prompt:(send|newchat|anti|cancel):([a-f0-9-]+)$/, async (ctx) => {
  const action = ctx.match[1];
  const promptId = ctx.match[2];
  const item = pendingPrompts.get(promptId);

  if (!item) {
    await ctx.answerCallbackQuery();
    await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});
    await ctx.reply('⚠️ Yêu cầu xác nhận prompt này đã hết hạn hoặc đã được xử lý.');
    return;
  }

  if (action === 'anti') {
    item.createdAt = Date.now();
    await ctx.answerCallbackQuery({ text: `Đang bật ${config.appName}...` });
    await bringAppToFront(config.appName);
    await sendScreenshot(
      ctx.api,
      ctx.chat.id,
      `🪟 Đã bật cửa sổ ${config.appName}. Bạn có thể bấm "🚀 Gửi chat hiện tại" hoặc "✨ Gửi New Conversation" ở bảng xác nhận phía trên.`
    );
    return;
  }

  if (action === 'newchat' && !hasValidCoords(localConfig.newChatPoint)) {
    item.createdAt = Date.now();
    await ctx.answerCallbackQuery({ text: 'Chưa ghim tọa độ /setnewchat!' });
    await bringAppToFront(config.appName);
    await ctx.reply(
      `⚠️ Chưa ghim tọa độ nút <b>+ New Conversation</b>.\n\n` +
        `1️⃣ Di con trỏ chuột trên MacBook lên nút <b>+ New Conversation</b> (góc trên cột bên trái của ${escapeHtml(config.appName)}).\n` +
        `2️⃣ Gửi lệnh <code>/setnewchat</code> (chỉ cần ghim 1 lần).\n` +
        `3️⃣ Prompt của bạn <b>vẫn được giữ nguyên</b> ở bảng xác nhận phía trên — ghim xong chỉ cần bấm lại <b>✨ Gửi New Conversation</b>!`,
      { parse_mode: 'HTML' }
    );
    return;
  }

  pendingPrompts.delete(promptId);
  await ctx.answerCallbackQuery();
  await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});

  if (action === 'cancel') {
    await ctx.reply('❌ Đã hủy gửi prompt.');
    return;
  }

  await dispatchPromptToAntigravity(ctx.api, ctx.chat.id, item.text, item.meta, {
    newConversation: action === 'newchat'
  });
});

bot.callbackQuery('watch:stop', async (ctx) => {
  await ctx.answerCallbackQuery({ text: 'Đã dừng theo dõi' });
  await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});
  const stopped = stopWatchLoop();
  if (stopped) {
    await ctx.reply('⏹ Đã dừng chế độ theo dõi tiến độ.');
  }
});

async function editPushMessage(ctx, htmlText) {
  try {
    await ctx.editMessageText(htmlText, {
      parse_mode: 'HTML',
      reply_markup: undefined
    });
  } catch {
    await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});
    await ctx.reply(htmlText, { parse_mode: 'HTML' });
  }
}

bot.callbackQuery(/^push:(notify|silent|cancel):([a-f0-9-]+)$/, async (ctx) => {
  const action = ctx.match[1];
  const pushId = ctx.match[2];

  if (activePushIds.has(pushId)) {
    await ctx.answerCallbackQuery({ text: '⏳ Đang xử lý yêu cầu cập nhật này...' }).catch(() => {});
    return;
  }

  const item = pendingPushes.get(pushId);
  pendingPushes.delete(pushId);

  if (!item) {
    await ctx.answerCallbackQuery().catch(() => {});
    await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});
    await ctx.reply('⚠️ Phiên xác nhận cập nhật này đã hết hạn hoặc đã được xử lý.');
    return;
  }

  if (action === 'cancel') {
    await ctx.answerCallbackQuery({ text: 'Đã hủy' }).catch(() => {});
    await editPushMessage(ctx, 'Đã hủy thao tác cập nhật.');
    return;
  }

  if (projectLock) {
    await ctx.answerCallbackQuery({ text: 'Đang có tác vụ khác chạy' }).catch(() => {});
    await editPushMessage(
      ctx,
      '⏳ Đang có tác vụ Build/Push khác đang chạy. Vui lòng gõ <code>/push</code> hoặc <code>/update</code> lại sau khi hoàn tất.'
    );
    return;
  }

  projectLock = true;
  activePushIds.add(pushId);
  try {
    const modeTitle =
      action === 'notify'
        ? `⏳ <b>Đang cập nhật có thông báo</b> (${escapeHtml(item.transitionLabel)})...\n• Tăng phiên bản <code>src/data/changelog.json</code>\n• Commit &amp; đẩy lên remote...`
        : `⏳ <b>Đang cập nhật không thông báo</b> (giữ nguyên <b>${escapeHtml(item.currentLabel)}</b>)...\n• Commit thay đổi (nếu có) &amp; đẩy im lặng lên remote...`;

    await ctx.answerCallbackQuery({
      text: action === 'notify' ? 'Đang cập nhật có thông báo...' : 'Đang cập nhật không thông báo...'
    }).catch(() => {});
    await editPushMessage(ctx, modeTitle);

    const res = await executeGitPush(config.projectRoot, {
      mode: action,
      releaseNotes: item.releaseNotes
    });

    if (!res.ok) {
      if (res.reason === 'sensitive_files') {
        await ctx.reply(
          `🛑 <b>Đã chặn Push vì phát hiện file nhạy cảm:</b>\n<pre>${escapeHtml(
            res.blockedFiles.join('\n')
          )}</pre>`,
          { parse_mode: 'HTML' }
        );
        return;
      }

      await ctx.reply(
        `❌ <b>Cập nhật thất bại:</b>\n<pre>${escapeHtml(res.output || 'Lỗi không xác định')}</pre>`,
        { parse_mode: 'HTML' }
      );
      return;
    }

    if (res.nothingToPush) {
      await ctx.reply(res.output);
      return;
    }

    const summaryBlock = res.commitSummary
      ? `\n\n<b>Tóm tắt commit vừa push:</b>\n<pre>${escapeHtml(res.commitSummary)}</pre>`
      : '';

    if (action === 'silent') {
      await ctx.reply(
        `✅ Đã cập nhật không thông báo thành công (giữ nguyên phiên bản ${escapeHtml(
          res.versionLabel
        )}, không hiện pop-up cho người dùng).${summaryBlock}`,
        { parse_mode: 'HTML' }
      );
      return;
    }

    const highlightsHtml = (res.highlights || [])
      .map((h) => `• ${escapeHtml(h)}`)
      .join('\n');

    await ctx.reply(
      `✅ <b>Đã cập nhật có thông báo thành công!</b>\n` +
        `🏷 Phiên bản mới: <b>${escapeHtml(res.transitionLabel)}</b>\n\n` +
        `✨ <b>Highlight hiện trên pop-up cho user:</b>\n${highlightsHtml}` +
        `${summaryBlock}`,
      { parse_mode: 'HTML' }
    );
  } finally {
    activePushIds.delete(pushId);
    projectLock = false;
  }
});

// Document (.txt / .md) Prompt Support
bot.on('message:document', async (ctx) => {
  const doc = ctx.message.document;
  const fileName = (doc.file_name || '').toLowerCase();
  if (!fileName.endsWith('.txt') && !fileName.endsWith('.md')) {
    await ctx.reply('⚠️ Chỉ hỗ trợ nhận file prompt định dạng `.txt` hoặc `.md`.', {
      parse_mode: 'Markdown'
    });
    return;
  }

  if (doc.file_size && doc.file_size > MAX_DOCUMENT_BYTES) {
    await ctx.reply('⚠️ File quá lớn (giới hạn tối đa 1 MB).');
    return;
  }

  const file = await ctx.getFile();
  if (!file.file_path) {
    await ctx.reply('❌ Không lấy được đường dẫn tải file từ Telegram.');
    return;
  }

  const downloadUrl = `https://api.telegram.org/file/bot${config.botToken}/${file.file_path}`;
  const response = await fetch(downloadUrl);
  if (!response.ok) {
    await ctx.reply(`❌ Tải file thất bại (HTTP ${response.status}).`);
    return;
  }

  const content = await response.text();
  if (!content.trim()) {
    await ctx.reply('⚠️ File prompt trống.');
    return;
  }

  await handleIncomingPrompt(ctx, content, ` · file ${doc.file_name}`);
});

// Plain text messages -> Auto-buffer 2.5s before sending to Antigravity
bot.on('message:text', async (ctx) => {
  const text = ctx.message.text;
  if (text.startsWith('/')) {
    await ctx.reply('❓ Lệnh không hợp lệ. Gõ /menu để xem danh sách lệnh.');
    return;
  }
  if (ALL_MENU_BUTTONS.has(text)) {
    return;
  }

  promptBuffer.push(ctx.from.id, text, async ({ text: combined, chunkCount }) => {
    const meta = chunkCount > 1 ? ` · gộp ${chunkCount} đoạn` : '';
    await handleIncomingPrompt(ctx, combined, meta);
  });
});

bot.catch((err) => {
  console.error('[Bot Error]', err.error || err);
});

async function shutdown(signal) {
  console.log(`\n[Telegram Bridge] Đang dừng (${signal})...`);
  stopWatchLoop();
  promptBuffer.clearAll();
  caffeinate.stop();
  await cleanupTmpDir(TMP_DIR).catch(() => {});
  await bot.stop();
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

console.log(
  `[Telegram Bridge] Đang khởi động (long polling)...\n` +
    `  - ALLOWED_USER_ID: ${config.allowedUserId}\n` +
    `  - ANTIGRAVITY_APP_NAME: ${config.appName} (${config.submitKey})\n` +
    `  - PROJECT_ROOT: ${config.projectRoot}`
);

await bot.start({
  onStart: (botInfo) => {
    console.log(`[Telegram Bridge] Sẵn sàng! Bot: @${botInfo.username}`);
  }
});
