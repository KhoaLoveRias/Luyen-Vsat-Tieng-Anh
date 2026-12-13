export const AUTH_EXPIRED_MESSAGE_VI =
  'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng xuất và đăng nhập lại rồi thử lại nhé.';

let registeredAuth = null;

export function registerFirebaseAuth(authInstance) {
  registeredAuth = authInstance || null;
}

export async function getFirebaseIdToken({ forceRefresh = false } = {}) {
  const user = registeredAuth?.currentUser;
  if (!user || typeof user.getIdToken !== 'function') {
    return '';
  }
  try {
    const token = await user.getIdToken(forceRefresh);
    return typeof token === 'string' ? token.trim() : '';
  } catch {
    return '';
  }
}

export async function fetchWithFirebaseAuth(url, options = {}) {
  const token = await getFirebaseIdToken({ forceRefresh: false });
  if (!token) {
    return {
      ok: false,
      authFailed: true,
      status: 401,
      response: null,
      errorMessageVi: AUTH_EXPIRED_MESSAGE_VI,
    };
  }

  const baseHeaders = options.headers && typeof options.headers === 'object' ? options.headers : {};
  const response = await fetch(url, {
    ...options,
    headers: {
      ...baseHeaders,
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401) {
    const refreshedToken = await getFirebaseIdToken({ forceRefresh: true });
    if (!refreshedToken) {
      return {
        ok: false,
        authFailed: true,
        status: 401,
        response,
        errorMessageVi: AUTH_EXPIRED_MESSAGE_VI,
      };
    }

    const retryResponse = await fetch(url, {
      ...options,
      headers: {
        ...baseHeaders,
        Authorization: `Bearer ${refreshedToken}`,
      },
    });

    if (retryResponse.status === 401) {
      return {
        ok: false,
        authFailed: true,
        status: 401,
        response: retryResponse,
        errorMessageVi: AUTH_EXPIRED_MESSAGE_VI,
      };
    }

    return {
      ok: retryResponse.ok,
      authFailed: false,
      status: retryResponse.status,
      response: retryResponse,
      errorMessageVi: '',
    };
  }

  return {
    ok: response.ok,
    authFailed: false,
    status: response.status,
    response,
    errorMessageVi: '',
  };
}
