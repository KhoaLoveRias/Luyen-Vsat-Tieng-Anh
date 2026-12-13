import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export const ADMIN_APP_NAME = 'vsat-admin-api';
export const NOT_CONFIGURED_ERROR =
  'Chưa cấu hình Firebase Admin SDK trên máy chủ. Hãy thêm biến môi trường FIREBASE_SERVICE_ACCOUNT_JSON (hoặc bộ 3 FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) trong Vercel Environment Variables rồi deploy lại.';

const MAX_AUTH_TOKEN_LENGTH = 16384;
const rateLimitStore = new Map();

function normalizePrivateKey(value) {
  if (typeof value !== 'string') return '';
  let trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1);
  }
  return trimmed.replace(/\\n/g, '\n');
}

function parseServiceAccountJson(rawValue) {
  const raw = String(rawValue || '').trim();
  if (!raw) return null;

  let jsonText = raw;
  if (!raw.startsWith('{')) {
    jsonText = Buffer.from(raw, 'base64').toString('utf8').trim();
  }
  if (!jsonText.startsWith('{')) {
    throw new Error('Invalid service account JSON');
  }

  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid service account object');
  }
  if (typeof parsed.private_key === 'string') {
    parsed.private_key = normalizePrivateKey(parsed.private_key);
  }
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new Error('Missing required service account fields');
  }
  return parsed;
}

function resolveServiceAccountCredential({ env = process.env, allowLocalFileFallback = false } = {}) {
  const readEnv = (key) => {
    const val = env?.[key] ?? process.env[key];
    return typeof val === 'string' ? val.trim() : '';
  };

  const jsonEnv = readEnv('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (jsonEnv) {
    return parseServiceAccountJson(jsonEnv);
  }

  const projectId = readEnv('FIREBASE_PROJECT_ID');
  const clientEmail = readEnv('FIREBASE_CLIENT_EMAIL');
  const privateKey = normalizePrivateKey(readEnv('FIREBASE_PRIVATE_KEY'));
  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    };
  }

  const isVercel = Boolean(readEnv('VERCEL') || process.env.VERCEL);
  if (allowLocalFileFallback && !isVercel) {
    const localKeyPath = path.resolve(process.cwd(), 'tools/key-generator/serviceAccountKey.json');
    if (fs.existsSync(localKeyPath)) {
      const content = fs.readFileSync(localKeyPath, 'utf8');
      return parseServiceAccountJson(content);
    }
  }

  return null;
}

export function getFirebaseAdminApp({ env = process.env, allowLocalFileFallback = false } = {}) {
  try {
    let existingApp = getApps().find((a) => a.name === ADMIN_APP_NAME) || null;
    let projectId = existingApp?.options?.projectId || null;

    if (!existingApp) {
      let serviceAccount = null;
      try {
        serviceAccount = resolveServiceAccountCredential({ env, allowLocalFileFallback });
      } catch {
        return {
          ok: false,
          status: 503,
          code: 'ADMIN_SDK_NOT_CONFIGURED',
          error: NOT_CONFIGURED_ERROR,
        };
      }

      if (!serviceAccount) {
        return {
          ok: false,
          status: 503,
          code: 'ADMIN_SDK_NOT_CONFIGURED',
          error: NOT_CONFIGURED_ERROR,
        };
      }

      projectId = serviceAccount.project_id || null;
      existingApp = initializeApp(
        {
          credential: cert(serviceAccount),
          projectId: serviceAccount.project_id,
        },
        ADMIN_APP_NAME
      );
    }

    const auth = getAuth(existingApp);
    return {
      ok: true,
      app: existingApp,
      auth,
      projectId: projectId || existingApp?.options?.credential?.projectId || null,
    };
  } catch {
    return {
      ok: false,
      status: 503,
      code: 'ADMIN_SDK_NOT_CONFIGURED',
      error: NOT_CONFIGURED_ERROR,
    };
  }
}

export function extractBearerToken(authorizationHeader) {
  let raw = authorizationHeader;
  if (Array.isArray(raw)) {
    raw = raw[0];
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_AUTH_TOKEN_LENGTH) return null;
  const match = trimmed.match(/^Bearer\s+(\S+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token || null;
}

function decodeBase64UrlJson(segment) {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  const text = Buffer.from(padded, 'base64').toString('utf8');
  return JSON.parse(text);
}

export function hasPlausibleFirebaseJwtStructure(token) {
  if (typeof token !== 'string') return false;
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) {
    return false;
  }
  try {
    const [headerSeg, payloadSeg] = token.split('.');
    const header = decodeBase64UrlJson(headerSeg);
    const payload = decodeBase64UrlJson(payloadSeg);
    if (!header || typeof header !== 'object' || header.alg !== 'RS256') {
      return false;
    }
    if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string' || !payload.sub.trim()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function verifyFirebaseIdToken(
  authorizationHeader,
  { env = process.env, allowLocalFileFallback = !process.env.VERCEL, verifyTokenFn = null } = {}
) {
  const token = extractBearerToken(authorizationHeader);
  if (!token) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      error: 'Unauthorized',
    };
  }

  if (typeof verifyTokenFn === 'function') {
    try {
      const decoded = await verifyTokenFn(token);
      if (decoded && typeof decoded === 'object' && decoded.uid) {
        return {
          ok: true,
          decoded,
          uid: String(decoded.uid),
        };
      }
    } catch {
      // Fall through to 401
    }
    return {
      ok: false,
      status: 401,
      code: 'INVALID_TOKEN',
      error: 'Unauthorized',
    };
  }

  if (!hasPlausibleFirebaseJwtStructure(token)) {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_TOKEN',
      error: 'Unauthorized',
    };
  }

  const services = getFirebaseAdminApp({ env, allowLocalFileFallback });
  if (!services.ok) {
    return {
      ok: false,
      status: services.status,
      code: services.code,
      error: services.error,
    };
  }

  try {
    const decoded = await services.auth.verifyIdToken(token);
    if (!decoded || typeof decoded !== 'object' || !decoded.uid) {
      return {
        ok: false,
        status: 401,
        code: 'INVALID_TOKEN',
        error: 'Unauthorized',
      };
    }
    return {
      ok: true,
      decoded,
      uid: String(decoded.uid),
      app: services.app,
      auth: services.auth,
      projectId: services.projectId,
    };
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_TOKEN',
      error: 'Unauthorized',
    };
  }
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val) && !Buffer.isBuffer(val);
}

export async function parseJsonRequestBody(
  req,
  { maxBytes = 128 * 1024, requireNonEmptyObject = true } = {}
) {
  let rawBody;
  try {
    rawBody = req?.body;
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_JSON',
      error: 'JSON body không hợp lệ.',
    };
  }

  if (rawBody === undefined && typeof req?.on === 'function' && !req.readableEnded) {
    try {
      rawBody = await new Promise((resolve, reject) => {
        const chunks = [];
        let totalBytes = 0;
        let aborted = false;
        req.on('data', (chunk) => {
          if (aborted) return;
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
          totalBytes += buf.length;
          if (totalBytes > maxBytes) {
            aborted = true;
            const err = new Error('Payload too large');
            err.statusCode = 413;
            reject(err);
            return;
          }
          chunks.push(buf);
        });
        req.on('end', () => {
          if (!aborted) {
            resolve(Buffer.concat(chunks).toString('utf8'));
          }
        });
        req.on('error', (err) => {
          if (!aborted) reject(err);
        });
      });
    } catch (err) {
      if (err?.statusCode === 413) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Nội dung gửi lên vượt quá giới hạn dung lượng cho phép.',
        };
      }
      return {
        ok: false,
        status: 400,
        code: 'INVALID_JSON',
        error: 'JSON body không hợp lệ.',
      };
    }
  }

  let parsed = rawBody;
  if (Buffer.isBuffer(parsed)) {
    if (parsed.length > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: 'Nội dung gửi lên vượt quá giới hạn dung lượng cho phép.',
      };
    }
    parsed = parsed.toString('utf8');
  }

  if (typeof parsed === 'string') {
    if (Buffer.byteLength(parsed, 'utf8') > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: 'Nội dung gửi lên vượt quá giới hạn dung lượng cho phép.',
      };
    }
    const trimmed = parsed.trim();
    if (!trimmed) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_JSON',
        error: 'Thiếu dữ liệu JSON gửi lên.',
      };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_JSON',
        error: 'JSON body không hợp lệ.',
      };
    }
  }

  if (parsed === undefined || parsed === null) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      error: 'Thiếu dữ liệu JSON gửi lên.',
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      error: 'Dữ liệu gửi lên không hợp lệ.',
    };
  }

  if (requireNonEmptyObject && Object.keys(parsed).length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      error: 'Dữ liệu gửi lên không được để trống.',
    };
  }

  try {
    if (Buffer.byteLength(JSON.stringify(parsed), 'utf8') > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: 'Nội dung gửi lên vượt quá giới hạn dung lượng cho phép.',
      };
    }
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      error: 'Dữ liệu gửi lên không hợp lệ.',
    };
  }

  return {
    ok: true,
    body: parsed,
  };
}

export function checkUidRateLimit(
  uid,
  { bucket = 'default', maxRequests = 20, windowMs = 60_000, now = Date.now() } = {}
) {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) {
    return { allowed: false, remaining: 0, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }

  const cutoff = now - windowMs;

  if (rateLimitStore.size > 500) {
    for (const [key, timestamps] of rateLimitStore.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, fresh);
      }
    }
  }

  const storeKey = `${bucket}:${cleanUid}`;
  const prev = rateLimitStore.get(storeKey) || [];
  const active = prev.filter((ts) => ts > cutoff);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + windowMs - now);
    rateLimitStore.set(storeKey, active);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  active.push(now);
  rateLimitStore.set(storeKey, active);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - active.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitStore() {
  rateLimitStore.clear();
}
