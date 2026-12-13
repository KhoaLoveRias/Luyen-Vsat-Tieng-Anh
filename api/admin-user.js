import { getFirestore } from 'firebase-admin/firestore';
import { parseJsonRequestBody, verifyFirebaseIdToken } from './_lib/auth.js';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

async function verifyAdminPrivilege(decoded, adminDb) {
  const callerEmail = String(decoded?.email || '').trim().toLowerCase();
  if (callerEmail === 'khoa@vsat.local') {
    return { ok: true };
  }

  if (adminDb && decoded?.uid) {
    try {
      const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
      const userData = userSnap.exists ? userSnap.data() || {} : {};
      if (userData?.isAdmin === true || userData?.profile?.isAdmin === true) {
        return { ok: true };
      }
    } catch {
      // Fall through to 403
    }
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
  {
    authorizationHeader = '',
    env = process.env,
    allowLocalFileFallback = false,
    verifyTokenFn = null,
    adminAuthOverride = null,
    adminDbOverride = null,
    preverifiedContext = null,
  } = {}
) {
  let decoded;
  let adminAuth = adminAuthOverride;
  let adminDb = adminDbOverride;
  let projectId = preverifiedContext?.projectId ?? null;
  let adminApp = preverifiedContext?.app ?? null;

  if (preverifiedContext) {
    decoded = preverifiedContext.decoded;
    adminAuth = adminAuth || preverifiedContext.auth || null;
    adminDb = adminDb || preverifiedContext.db || null;
  } else {
    const authResult = await verifyFirebaseIdToken(authorizationHeader, {
      env,
      allowLocalFileFallback,
      verifyTokenFn,
    });
    if (!authResult.ok) {
      return {
        status: authResult.status,
        data: {
          ok: false,
          code: authResult.code,
          error:
            authResult.status === 401
              ? 'Thiếu hoặc sai token xác thực quản trị viên.'
              : authResult.error,
        },
      };
    }

    decoded = authResult.decoded;
    adminApp = authResult.app || null;
    adminAuth = adminAuth || authResult.auth || null;
    projectId = authResult.projectId ?? null;

    if (!adminDb && adminApp && String(decoded?.email || '').trim().toLowerCase() !== 'khoa@vsat.local') {
      try {
        adminDb = getFirestore(adminApp);
      } catch {
        adminDb = null;
      }
    }

    const adminCheck = await verifyAdminPrivilege(decoded, adminDb);
    if (!adminCheck.ok) {
      return {
        status: adminCheck.status,
        data: {
          ok: false,
          code: adminCheck.code,
          error: adminCheck.error,
        },
      };
    }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length === 0) {
    return {
      status: 400,
      data: { ok: false, code: 'INVALID_BODY', error: 'Dữ liệu gửi lên không hợp lệ.' },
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

  if (!adminAuth) {
    return {
      status: 503,
      data: {
        ok: false,
        code: 'ADMIN_SDK_NOT_CONFIGURED',
        error: 'Firebase Admin Auth chưa sẵn sàng trên máy chủ.',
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
    if (!adminDb && adminApp) {
      try {
        adminDb = getFirestore(adminApp);
      } catch {
        adminDb = null;
      }
    }
    if (adminDb) {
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

    const authResult = await verifyFirebaseIdToken(req.headers?.authorization || '', {
      env: process.env,
      allowLocalFileFallback: !process.env.VERCEL,
    });
    if (!authResult.ok) {
      res.status(authResult.status).json({
        ok: false,
        code: authResult.code,
        error:
          authResult.status === 401
            ? 'Thiếu hoặc sai token xác thực quản trị viên.'
            : authResult.error,
      });
      return;
    }

    let adminDb = null;
    if (authResult.app && String(authResult.decoded?.email || '').trim().toLowerCase() !== 'khoa@vsat.local') {
      try {
        adminDb = getFirestore(authResult.app);
      } catch {
        adminDb = null;
      }
    }

    const adminCheck = await verifyAdminPrivilege(authResult.decoded, adminDb);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({
        ok: false,
        code: adminCheck.code,
        error: adminCheck.error,
      });
      return;
    }

    const parsed = await parseJsonRequestBody(req, {
      maxBytes: 64 * 1024,
      requireNonEmptyObject: true,
    });
    if (!parsed.ok) {
      res.status(parsed.status).json({
        ok: false,
        code: parsed.code,
        error: parsed.error,
      });
      return;
    }

    const result = await handleAdminUserRequest(parsed.body, {
      preverifiedContext: {
        decoded: authResult.decoded,
        app: authResult.app,
        auth: authResult.auth,
        db: adminDb,
        projectId: authResult.projectId,
      },
    });
    res.status(result.status).json(result.data);
  } catch {
    res.status(500).json({
      ok: false,
      error: 'Lỗi nội bộ khi xử lý yêu cầu /api/admin-user.',
    });
  }
}
