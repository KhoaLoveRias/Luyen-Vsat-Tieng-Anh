import { execFile as execFileCb } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { getSystemStatus } from './macos.js';
import { escapeHtml } from './security.js';

const execFile = promisify(execFileCb);

const DEFAULT_FALLBACK_MAX_CONTEXT = 200_000;
const UUID_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const VIEW_TIME_REGEX = /last_user_view_time:\s*\{\s*seconds:\s*(\d+)(?:\s+nanos:\s*(\d+))?\s*\}/;
const TITLE_REGEX = /title:\s*"((?:\\.|[^"\\])*)"/;

export const DEFAULT_MONITOR_BINARY_PATH =
  '/Users/jikhoa/.gemini/antigravity/scratch/antigravity-menubar-monitor/AntigravityMonitor.app/Contents/MacOS/AntigravityMonitor';

function toInt(val) {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? Math.max(0, Math.trunc(val)) : 0;
  }
  if (typeof val === 'string') {
    const num = Number(val.trim());
    return Number.isFinite(num) ? Math.max(0, Math.trunc(num)) : 0;
  }
  return 0;
}

function toStr(val) {
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  return '';
}

function isPidAlive(pid) {
  if (!pid || pid <= 0) return true;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

function isLoopbackHost(host) {
  const clean = String(host || '').trim().toLowerCase();
  return clean === '127.0.0.1' || clean === 'localhost' || clean === '::1';
}

/**
 * Format token counts compactly matching AntigravityMonitor (e.g. 66k, 512k, 1.2M).
 */
export function formatCompactTokens(tokens) {
  const n = Math.max(0, Math.trunc(Number(tokens) || 0));
  if (n <= 0) return '0';
  if (n >= 1_000_000) {
    const val = n / 1_000_000;
    return n >= 10_000_000 ? `${Math.round(val)}M` : `${val.toFixed(1)}M`;
  }
  if (n >= 1_000) {
    return `${Math.round(n / 1_000)}k`;
  }
  return String(n);
}

function stripTruncationMarkers(raw) {
  let s = String(raw || '').trim();
  let changed = true;
  while (changed) {
    changed = false;
    if (s.endsWith('...')) {
      s = s.slice(0, -3).trim();
      changed = true;
    } else if (s.endsWith('…')) {
      s = s.slice(0, -1).trim();
      changed = true;
    }
  }
  return s;
}

function normalizeConversationTitle(raw) {
  let s = stripTruncationMarkers(raw);
  for (const suffix of [' — Antigravity', ' - Antigravity', ' | Antigravity']) {
    if (s.toLowerCase().endsWith(suffix.toLowerCase())) {
      s = s.slice(0, -suffix.length).trim();
    }
  }
  for (const prefix of ['Antigravity — ', 'Antigravity - ', 'Antigravity | ']) {
    if (s.toLowerCase().startsWith(prefix.toLowerCase())) {
      s = s.slice(prefix.length).trim();
    }
  }
  return stripTruncationMarkers(s)
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function extractConversationId(raw) {
  const match = String(raw || '').match(UUID_REGEX);
  return match ? match[0].toLowerCase() : null;
}

function bestTitleMatchIndex(query, titles) {
  const rawTrimmed = String(query || '').trim();
  const truncated = rawTrimmed.endsWith('...') || rawTrimmed.endsWith('…');
  const q = normalizeConversationTitle(rawTrimmed);
  if (q.length < 3 || q === 'antigravity') return null;

  const norms = titles.map((t) => normalizeConversationTitle(t));
  const exactIdx = norms.indexOf(q);
  if (exactIdx !== -1) return exactIdx;

  if (truncated || q.length >= 6) {
    let bestIdx = null;
    for (let i = 0; i < norms.length; i += 1) {
      if (norms[i].length > q.length && norms[i].startsWith(q)) {
        if (bestIdx === null || norms[i].length < norms[bestIdx].length) {
          bestIdx = i;
        }
      }
    }
    if (bestIdx !== null) return bestIdx;
  }

  let bestContained = null;
  for (let i = 0; i < norms.length; i += 1) {
    if (norms[i].length >= 6 && q.includes(norms[i])) {
      if (bestContained === null || norms[i].length > norms[bestContained].length) {
        bestContained = i;
      }
    }
  }
  if (bestContained !== null) return bestContained;

  if (q.length >= 12) {
    let bestSub = null;
    for (let i = 0; i < norms.length; i += 1) {
      if (norms[i].includes(q)) {
        if (bestSub === null || norms[i].length < norms[bestSub].length) {
          bestSub = i;
        }
      }
    }
    if (bestSub !== null) return bestSub;
  }

  return null;
}

function buildModelCatalog(userStatus, modelsMap = {}) {
  const catalog = {};

  for (const [slug, info] of Object.entries(modelsMap || {})) {
    if (!info || typeof info !== 'object') continue;
    const modelId = toStr(info.model) || slug;
    const label = toStr(info.displayName) || slug;
    const maxTokens = toInt(info.maxTokens);
    const maxOutputTokens = toInt(info.maxOutputTokens);
    const effectiveContextLimit =
      maxTokens > maxOutputTokens && maxOutputTokens > 0
        ? maxTokens - maxOutputTokens
        : maxTokens;

    const entry = { modelId, label, maxTokens, maxOutputTokens, effectiveContextLimit };
    catalog[modelId] = entry;
    if (slug && slug !== modelId) {
      catalog[slug] = entry;
    }
  }

  const clientConfigs = userStatus?.cascadeModelConfigData?.clientModelConfigs;
  if (Array.isArray(clientConfigs)) {
    for (const cfg of clientConfigs) {
      const modelId = toStr(cfg?.modelOrAlias?.model).trim();
      if (!modelId) continue;
      const label = toStr(cfg?.label);
      if (catalog[modelId]) {
        if (label) {
          catalog[modelId] = { ...catalog[modelId], label };
        }
      } else {
        catalog[modelId] = {
          modelId,
          label: label || modelId,
          maxTokens: 0,
          maxOutputTokens: 0,
          effectiveContextLimit: 0
        };
      }
    }
  }

  return catalog;
}

/**
 * Parse GetCascadeTrajectory payload into normalized context usage metrics.
 */
export function parseTrajectoryContext({
  cascadeId,
  summary = null,
  fallbackTitle = '',
  trajectory = {},
  catalog = {}
}) {
  const gms = Array.isArray(trajectory?.generatorMetadata) ? trajectory.generatorMetadata : [];

  let inputTokens = 0;
  let cacheReadTokens = 0;
  let outputTokens = 0;
  let thinkingTokens = 0;
  let foundUsage = false;

  let estimatedTokens = 0;
  let lsMaxContextTokens = 0;
  let modelId = '';
  let modelDisplayName = '';

  for (let i = gms.length - 1; i >= 0; i -= 1) {
    const gm = gms[i] || {};
    const cm = gm.chatModel || {};
    const pc = gm.plannerConfig || {};

    if (!modelId) {
      modelId =
        [
          toStr(cm.model),
          toStr(cm.usage?.model),
          toStr(pc.planModel),
          toStr(cm.responseModel)
        ].find((v) => v.length > 0) || '';
    }

    if (!modelDisplayName) {
      modelDisplayName = toStr(cm.modelDisplayName) || toStr(pc.modelName);
    }

    if (!foundUsage && cm.usage && typeof cm.usage === 'object') {
      const inp = toInt(cm.usage.inputTokens);
      const cache = toInt(cm.usage.cacheReadTokens);
      const out = toInt(cm.usage.outputTokens);
      const think = toInt(cm.usage.thinkingOutputTokens);
      if (inp + cache + out > 0) {
        inputTokens = inp;
        cacheReadTokens = cache;
        outputTokens = out;
        thinkingTokens = think;
        foundUsage = true;
      }
    }

    const cwm = cm.chatStartMetadata?.contextWindowMetadata;
    if (cwm && typeof cwm === 'object') {
      if (estimatedTokens === 0) {
        estimatedTokens = toInt(cwm.estimatedTokensUsed);
      }
      if (lsMaxContextTokens === 0) {
        lsMaxContextTokens = toInt(cwm.maxContextTokens);
      }
    }

    if (foundUsage && estimatedTokens > 0 && lsMaxContextTokens > 0 && modelId) {
      break;
    }
  }

  const catalogMatch = modelId ? catalog[modelId] : null;
  const resolvedName =
    modelDisplayName || catalogMatch?.label || modelId || 'Antigravity Model';

  const usageTotal = inputTokens + cacheReadTokens + outputTokens;
  const usedTokens = usageTotal > 0 ? usageTotal : estimatedTokens;
  const isEstimated = usageTotal === 0 && estimatedTokens > 0;

  let maxContextTokens = DEFAULT_FALLBACK_MAX_CONTEXT;
  if (lsMaxContextTokens > 0) {
    maxContextTokens = lsMaxContextTokens;
  } else if (catalogMatch?.effectiveContextLimit > 0) {
    maxContextTokens = catalogMatch.effectiveContextLimit;
  }

  const safeMax = Math.max(1, maxContextTokens);
  const usagePct = Math.min(100, Math.round((usedTokens / safeMax) * 1000) / 10);
  const pctInt = Math.round(usagePct);

  const annTitle = toStr(summary?.annotations?.title);
  const sumTitle = toStr(summary?.summary);
  const fbTitle = String(fallbackTitle || '').trim();
  const title = annTitle || sumTitle || fbTitle || cascadeId;

  const estPrefix = isEstimated ? '~' : '';
  const usedShort = formatCompactTokens(usedTokens);
  const maxShort = formatCompactTokens(safeMax);

  return {
    cascadeId,
    title,
    modelId: modelId || 'unknown',
    modelDisplayName: resolvedName,
    usedTokens,
    estimatedTokens,
    maxContextTokens: safeMax,
    usagePct,
    pctInt,
    usedShort,
    maxShort,
    isEstimated,
    menuBarLabel: `Ctx: ${pctInt}% • ${estPrefix}${usedShort}/${maxShort}`
  };
}

/**
 * Render a 10-slot visual status bar and color dot for Telegram.
 */
export function buildContextProgressBar(pctInt, width = 10) {
  const clamped = Math.max(0, Math.min(100, Number(pctInt) || 0));
  const filled = Math.max(0, Math.min(width, Math.round((clamped / 100) * width)));
  const bar = `[${'█'.repeat(filled)}${'░'.repeat(Math.max(0, width - filled))}]`;
  const dot = clamped >= 75 ? '🔴' : clamped >= 50 ? '🟡' : '🟢';
  return { dot, bar };
}

/**
 * Format context status result for Telegram HTML reply.
 */
export function formatContextTelegramMessage(result) {
  if (!result || result.status === 'offline') {
    const reasonLine = result?.reason
      ? `\n<i>${escapeHtml(result.reason)}</i>`
      : '';
    return (
      `⚪ <b>Antigravity hiện đang đóng</b>\n` +
      `Chưa phát hiện cuộc trò chuyện đang mở để đo Context.${reasonLine}`
    );
  }

  const pctInt = Number.isFinite(Number(result.pctInt))
    ? Math.round(Number(result.pctInt))
    : Math.round(Number(result.usagePct) || 0);
  const usagePct = Number.isFinite(Number(result.usagePct)) ? Number(result.usagePct) : pctInt;
  const estPrefix = result.isEstimated ? '~' : '';
  const usedShort = result.usedShort || formatCompactTokens(result.usedTokens);
  const maxShort = result.maxShort || formatCompactTokens(result.maxContextTokens);
  const { dot, bar } = buildContextProgressBar(pctInt);

  const lines = [
    `📊 <b>Context hiện tại: ${pctInt}%</b> (<code>${estPrefix}${escapeHtml(usedShort)} / ${escapeHtml(maxShort)}</code>)`,
    `${dot} <code>${bar}</code> ${usagePct.toFixed(1)}%`
  ];

  if (result.title) {
    lines.push(`💬 <b>Phiên:</b> <code>${escapeHtml(result.title)}</code>`);
  }
  if (result.modelDisplayName) {
    lines.push(`🧠 <b>Model:</b> <code>${escapeHtml(result.modelDisplayName)}</code>`);
  }
  if (result.usedTokens > 0 && result.maxContextTokens > 0) {
    lines.push(
      `🔢 <b>Chi tiết:</b> <code>${Number(result.usedTokens).toLocaleString('en-US')} / ${Number(result.maxContextTokens).toLocaleString('en-US')}</code> tokens`
    );
  }

  if (usagePct >= 75 || pctInt >= 75) {
    lines.push(
      `\n⚠️ <b>Gợi ý:</b> Context đã đạt ${pctInt}% (≥ 75%) — bạn nên chọn <b>✨ Gửi New Conversation</b> ở prompt tiếp theo.`
    );
  }

  return lines.join('\n');
}

async function getGeminiProductDirs(homeDir = os.homedir()) {
  const geminiRoot = path.join(homeDir, '.gemini');
  const defaults = [
    path.join(geminiRoot, 'antigravity'),
    path.join(geminiRoot, 'antigravity-ide')
  ];
  const seen = new Set(defaults);
  const dirs = [...defaults];

  try {
    const entries = await fs.readdir(geminiRoot, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory() && entry.name.toLowerCase().includes('antigravity')) {
        const full = path.join(geminiRoot, entry.name);
        if (!seen.has(full)) {
          seen.add(full);
          dirs.push(full);
        }
      }
    }
  } catch {
    // Directory may not exist yet
  }
  return dirs;
}

async function collectLanguageServerCandidates({ env = process.env, homeDir = os.homedir() } = {}) {
  const candidates = [];
  const seen = new Set();

  const envAddr = String(env.ANTIGRAVITY_LS_ADDRESS || '').trim();
  const envToken = String(env.ANTIGRAVITY_CSRF_TOKEN || '').trim();
  if (envAddr) {
    const cleaned = envAddr.replace(/^https?:\/\//i, '');
    const colonIdx = cleaned.lastIndexOf(':');
    if (colonIdx > 0) {
      const host = cleaned.slice(0, colonIdx).replace(/^\[|\]$/g, '') || '127.0.0.1';
      const port = Number.parseInt(cleaned.slice(colonIdx + 1), 10);
      if (port > 0 && port <= 65535) {
        const key = `http:${host}:${port}:${envToken}`;
        seen.add(key);
        candidates.push({
          priority: 110,
          mtimeMs: Date.now(),
          host,
          port,
          proto: 'http',
          csrfToken: envToken,
          source: 'env'
        });
      }
    }
  }

  const productDirs = await getGeminiProductDirs(homeDir);
  for (const productDir of productDirs) {
    const daemonDir = path.join(productDir, 'daemon');
    let files = [];
    try {
      files = await fs.readdir(daemonDir);
    } catch {
      continue;
    }

    for (const fileName of files) {
      const lower = fileName.toLowerCase();
      if (!lower.startsWith('hub_') || !lower.endsWith('.json')) continue;
      const fullPath = path.join(daemonDir, fileName);
      try {
        const [raw, stat] = await Promise.all([fs.readFile(fullPath, 'utf8'), fs.stat(fullPath)]);
        const obj = JSON.parse(raw);
        const token = toStr(obj.csrfToken ?? obj.csrf_token).trim();
        if (!token) continue;
        const pid = toInt(obj.pid);
        if (pid > 0 && !isPidAlive(pid)) continue;

        const httpPort = toInt(obj.httpPort ?? obj.port);
        const httpsPort = toInt(obj.httpsPort);
        const mtimeMs = stat.mtimeMs || 0;

        if (httpPort > 0 && httpPort <= 65535) {
          const key = `http:127.0.0.1:${httpPort}:${token}`;
          if (!seen.has(key)) {
            seen.add(key);
            candidates.push({
              priority: 100,
              mtimeMs,
              host: '127.0.0.1',
              port: httpPort,
              proto: 'http',
              csrfToken: token,
              source: 'daemon-file'
            });
          }
        }
        if (httpsPort > 0 && httpsPort <= 65535 && httpsPort !== httpPort) {
          const key = `https:127.0.0.1:${httpsPort}:${token}`;
          if (!seen.has(key)) {
            seen.add(key);
            candidates.push({
              priority: 90,
              mtimeMs,
              host: '127.0.0.1',
              port: httpsPort,
              proto: 'https',
              csrfToken: token,
              source: 'daemon-file'
            });
          }
        }
      } catch {
        // Ignore malformed daemon files
      }
    }
  }

  candidates.sort((a, b) => {
    if (a.priority !== b.priority) return b.priority - a.priority;
    return b.mtimeMs - a.mtimeMs;
  });

  return candidates;
}

function postLanguageServerRpc(endpoint, method, body = {}, timeoutMs = 3500) {
  return new Promise((resolve) => {
    const payload = JSON.stringify(body);
    const transport = endpoint.proto === 'https' ? https : http;
    const options = {
      hostname: endpoint.host,
      port: endpoint.port,
      path: `/exa.language_server_pb.LanguageServerService/${method}`,
      method: 'POST',
      timeout: timeoutMs,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        'Connect-Protocol-Version': '1',
        ...(endpoint.csrfToken ? { 'x-codeium-csrf-token': endpoint.csrfToken } : {})
      }
    };

    if (endpoint.proto === 'https' && isLoopbackHost(endpoint.host)) {
      options.rejectUnauthorized = false;
    }

    const req = transport.request(options, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
          resolve(null);
          return;
        }
        try {
          const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          resolve(parsed && typeof parsed === 'object' ? parsed : null);
        } catch {
          resolve(null);
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
    req.on('error', () => {
      resolve(null);
    });

    req.write(payload);
    req.end();
  });
}

async function readAnnotationViews(homeDir = os.homedir()) {
  const byId = new Map();
  const productDirs = await getGeminiProductDirs(homeDir);

  for (const productDir of productDirs) {
    const annDir = path.join(productDir, 'annotations');
    let files = [];
    try {
      files = await fs.readdir(annDir);
    } catch {
      continue;
    }

    for (const fileName of files) {
      if (!fileName.toLowerCase().endsWith('.pbtxt')) continue;
      const cascadeId = fileName.slice(0, -'.pbtxt'.length);
      if (!cascadeId) continue;

      const fullPath = path.join(annDir, fileName);
      try {
        const [rawText, stat] = await Promise.all([
          fs.readFile(fullPath, 'utf8'),
          fs.stat(fullPath)
        ]);
        const titleMatch = rawText.match(TITLE_REGEX);
        const title = titleMatch
          ? titleMatch[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\')
          : '';

        let viewTimeMs = stat.mtimeMs || 0;
        let hasExplicitViewTime = false;
        const vtMatch = rawText.match(VIEW_TIME_REGEX);
        if (vtMatch) {
          const sec = Number(vtMatch[1]) || 0;
          const nanos = Number(vtMatch[2]) || 0;
          viewTimeMs = sec * 1000 + nanos / 1_000_000;
          hasExplicitViewTime = true;
        }

        const existing = byId.get(cascadeId);
        if (!existing || viewTimeMs > existing.viewTimeMs) {
          byId.set(cascadeId, { cascadeId, title, viewTimeMs, hasExplicitViewTime });
        }
      } catch {
        // Ignore unreadable annotation files
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.hasExplicitViewTime !== b.hasExplicitViewTime) {
      return a.hasExplicitViewTime ? -1 : 1;
    }
    return b.viewTimeMs - a.viewTimeMs;
  });
}

async function readAntigravityWindowTitleSafe(appName = 'Antigravity') {
  const jxa = `
ObjC.import('CoreGraphics');
function run(argv) {
  const needle = String(argv[0] || 'Antigravity').toLowerCase();
  const list = ObjC.deepUnwrap($.CGWindowListCopyWindowInfo($.kCGWindowListOptionOnScreenOnly | $.kCGWindowListExcludeDesktopElements, $.kCGNullWindowID)) || [];
  for (const w of list) {
    const owner = String(w.kCGWindowOwnerName || '').toLowerCase();
    const layer = Number(w.kCGWindowLayer || 0);
    const name = String(w.kCGWindowName || '').trim();
    if (owner.includes(needle) && layer === 0 && name && name.toLowerCase() !== needle) {
      return name;
    }
  }
  return '';
}
`.trim();

  try {
    const { stdout } = await execFile(
      'osascript',
      ['-l', 'JavaScript', '-e', jxa, '--', appName],
      { timeout: 2500 }
    );
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

async function readFromLanguageServer({ appName, env, homeDir }) {
  const candidates = await collectLanguageServerCandidates({ env, homeDir });
  if (candidates.length === 0) return null;

  let endpoint = null;
  let userStatusRes = null;
  for (const cand of candidates) {
    const res = await postLanguageServerRpc(cand, 'GetUserStatus', {}, 2500);
    if (res) {
      endpoint = cand;
      userStatusRes = res;
      break;
    }
  }
  if (!endpoint) return null;

  const [modelsRes, trajectoriesRes, annotationViews, windowTitle] = await Promise.all([
    postLanguageServerRpc(endpoint, 'GetAvailableModels', {}, 3500),
    postLanguageServerRpc(endpoint, 'GetAllCascadeTrajectories', {}, 3500),
    readAnnotationViews(homeDir),
    readAntigravityWindowTitleSafe(appName)
  ]);

  const userStatus = userStatusRes?.userStatus || null;
  const modelsMap = modelsRes?.response?.models || modelsRes?.models || {};
  const summaries = trajectoriesRes?.trajectorySummaries || {};
  const catalog = buildModelCatalog(userStatus, modelsMap);

  const annById = new Map(annotationViews.map((a) => [a.cascadeId, a]));
  const conversations = Object.entries(summaries)
    .filter(([, obj]) => obj && typeof obj === 'object')
    .map(([cascadeId, obj]) => {
      const annObj = obj.annotations || {};
      const pbtxt = annById.get(cascadeId);
      const title =
        toStr(annObj.title) || toStr(obj.summary) || pbtxt?.title || cascadeId;
      const rpcViewMs = Date.parse(toStr(annObj.lastUserViewTime)) || 0;
      const pbtxtViewMs = pbtxt?.hasExplicitViewTime ? pbtxt.viewTimeMs : 0;
      const lastUserViewMs = Math.max(rpcViewMs, pbtxtViewMs);
      const lastModifiedTime = toStr(obj.lastModifiedTime);
      const modifiedMs = Date.parse(lastModifiedTime) || 0;
      return {
        cascadeId,
        title,
        status: toStr(obj.status),
        lastModifiedTime,
        lastUserViewMs,
        sortMs: Math.max(lastUserViewMs, modifiedMs)
      };
    })
    .sort((a, b) => b.sortMs - a.sortMs);

  let targetId = null;

  if (windowTitle) {
    const winCid = extractConversationId(windowTitle);
    if (winCid && summaries[winCid]) {
      targetId = winCid;
    } else {
      const idx = bestTitleMatchIndex(
        windowTitle,
        conversations.map((c) => c.title)
      );
      if (idx !== null) {
        targetId = conversations[idx].cascadeId;
      }
    }
  }

  if (!targetId) {
    const topAnn = annotationViews.find((a) => a.hasExplicitViewTime);
    const topConvView = conversations
      .filter((c) => c.lastUserViewMs > 0)
      .sort((a, b) => b.lastUserViewMs - a.lastUserViewMs)[0];

    if (topAnn && topConvView) {
      targetId =
        topAnn.viewTimeMs >= topConvView.lastUserViewMs
          ? topAnn.cascadeId
          : topConvView.cascadeId;
    } else if (topAnn) {
      targetId = topAnn.cascadeId;
    } else if (topConvView) {
      targetId = topConvView.cascadeId;
    } else {
      const running = conversations.find((c) => c.status === 'CASCADE_RUN_STATUS_RUNNING');
      targetId = running?.cascadeId || conversations[0]?.cascadeId || null;
    }
  }

  if (!targetId) return null;

  const trajRes = await postLanguageServerRpc(
    endpoint,
    'GetCascadeTrajectory',
    { cascadeId: targetId },
    5000
  );
  if (!trajRes?.trajectory) return null;

  const parsed = parseTrajectoryContext({
    cascadeId: targetId,
    summary: summaries[targetId],
    fallbackTitle: annById.get(targetId)?.title || '',
    trajectory: trajRes.trajectory,
    catalog
  });

  return {
    status: 'ok',
    source: 'language-server',
    ...parsed
  };
}

/**
 * Parse output of AntigravityMonitor --once CLI.
 */
export function parseMonitorCliOutput(stdout) {
  const text = String(stdout || '');
  const barMatch = text.match(/MenuBar:\s*Ctx:\s*(\d+)%\s*•\s*(~?)([0-9.]+[kM]?)\/([0-9.]+[kM]?)/i);
  if (!barMatch) {
    if (/MenuBar:\s*Ctx:\s*Offline/i.test(text)) {
      return { status: 'offline', source: 'monitor-cli' };
    }
    return null;
  }

  const pctInt = Number.parseInt(barMatch[1], 10);
  const isEstimated = barMatch[2] === '~';
  const usedShort = barMatch[3];
  const maxShort = barMatch[4];

  const sessionMatch = text.match(/^Session:\s*(.+?)\s*(?:\(([0-9a-f-]+)\))?$/im);
  const modelMatch = text.match(/^Model:\s*(.+?)(?:\s+\([^)]+\))?$/im);
  const tokensMatch = text.match(/^Tokens:\s*(\d+)\s*\/\s*(\d+)\s*\(([0-9.]+)%\)/im);

  const usedTokens = tokensMatch ? Number.parseInt(tokensMatch[1], 10) : 0;
  const maxContextTokens = tokensMatch ? Number.parseInt(tokensMatch[2], 10) : 0;
  const usagePct = tokensMatch ? Number.parseFloat(tokensMatch[3]) : pctInt;

  return {
    status: 'ok',
    source: 'monitor-cli',
    pctInt,
    usagePct,
    isEstimated,
    usedShort,
    maxShort,
    usedTokens,
    maxContextTokens,
    title: sessionMatch ? sessionMatch[1].trim() : '',
    modelDisplayName: modelMatch ? modelMatch[1].trim() : '',
    menuBarLabel: `Ctx: ${pctInt}% • ${isEstimated ? '~' : ''}${usedShort}/${maxShort}`
  };
}

async function readFromMonitorCli(monitorBinaryPath = DEFAULT_MONITOR_BINARY_PATH) {
  try {
    await fs.access(monitorBinaryPath);
    const { stdout } = await execFile(monitorBinaryPath, ['--once'], { timeout: 5000 });
    return parseMonitorCliOutput(stdout);
  } catch (err) {
    const parsed = parseMonitorCliOutput(err?.stdout || '');
    return parsed;
  }
}

async function readFromMenuBarAccessibility() {
  const script = `
tell application "System Events"
  repeat with procName in {"Antigravity Monitor", "AntigravityMonitor"}
    if exists process (procName as text) then
      tell process (procName as text)
        repeat with mb in menu bars
          repeat with mbi in menu bar items of mb
            set itemText to ""
            try
              set itemText to (name of mbi as text)
            end try
            if itemText does not contain "Ctx:" then
              try
                set itemText to (title of mbi as text)
              end try
            end if
            if itemText contains "Ctx:" then
              return itemText
            end if
          end repeat
        end repeat
      end tell
    end if
  end repeat
end tell
return ""
`.trim();

  try {
    const { stdout } = await execFile('osascript', ['-e', script], { timeout: 3000 });
    const raw = stdout.trim();
    if (!raw) return null;
    if (/Ctx:\s*Offline/i.test(raw)) {
      return { status: 'offline', source: 'menu-bar-ax' };
    }
    const m = raw.match(/Ctx:\s*(\d+)%\s*•\s*(~?)([0-9.]+[kM]?)\/([0-9.]+[kM]?)/i);
    if (!m) return null;
    const pctInt = Number.parseInt(m[1], 10);
    return {
      status: 'ok',
      source: 'menu-bar-ax',
      pctInt,
      usagePct: pctInt,
      isEstimated: m[2] === '~',
      usedShort: m[3],
      maxShort: m[4],
      usedTokens: 0,
      maxContextTokens: 0,
      title: '',
      modelDisplayName: '',
      menuBarLabel: `Ctx: ${pctInt}% • ${m[2]}${m[3]}/${m[4]}`
    };
  } catch {
    return null;
  }
}

/**
 * Read active Antigravity conversation context usage using a safe 3-tier pipeline:
 * 1) Direct Language Server RPC + annotations (same source as AntigravityMonitor)
 * 2) AntigravityMonitor --once / System Events menu bar text
 * 3) Graceful offline status (when Antigravity is closed) or crop fallback signal.
 */
export async function readAntigravityContext({
  appName = 'Antigravity',
  env = process.env,
  homeDir = os.homedir(),
  monitorBinaryPath = DEFAULT_MONITOR_BINARY_PATH,
  skipSystemProbes = false
} = {}) {
  // Tier 1: Direct Language Server + annotations
  const lsResult = await readFromLanguageServer({ appName, env, homeDir }).catch(() => null);
  if (lsResult) {
    return lsResult;
  }

  if (!skipSystemProbes) {
    // Tier 2a: AntigravityMonitor CLI (--once)
    const cliResult = await readFromMonitorCli(monitorBinaryPath).catch(() => null);
    if (cliResult && cliResult.status === 'ok') {
      return cliResult;
    }

    // Tier 2b: Menu bar Accessibility item title
    const axResult = await readFromMenuBarAccessibility().catch(() => null);
    if (axResult && axResult.status === 'ok') {
      return axResult;
    }

    const sys = await getSystemStatus({ appName, caffeinateActive: false }).catch(() => ({
      antigravityRunning: false
    }));
    if (!sys.antigravityRunning) {
      return {
        status: 'offline',
        reason: `${appName} chưa mở hoặc Language Server đã dừng.`
      };
    }

    return {
      status: 'fallback_crop',
      reason: 'Không đọc được text trực tiếp từ Language Server hoặc menu bar.'
    };
  }

  return {
    status: 'offline',
    reason: `${appName} chưa mở hoặc chưa kết nối được Language Server.`
  };
}
