import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const ADMIN_APP_NAME = 'vsat-admin-api';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const NOT_CONFIGURED_ERROR =
  'Chưa cấu hình Firebase Admin SDK trên máy chủ. Hãy thêm biến môi trường FIREBASE_SERVICE_ACCOUNT_JSON (hoặc bộ 3 FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) trong Vercel Environment Variables rồi deploy lại.';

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

function getAdminServices({ env = process.env, allowLocalFileFallback = false } = {}) {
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

  return {
    ok: true,
    app: existingApp,
    auth: getAuth(existingApp),
    db: getFirestore(existingApp),
    projectId: projectId || existingApp?.options?.credential?.projectId || null,
  };
}

async function verifyAdminCaller(adminAuth, adminDb, authorizationHeader) {
  const header = String(authorizationHeader || '').trim();
  const match = header.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();

  if (!token) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      error: 'Thiếu token xác thực quản trị viên.',
    };
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_TOKEN',
      error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng tải lại trang.',
    };
  }

  const callerEmail = String(decoded?.email || '').trim().toLowerCase();
  if (callerEmail === 'khoa@vsat.local') {
    return { ok: true, decoded };
  }

  try {
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const userData = userSnap.exists ? userSnap.data() || {} : {};
    if (userData?.isAdmin === true || userData?.profile?.isAdmin === true) {
      return { ok: true, decoded };
    }
  } catch {
    // Fall through to 403
  }

  return {
    ok: false,
    status: 403,
    code: 'FORBIDDEN',
    error: 'Tài khoản không có quyền Quản trị viên.',
  };
}

function formatVnDateTimeNow() {
  const vnDate = new Date(Date.now() + VN_OFFSET_MS);
  const dd = String(vnDate.getUTCDate()).padStart(2, '0');
  const mm = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = vnDate.getUTCFullYear();
  const hh = String(vnDate.getUTCHours()).padStart(2, '0');
  const min = String(vnDate.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export async function handleAdminUserRequest(
  body,
  { authorizationHeader = '', env = process.env, allowLocalFileFallback = false } = {}
) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      status: 400,
      data: { ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' },
    };
  }

  const services = getAdminServices({ env, allowLocalFileFallback });
  if (!services.ok) {
    return {
      status: services.status,
      data: {
        ok: false,
        code: services.code,
        error: services.error,
      },
    };
  }

  const { auth: adminAuth, db: adminDb, projectId } = services;
  const authResult = await verifyAdminCaller(adminAuth, adminDb, authorizationHeader);
  if (!authResult.ok) {
    return {
      status: authResult.status,
      data: {
        ok: false,
        code: authResult.code,
        error: authResult.error,
      },
    };
  }

  const action = String(body.action || '').trim();

  if (action === 'status') {
    return {
      status: 200,
      data: {
        ok: true,
        configured: true,
        projectId,
      },
    };
  }

  if (action === 'resetPassword') {
    const uid = String(body.uid || '').trim();
    const newPassword = body.newPassword;
    if (!uid) {
      return { status: 400, data: { ok: false, error: 'UID tài khoản không hợp lệ.' } };
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      return {
        status: 400,
        data: { ok: false, error: 'Mật khẩu mới phải từ 6 đến 128 ký tự.' },
      };
    }

    let authUser;
    try {
      authUser = await adminAuth.getUser(uid);
    } catch (err) {
      if (err?.code === 'auth/user-not-found') {
        return {
          status: 404,
          data: { ok: false, error: 'Tài khoản này chưa tồn tại trên Firebase Authentication.' },
        };
      }
      return {
        status: 500,
        data: { ok: false, error: err?.message || 'Không thể kiểm tra tài khoản Firebase Auth.' },
      };
    }

    try {
      await adminAuth.updateUser(uid, { password: newPassword });
    } catch (err) {
      return {
        status: 500,
        data: { ok: false, error: err?.message || 'Không thể đặt lại mật khẩu trên Firebase Auth.' },
      };
    }

    let username = '';
    const email = String(authUser?.email || '').trim();
    try {
      const snap = await adminDb.collection('users').doc(uid).get();
      if (snap.exists) {
        const fsData = snap.data() || {};
        const profile = fsData.profile && typeof fsData.profile === 'object' ? fsData.profile : {};
        username = String(
          profile.username || fsData.username || (email.includes('@') ? email.split('@')[0] : '')
        )
          .trim()
          .toLowerCase();
      }
    } catch {
      username = email.includes('@') ? email.split('@')[0].trim().toLowerCase() : '';
    }
    if (!username && email.includes('@')) {
      username = email.split('@')[0].trim().toLowerCase();
    }

    return {
      status: 200,
      data: {
        ok: true,
        uid,
        email,
        username,
        updatedAt: formatVnDateTimeNow(),
      },
    };
  }

  if (action === 'updateDisplayName') {
    const uid = String(body.uid || '').trim();
    const displayName = String(body.displayName || '').trim();
    if (!uid) {
      return { status: 400, data: { ok: false, error: 'UID tài khoản không hợp lệ.' } };
    }
    if (displayName.length < 2 || displayName.length > 50) {
      return {
        status: 400,
        data: { ok: false, error: 'Tên hiển thị cần từ 2 đến 50 ký tự.' },
      };
    }

    try {
      await adminAuth.updateUser(uid, { displayName });
      return {
        status: 200,
        data: { ok: true, uid, displayName },
      };
    } catch (err) {
      if (err?.code === 'auth/user-not-found') {
        return {
          status: 404,
          data: { ok: false, error: 'Tài khoản này chưa tồn tại trên Firebase Authentication.' },
        };
      }
      return {
        status: 500,
        data: { ok: false, error: err?.message || 'Không thể cập nhật displayName trên Firebase Auth.' },
      };
    }
  }

  if (action === 'getAuthUser') {
    const uid = String(body.uid || '').trim();
    if (!uid) {
      return { status: 400, data: { ok: false, error: 'UID tài khoản không hợp lệ.' } };
    }

    try {
      const u = await adminAuth.getUser(uid);
      return {
        status: 200,
        data: {
          ok: true,
          found: true,
          authUser: {
            uid: u.uid,
            email: u.email || '',
            displayName: u.displayName || '',
            disabled: Boolean(u.disabled),
            creationTime: u.metadata?.creationTime || '',
            lastSignInTime: u.metadata?.lastSignInTime || '',
          },
        },
      };
    } catch (err) {
      if (err?.code === 'auth/user-not-found') {
        return {
          status: 200,
          data: { ok: true, found: false, authUser: null },
        };
      }
      return {
        status: 500,
        data: { ok: false, error: err?.message || 'Không thể đọc metadata Firebase Auth.' },
      };
    }
  }

  return {
    status: 400,
    data: { ok: false, error: 'Action không hợp lệ.' },
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method Not Allowed. Chỉ hỗ trợ POST.' });
      return;
    }

    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        res.status(400).json({ ok: false, error: 'JSON body không hợp lệ.' });
        return;
      }
    }

    const result = await handleAdminUserRequest(body || {}, {
      authorizationHeader: req.headers?.authorization || '',
      env: process.env,
      allowLocalFileFallback: !process.env.VERCEL,
    });
    res.status(result.status).json(result.data);
  } catch {
    res.status(500).json({
      ok: false,
      error: 'Lỗi nội bộ khi xử lý yêu cầu /api/admin-user.',
    });
  }
}
