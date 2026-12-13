import assert from 'node:assert/strict';
import { execFile as execFileCb } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { PromptBuffer, formatPromptPreview } from '../src/buffer.js';
import { BRIDGE_ROOT, loadEnvConfig, loadLocalConfig, saveLocalConfig } from '../src/config.js';
import {
  formatCompactTokens,
  formatContextTelegramMessage,
  parseMonitorCliOutput,
  parseTrajectoryContext,
  readAntigravityContext
} from '../src/context.js';
import {
  getMousePosition,
  getScreenLogicalSize,
  getSystemStatus,
  hasValidCoords,
  parseBatteryOutput,
  sleep
} from '../src/macos.js';
import {
  executeGitPush,
  getGitStatus,
  previewVersionPush,
  tailLines
} from '../src/project.js';
import { createWhitelistMiddleware, isAllowedUser, scanSensitiveFiles } from '../src/security.js';
import {
  ALL_MENU_BUTTONS,
  BTN,
  LEGACY_PUSH_BUTTON,
  buildMainKeyboard,
  buildPromptConfirmKeyboard,
  buildPushConfirmKeyboard
} from '../src/ui.js';

const execFile = promisify(execFileCb);

test('isAllowedUser enforces strict numeric match', () => {
  assert.equal(isAllowedUser(123456789, '123456789'), true);
  assert.equal(isAllowedUser('123456789', '123456789'), true);
  assert.equal(isAllowedUser(999999999, '123456789'), false);
  assert.equal(isAllowedUser(undefined, '123456789'), false);
  assert.equal(isAllowedUser(123456789, ''), false);
  assert.equal(isAllowedUser('abc', 'abc'), false);
});

test('createWhitelistMiddleware blocks unauthorized user silently and allows owner', async () => {
  const warnings = [];
  const logger = { warn: (msg) => warnings.push(msg) };
  const middleware = createWhitelistMiddleware('777888999', logger);

  let nextCalled = false;
  let replied = false;
  let callbackAnswered = false;

  await middleware(
    {
      from: { id: 111222333, username: 'intruder' },
      update: { update_id: 1, message: {} },
      reply: async () => {
        replied = true;
      },
      answerCallbackQuery: async () => {
        callbackAnswered = true;
      }
    },
    async () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, false);
  assert.equal(replied, false);
  assert.equal(callbackAnswered, false);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /111222333/);

  await middleware(
    {
      from: { id: 777888999, username: 'owner' },
      update: { update_id: 2, message: {} }
    },
    async () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, true);
});

test('loadEnvConfig validates required fields and resolves PROJECT_ROOT', () => {
  assert.throws(
    () => loadEnvConfig({ ALLOWED_USER_ID: '12345' }),
    /TELEGRAM_BOT_TOKEN/
  );
  assert.throws(
    () => loadEnvConfig({ TELEGRAM_BOT_TOKEN: 'tok' }),
    /ALLOWED_USER_ID/
  );
  assert.throws(
    () => loadEnvConfig({ TELEGRAM_BOT_TOKEN: 'tok', ALLOWED_USER_ID: 'not-a-number' }),
    /ALLOWED_USER_ID/
  );
  assert.throws(
    () =>
      loadEnvConfig({
        TELEGRAM_BOT_TOKEN: 'tok',
        ALLOWED_USER_ID: '12345',
        SUBMIT_KEY: 'space'
      }),
    /SUBMIT_KEY/
  );

  const cfg = loadEnvConfig({
    TELEGRAM_BOT_TOKEN: '123:abc',
    ALLOWED_USER_ID: '987654321',
    ANTIGRAVITY_APP_NAME: 'Antigravity',
    SUBMIT_KEY: 'cmd+enter',
    PROJECT_ROOT: '../..'
  });

  assert.equal(cfg.botToken, '123:abc');
  assert.equal(cfg.allowedUserId, '987654321');
  assert.equal(cfg.appName, 'Antigravity');
  assert.equal(cfg.submitKey, 'cmd+enter');
  assert.equal(cfg.projectRoot, path.resolve(BRIDGE_ROOT, '../..'));
});

test('PromptBuffer merges rapid chunks in arrival order and supports clear()', async () => {
  const buffer = new PromptBuffer(60);
  const flushed = [];

  buffer.push(1001, 'Phần 1 tiếng Việt có dấu', (res) => flushed.push(res));
  await sleep(20);
  buffer.push(1001, 'Phần 2 Markdown ```js\nconsole.log(1)\n```', (res) => flushed.push(res));
  await sleep(20);
  buffer.push(1001, 'Phần 3 kết thúc', (res) => flushed.push(res));

  await sleep(110);
  assert.equal(flushed.length, 1);
  assert.equal(flushed[0].chunkCount, 3);
  assert.equal(
    flushed[0].text,
    'Phần 1 tiếng Việt có dấu\nPhần 2 Markdown ```js\nconsole.log(1)\n```\nPhần 3 kết thúc'
  );

  let cancelledFired = false;
  buffer.push(1002, 'should cancel', () => {
    cancelledFired = true;
  });
  buffer.clear(1002);
  await sleep(100);
  assert.equal(cancelledFired, false);
});

test('scanSensitiveFiles blocks secrets even on first line with leading space and allows .env.example', () => {
  const dirtyPorcelain = [
    ' M src/App.jsx',
    '?? tools/telegram-bridge/.env',
    '?? tools/telegram-bridge/config.local.json',
    '?? tools/key-generator/serviceAccountKey.json',
    'A  certs/deploy.pem',
    'R  notes.txt -> .env.production'
  ].join('\n');

  const dirtyResult = scanSensitiveFiles(dirtyPorcelain);
  assert.equal(dirtyResult.safe, false);
  assert.deepEqual(dirtyResult.blockedFiles, [
    'tools/telegram-bridge/.env',
    'tools/telegram-bridge/config.local.json',
    'tools/key-generator/serviceAccountKey.json',
    'certs/deploy.pem',
    '.env.production'
  ]);

  const cleanPorcelain = [
    ' M .gitignore',
    ' M src/App.jsx',
    '?? tools/telegram-bridge/.env.example',
    '?? tools/telegram-bridge/src/index.js'
  ].join('\n');

  const cleanResult = scanSensitiveFiles(cleanPorcelain);
  assert.equal(cleanResult.safe, true);
  assert.deepEqual(cleanResult.blockedFiles, []);
});

test('parseBatteryOutput handles laptop battery and AC-only Mac formats', () => {
  const laptopCharging =
    "Now drawing from 'AC Power'\n -InternalBattery-0 (id=123)\t82%; charging; 0:45 remaining present: true";
  assert.equal(parseBatteryOutput(laptopCharging), '82% — Đang sạc (AC), còn 0:45');

  const laptopDischarging =
    "Now drawing from 'Battery Power'\n -InternalBattery-0 (id=123)\t64%; discharging; 3:12 remaining present: true";
  assert.equal(parseBatteryOutput(laptopDischarging), '64% — Đang dùng pin, còn 3:12');

  const acOnly = "Now drawing from 'AC Power'\n";
  assert.equal(parseBatteryOutput(acOnly), 'Nguồn AC (không có pin / Mac để bàn)');
});

test('formatPromptPreview and tailLines helpers behave cleanly', () => {
  assert.equal(formatPromptPreview('abc', 200), 'abc');
  assert.equal(formatPromptPreview('abcdef', 3), 'abc...');
  assert.equal(tailLines('1\n2\n3\n4', 2), '3\n4');
});

test('macOS native JXA and pmset read-only checks succeed', async () => {
  const screen = await getScreenLogicalSize();
  assert.ok(Number.isFinite(screen.width) && screen.width > 0);
  assert.ok(Number.isFinite(screen.height) && screen.height > 0);

  const mouse = await getMousePosition();
  assert.ok(Number.isFinite(mouse.x));
  assert.ok(Number.isFinite(mouse.y));

  const sys = await getSystemStatus({ appName: 'Antigravity', caffeinateActive: false });
  assert.equal(typeof sys.batteryText, 'string');
  assert.ok(sys.batteryText.length > 0);
  assert.equal(typeof sys.antigravityRunning, 'boolean');
  assert.equal(typeof sys.viteRunning, 'boolean');
});

test('context parsing, formatting, and high-usage suggestion work cleanly', () => {
  assert.equal(formatCompactTokens(0), '0');
  assert.equal(formatCompactTokens(66_400), '66k');
  assert.equal(formatCompactTokens(512_000), '512k');
  assert.equal(formatCompactTokens(1_250_000), '1.3M');

  const lowCtx = parseTrajectoryContext({
    cascadeId: 'abc-123',
    summary: { annotations: { title: 'Test Session' } },
    trajectory: {
      generatorMetadata: [
        {
          chatModel: {
            model: 'MODEL_PLACEHOLDER_M427',
            modelDisplayName: 'Gemini 4 Carbon (High)',
            usage: { inputTokens: 16_000, cacheReadTokens: 48_000, outputTokens: 2_000 },
            chatStartMetadata: {
              contextWindowMetadata: { maxContextTokens: 512_000, estimatedTokensUsed: 65_000 }
            }
          }
        }
      ]
    }
  });

  assert.equal(lowCtx.pctInt, 13);
  assert.equal(lowCtx.menuBarLabel, 'Ctx: 13% • 66k/512k');
  const lowMsg = formatContextTelegramMessage({ status: 'ok', ...lowCtx });
  assert.match(lowMsg, /Context hiện tại: 13%/);
  assert.match(lowMsg, /66k \/ 512k/);
  assert.doesNotMatch(lowMsg, /Gửi New Conversation/);

  const highCtx = parseTrajectoryContext({
    cascadeId: 'abc-456',
    summary: { summary: 'Heavy Session' },
    trajectory: {
      generatorMetadata: [
        {
          chatModel: {
            model: 'MODEL_PLACEHOLDER_M427',
            usage: { inputTokens: 100_000, cacheReadTokens: 290_000, outputTokens: 10_000 },
            chatStartMetadata: { contextWindowMetadata: { maxContextTokens: 512_000 } }
          }
        }
      ]
    }
  });
  assert.equal(highCtx.pctInt, 78);
  const highMsg = formatContextTelegramMessage({ status: 'ok', ...highCtx });
  assert.match(highMsg, /Gửi New Conversation/);

  const offlineMsg = formatContextTelegramMessage({
    status: 'offline',
    reason: 'Antigravity chưa mở'
  });
  assert.match(offlineMsg, /đang đóng/);

  const parsedCli = parseMonitorCliOutput(
    'MenuBar: Ctx: 28% • 144k/512k [GREEN]\nSession: My Chat (11111111-1111-1111-1111-111111111111)\nModel: Gemini 4\nTokens: 143581 / 512000 (28.0%) | CacheHit: 97.9%'
  );
  assert.equal(parsedCli.status, 'ok');
  assert.equal(parsedCli.pctInt, 28);
  assert.equal(parsedCli.usedShort, '144k');
  assert.equal(parsedCli.maxShort, '512k');
});

test('readAntigravityContext returns offline cleanly when no daemon or probes exist', async () => {
  const emptyHome = await fs.mkdtemp(path.join(os.tmpdir(), 'tg-ctx-empty-'));
  try {
    const res = await readAntigravityContext({
      appName: 'Antigravity',
      env: {},
      homeDir: emptyHome,
      skipSystemProbes: true
    });
    assert.equal(res.status, 'offline');
  } finally {
    await fs.rm(emptyHome, { recursive: true, force: true });
  }
});

test('UI keyboards include Context, Bring Anti to front, and 4 confirm buttons', () => {
  const mainBuilt = buildMainKeyboard().build();
  const flatMain = mainBuilt.flat().map((b) => b.text);
  assert.ok(flatMain.includes(BTN.CONTEXT));
  assert.ok(flatMain.includes(BTN.OPEN_ANTI));

  const confirmRows = buildPromptConfirmKeyboard('1234abcd').inline_keyboard;
  assert.equal(confirmRows.length, 2);
  assert.equal(confirmRows[0].length, 2);
  assert.equal(confirmRows[1].length, 2);
  assert.deepEqual(
    confirmRows[0].map((b) => [b.text, b.callback_data]),
    [
      ['🚀 Gửi chat hiện tại', 'prompt:send:1234abcd'],
      ['✨ Gửi New Conversation', 'prompt:newchat:1234abcd']
    ]
  );
  assert.deepEqual(
    confirmRows[1].map((b) => [b.text, b.callback_data]),
    [
      ['🪟 Bật tab Anti', 'prompt:anti:1234abcd'],
      ['❌ Hủy', 'prompt:cancel:1234abcd']
    ]
  );
});

test('saveLocalConfig persists newChatPoint and hasValidCoords validates it', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tg-cfg-'));
  const cfgPath = path.join(tmpDir, 'config.local.json');
  try {
    assert.equal(hasValidCoords(null), false);
    assert.equal(hasValidCoords({ x: -1, y: 10 }), false);
    assert.equal(hasValidCoords({ x: 84, y: 92 }), true);

    await saveLocalConfig({ newChatPoint: { x: 84, y: 92 }, confirmMode: true }, cfgPath);
    const loaded = await loadLocalConfig(cfgPath);
    assert.deepEqual(loaded.newChatPoint, { x: 84, y: 92 });
    assert.equal(loaded.confirmMode, true);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('UI push keyboard renders 3 rows and supports legacy button text', () => {
  assert.equal(BTN.PUSH, '🚀 Update / Push');
  assert.equal(ALL_MENU_BUTTONS.has(BTN.PUSH), true);
  assert.equal(ALL_MENU_BUTTONS.has(LEGACY_PUSH_BUTTON), true);

  const mainBuilt = buildMainKeyboard().build();
  const flatMain = mainBuilt.flat().map((b) => b.text);
  assert.ok(flatMain.includes(BTN.PUSH));

  const pushRows = buildPushConfirmKeyboard('abcd1234').inline_keyboard;
  assert.equal(pushRows.length, 3);
  assert.deepEqual(
    pushRows.map((row) => row.map((b) => [b.text, b.callback_data])),
    [
      [['🔔 Cập nhật có thông báo', 'push:notify:abcd1234']],
      [['🔕 Cập nhật không thông báo', 'push:silent:abcd1234']],
      [['❌ Hủy', 'push:cancel:abcd1234']]
    ]
  );
});

test('pre-push hook exits 0 cleanly when SKIP_VERSION_BUMP=1', async () => {
  const repoRoot = path.resolve(BRIDGE_ROOT, '../..');
  const hookPath = path.join(repoRoot, '.githooks', 'pre-push');
  const res = await execFile(hookPath, ['origin', 'https://example.com'], {
    cwd: repoRoot,
    env: { ...process.env, SKIP_VERSION_BUMP: '1' }
  });
  assert.equal(typeof res.stdout, 'string');
});

test('git push flow handles clean, dirty, unpushed-only states and notify/silent modes with hooks active', async () => {
  const repoRoot = path.resolve(BRIDGE_ROOT, '../..');
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'tg-push-e2e-'));
  const bareDir = path.join(tmpRoot, 'remote.git');
  const workDir = path.join(tmpRoot, 'work');

  const git = (args, cwd = workDir) => execFile('git', args, { cwd });

  try {
    await execFile('git', ['init', '--bare', '--initial-branch=main', bareDir]);
    await execFile('git', ['init', '--initial-branch=main', workDir]);
    await git(['config', 'user.name', 'Test Bot']);
    await git(['config', 'user.email', 'test@example.com']);
    await git(['remote', 'add', 'origin', bareDir]);

    await fs.mkdir(path.join(workDir, '.githooks'), { recursive: true });
    await fs.mkdir(path.join(workDir, 'scripts'), { recursive: true });
    await fs.mkdir(path.join(workDir, 'src', 'data'), { recursive: true });

    await fs.copyFile(
      path.join(repoRoot, '.githooks', 'pre-push'),
      path.join(workDir, '.githooks', 'pre-push')
    );
    await fs.chmod(path.join(workDir, '.githooks', 'pre-push'), 0o755);
    await fs.copyFile(
      path.join(repoRoot, 'scripts', 'pre-push-hook.mjs'),
      path.join(workDir, 'scripts', 'pre-push-hook.mjs')
    );
    await fs.copyFile(
      path.join(repoRoot, 'scripts', 'bump-version.mjs'),
      path.join(workDir, 'scripts', 'bump-version.mjs')
    );

    const initialChangelog = {
      currentVersion: '1.01',
      releases: [
        {
          version: '1.01',
          date: '2026-12-12',
          highlights: ['Initial test release']
        }
      ]
    };
    await fs.writeFile(
      path.join(workDir, 'src', 'data', 'changelog.json'),
      `${JSON.stringify(initialChangelog, null, 2)}\n`,
      'utf8'
    );
    await fs.writeFile(path.join(workDir, 'README.md'), 'hello\n', 'utf8');

    await git(['config', 'core.hooksPath', '.githooks']);
    await git(['add', '-A']);
    await git(['commit', '-m', 'chore: initial commit']);
    await execFile('git', ['push', '-u', 'origin', 'main'], {
      cwd: workDir,
      env: { ...process.env, SKIP_VERSION_BUMP: '1' }
    });

    const readLocalChangelog = async () =>
      JSON.parse(await fs.readFile(path.join(workDir, 'src', 'data', 'changelog.json'), 'utf8'));
    const readRemoteChangelog = async () => {
      const { stdout } = await git(['show', 'refs/heads/main:src/data/changelog.json'], bareDir);
      return JSON.parse(stdout);
    };

    // 1. Clean repo -> nothing to push
    const cleanStatus = await getGitStatus(workDir);
    assert.equal(cleanStatus.changedFileCount, 0);
    assert.equal(cleanStatus.aheadCount, 0);
    const cleanPush = await executeGitPush(workDir, { mode: 'notify' });
    assert.equal(cleanPush.ok, true);
    assert.equal(cleanPush.nothingToPush, true);

    // 2a. Dirty working tree + silent mode -> commits & pushes without changing changelog.json
    await fs.writeFile(path.join(workDir, 'README.md'), 'hello silent dirty\n', 'utf8');
    const silentDirty = await executeGitPush(workDir, { mode: 'silent' });
    assert.equal(silentDirty.ok, true);
    assert.equal(silentDirty.mode, 'silent');
    assert.equal(silentDirty.versionLabel, 'V1.01');
    assert.equal(silentDirty.didCommit, true);
    assert.equal((await readLocalChangelog()).currentVersion, '1.01');
    assert.equal((await readRemoteChangelog()).currentVersion, '1.01');

    // 3a. Unpushed commit only (clean working tree) + silent mode -> pushes without commit error, keeps V1.01
    await fs.writeFile(path.join(workDir, 'README.md'), 'hello silent unpushed\n', 'utf8');
    await git(['add', '-A']);
    await git(['commit', '-m', 'fix: local unpushed commit']);
    const unpushedStatus = await getGitStatus(workDir);
    assert.equal(unpushedStatus.changedFileCount, 0);
    assert.equal(unpushedStatus.aheadCount, 1);

    const silentUnpushed = await executeGitPush(workDir, { mode: 'silent' });
    assert.equal(silentUnpushed.ok, true);
    assert.equal(silentUnpushed.didCommit, false);
    assert.equal(silentUnpushed.versionLabel, 'V1.01');
    assert.equal((await readRemoteChangelog()).currentVersion, '1.01');

    // 2b. Dirty working tree + notify mode (with notes) -> bumps to V1.02, no double bump from hook
    await fs.writeFile(path.join(workDir, 'README.md'), 'hello notify dirty\n', 'utf8');
    const dirtyStatus = await getGitStatus(workDir);
    const preview = await previewVersionPush(workDir, 'Thêm đề mới', dirtyStatus.unpushedRange);
    assert.equal(preview.transitionLabel, 'V1.01 → V1.02');
    assert.deepEqual(preview.highlights, ['Thêm đề mới']);

    const notifyDirty = await executeGitPush(workDir, {
      mode: 'notify',
      releaseNotes: 'Thêm đề mới'
    });
    assert.equal(notifyDirty.ok, true);
    assert.equal(notifyDirty.transitionLabel, 'V1.01 → V1.02');
    assert.equal((await readLocalChangelog()).currentVersion, '1.02');
    assert.equal((await readRemoteChangelog()).currentVersion, '1.02');

    // 3b. Unpushed commit only (clean working tree) + notify mode -> bumps to V1.03 & pushes both
    await fs.writeFile(path.join(workDir, 'README.md'), 'hello notify unpushed\n', 'utf8');
    await git(['add', '-A']);
    await git(['commit', '-m', 'feat: add interactive quiz timer']);
    const notifyUnpushedStatus = await getGitStatus(workDir);
    assert.equal(notifyUnpushedStatus.changedFileCount, 0);
    assert.equal(notifyUnpushedStatus.aheadCount, 1);

    const notifyUnpushed = await executeGitPush(workDir, { mode: 'notify' });
    assert.equal(notifyUnpushed.ok, true);
    assert.equal(notifyUnpushed.transitionLabel, 'V1.02 → V1.03');
    assert.equal((await readLocalChangelog()).currentVersion, '1.03');
    assert.equal((await readRemoteChangelog()).currentVersion, '1.03');

    // 4. Direct path/URL branch.main.remote (without @{u}) -> ls-remote fallback detects aheadCount === 1
    await git(['config', 'branch.main.remote', bareDir]);
    await fs.writeFile(path.join(workDir, 'README.md'), 'hello direct remote\n', 'utf8');
    await git(['add', '-A']);
    await git(['commit', '-m', 'chore: direct remote test']);
    const directRemoteStatus = await getGitStatus(workDir);
    assert.equal(directRemoteStatus.changedFileCount, 0);
    assert.equal(directRemoteStatus.aheadCount, 1);
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});
