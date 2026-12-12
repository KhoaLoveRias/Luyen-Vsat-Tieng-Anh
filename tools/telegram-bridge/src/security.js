import path from 'node:path';

/**
 * Strictly verify that a Telegram sender ID matches the configured ALLOWED_USER_ID.
 */
export function isAllowedUser(userId, allowedUserId) {
  if (userId === undefined || userId === null) {
    return false;
  }
  const normalizedAllowed = String(allowedUserId ?? '').trim();
  if (!/^\d+$/.test(normalizedAllowed)) {
    return false;
  }
  const normalizedUser = String(userId).trim();
  return normalizedUser === normalizedAllowed;
}

/**
 * Grammy middleware that silently drops any update from non-whitelisted users.
 * Logs a local warning without sending any reply or leaking bot information.
 */
export function createWhitelistMiddleware(allowedUserId, logger = console) {
  return async (ctx, next) => {
    const senderId = ctx.from?.id;
    if (!isAllowedUser(senderId, allowedUserId)) {
      const username = ctx.from?.username ? `@${ctx.from.username}` : 'unknown';
      const updateType = Object.keys(ctx.update || {}).filter((k) => k !== 'update_id').join(',') || 'unknown';
      logger.warn(
        `[SECURITY] Blocked unauthorized update (${updateType}) from userId=${senderId ?? 'none'} (${username}) at ${new Date().toISOString()}`
      );
      return;
    }
    await next();
  };
}

const SENSITIVE_BASENAMES = new Set([
  'config.local.json',
  'id_rsa',
  'id_ed25519',
  'credentials.json',
  'secrets.json'
]);

const SENSITIVE_EXTENSIONS = new Set(['.pem', '.key', '.p12', '.pfx']);

function unquoteGitPath(p) {
  const trimmed = p.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function isSensitivePath(filePath) {
  const normalized = filePath.replace(/\\/g, '/').trim();
  if (!normalized) {
    return false;
  }
  const base = path.posix.basename(normalized).toLowerCase();
  const fullLower = normalized.toLowerCase();
  const ext = path.posix.extname(base);

  if (SENSITIVE_BASENAMES.has(base)) {
    return true;
  }

  if (SENSITIVE_EXTENSIONS.has(ext)) {
    return true;
  }

  if (fullLower.includes('serviceaccount') && base.endsWith('.json')) {
    return true;
  }

  if (base === '.env' || (base.startsWith('.env.') && base !== '.env.example')) {
    return true;
  }

  return false;
}

/**
 * Scan `git status --porcelain` output for sensitive files before staging/pushing.
 * Preserves leading status spaces on each line.
 */
export function scanSensitiveFiles(gitStatusPorcelain) {
  const lines = String(gitStatusPorcelain || '')
    .split(/\r?\n/)
    .filter((line) => line.length >= 4);

  const allFiles = [];
  const blockedFiles = [];
  const seenBlocked = new Set();

  for (const line of lines) {
    const rawPath = line.slice(3).trim();
    if (!rawPath) {
      continue;
    }

    const candidates = rawPath.includes(' -> ')
      ? rawPath.split(' -> ').map(unquoteGitPath)
      : [unquoteGitPath(rawPath)];

    for (const candidate of candidates) {
      allFiles.push(candidate);
      if (isSensitivePath(candidate) && !seenBlocked.has(candidate)) {
        seenBlocked.add(candidate);
        blockedFiles.push(candidate);
      }
    }
  }

  return {
    safe: blockedFiles.length === 0,
    blockedFiles,
    allFiles
  };
}

/**
 * Escape HTML special characters for Telegram HTML parse_mode.
 */
export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
