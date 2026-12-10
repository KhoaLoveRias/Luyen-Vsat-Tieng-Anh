export const ONLINE_WINDOW_MS = 5 * 60 * 1000;
export const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const ONLINE_PLAN_LABELS = {
  '1m': '1 tháng',
  '3m': '3 tháng',
  '1y': '1 năm',
  lifetime: 'Trọn đời',
};

function padTwo(num) {
  return String(Math.max(0, Math.floor(Number(num) || 0))).padStart(2, '0');
}

function pickNonEmptyString(...candidates) {
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (lower === 'undefined' || lower === 'null') continue;
    return trimmed;
  }
  return '';
}

export function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function toEpochMs(value) {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? value : 0;
  }
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof value?.toMillis === 'function') {
    const ms = value.toMillis();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    const ms = d instanceof Date ? d.getTime() : NaN;
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    const nanos = typeof value.nanoseconds === 'number' ? value.nanoseconds : 0;
    const ms = value.seconds * 1000 + Math.floor(nanos / 1_000_000);
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function getVietnamDateParts(input = Date.now()) {
  const baseMs = toEpochMs(input) || Date.now();
  const vnDate = new Date(baseMs + VN_OFFSET_MS);

  const year = vnDate.getUTCFullYear();
  const month = vnDate.getUTCMonth() + 1;
  const day = vnDate.getUTCDate();
  const hours = vnDate.getUTCHours();
  const minutes = vnDate.getUTCMinutes();

  const mm = padTwo(month);
  const dd = padTwo(day);
  const hh = padTwo(hours);
  const min = padTwo(minutes);

  return {
    year,
    month,
    day,
    hours,
    minutes,
    dateKey: `${year}-${mm}-${dd}`,
    monthKey: `${year}-${mm}`,
    displayDate: `${dd}/${mm}/${year}`,
    displayMonth: `Tháng ${mm}/${year}`,
    displayDateTime: `${dd}/${mm}/${year} ${hh}:${min}`,
  };
}

export function formatVnd(amount) {
  const n = Math.max(0, Math.round(Number(amount) || 0));
  return `${n.toLocaleString('vi-VN')} đ`;
}

export function isUserOnline(userDoc, nowMs = Date.now()) {
  if (!userDoc || typeof userDoc !== 'object') return false;
  if (userDoc.isOnline === false) return false;
  const lastActiveMs = toEpochMs(userDoc.lastActiveAt);
  if (lastActiveMs <= 0) return false;
  return nowMs - lastActiveMs <= ONLINE_WINDOW_MS;
}

export function normalizeOnlineUserDisplayName(userDoc) {
  if (!userDoc || typeof userDoc !== 'object') return 'Người dùng ẩn danh';
  const profile = userDoc.profile && typeof userDoc.profile === 'object' ? userDoc.profile : {};
  const emailRaw = pickNonEmptyString(userDoc.email, profile.email);
  const emailPrefix = emailRaw.includes('@') ? emailRaw.split('@')[0].trim() : emailRaw;

  return (
    pickNonEmptyString(
      profile.name,
      profile.displayName,
      userDoc.displayName,
      profile.username,
      userDoc.username,
      emailPrefix
    ) || 'Người dùng ẩn danh'
  );
}

export function resolveOnlineUserPlan(userDoc, nowMs = Date.now()) {
  const license = userDoc?.license;
  if (!license || typeof license !== 'object') {
    return { label: 'Miễn phí', isPaid: false, isLifetime: false, isExpired: false };
  }

  if (license.isLifetime === true || license.plan === 'lifetime') {
    return {
      label: pickNonEmptyString(license.planLabel) || 'Trọn đời',
      isPaid: true,
      isLifetime: true,
      isExpired: false,
    };
  }

  const expiresAtMs = toEpochMs(license.expiresAt);
  if (expiresAtMs > 0 && expiresAtMs <= nowMs) {
    return { label: 'Hết hạn', isPaid: false, isLifetime: false, isExpired: true };
  }

  return {
    label: pickNonEmptyString(license.planLabel, ONLINE_PLAN_LABELS[license.plan]) || 'Bản quyền',
    isPaid: true,
    isLifetime: false,
    isExpired: false,
  };
}

export function formatRelativeActiveTime(lastActiveAtMs, nowMs = Date.now()) {
  const diffMs = Math.max(0, nowMs - (Number(lastActiveAtMs) || 0));
  if (diffMs < 60_000) return 'Vừa xong';
  const minutes = Math.floor(diffMs / 60_000);
  return `${minutes} phút trước`;
}

export function normalizeOnlineUser(userDoc, nowMs = Date.now()) {
  const profile = userDoc?.profile && typeof userDoc.profile === 'object' ? userDoc.profile : {};
  const displayName = normalizeOnlineUserDisplayName(userDoc);
  const username = pickNonEmptyString(profile.username, userDoc?.username);
  const email = pickNonEmptyString(userDoc?.email, profile.email);

  let secondaryLabel = '';
  if (username && email) {
    secondaryLabel =
      email.toLowerCase() === `${username.toLowerCase()}@vsat.local`
        ? `@${username}`
        : `@${username} · ${email}`;
  } else if (username) {
    secondaryLabel = `@${username}`;
  } else if (email) {
    secondaryLabel = email;
  }

  const plan = resolveOnlineUserPlan(userDoc, nowMs);
  const isAdmin = Boolean(userDoc?.isAdmin === true || profile.isAdmin === true);
  const lastActiveAtMs = toEpochMs(userDoc?.lastActiveAt);
  const lastActiveLabel = formatRelativeActiveTime(lastActiveAtMs, nowMs);
  const searchText = normalizeSearchText([displayName, username, email].filter(Boolean).join(' '));

  return {
    id: String(userDoc?.id || ''),
    displayName,
    username,
    email,
    secondaryLabel,
    planLabel: plan.label,
    isPaidPlan: plan.isPaid,
    isLifetimePlan: plan.isLifetime,
    isExpiredPlan: plan.isExpired,
    isAdmin,
    lastActiveAtMs,
    lastActiveLabel,
    searchText,
  };
}

export function computeUserMetrics(userDocs = [], nowMs = Date.now()) {
  const list = Array.isArray(userDocs) ? userDocs : [];
  const onlineList = [];
  for (const docItem of list) {
    if (isUserOnline(docItem, nowMs)) {
      onlineList.push(normalizeOnlineUser(docItem, nowMs));
    }
  }
  onlineList.sort(
    (a, b) =>
      b.lastActiveAtMs - a.lastActiveAtMs || a.displayName.localeCompare(b.displayName, 'vi')
  );
  return {
    totalUsers: list.length,
    onlineUsers: onlineList.length,
    onlineList,
  };
}

export function filterOnlineUsers(onlineList = [], query = '') {
  if (!Array.isArray(onlineList)) return [];
  const needle = normalizeSearchText(query);
  if (!needle) return onlineList;
  return onlineList.filter((item) => {
    const haystack =
      item?.searchText ||
      normalizeSearchText(`${item?.displayName || ''} ${item?.username || ''} ${item?.email || ''}`);
    return haystack.includes(needle);
  });
}

export function normalizeRevenueTransaction(id, data = {}) {
  const amount = Math.max(0, Math.round(Number(data.amount) || 0));
  const quantity = Math.max(1, Math.round(Number(data.quantity) || 1));
  const unitPrice = Math.max(
    0,
    Math.round(Number(data.unitPrice) || (quantity > 0 ? amount / quantity : amount))
  );
  const createdAtMs = toEpochMs(data.createdAt);
  const parts = createdAtMs > 0 ? getVietnamDateParts(createdAtMs) : null;

  const rawDateKey = typeof data.dateKey === 'string' ? data.dateKey.trim() : '';
  const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(rawDateKey)
    ? rawDateKey
    : parts?.dateKey || '';

  const rawMonthKey = typeof data.monthKey === 'string' ? data.monthKey.trim() : '';
  const monthKey = /^\d{4}-\d{2}$/.test(rawMonthKey)
    ? rawMonthKey
    : dateKey
      ? dateKey.slice(0, 7)
      : '';

  let keyCodes = [];
  if (Array.isArray(data.keyCodes)) {
    keyCodes = data.keyCodes.map((c) => String(c || '').trim()).filter(Boolean);
  } else if (Array.isArray(data.keyCode)) {
    keyCodes = data.keyCode.map((c) => String(c || '').trim()).filter(Boolean);
  } else if (data.keyCode) {
    keyCodes = [String(data.keyCode).trim()];
  }

  let keyDisplay = '—';
  if (keyCodes.length === 1) {
    keyDisplay = keyCodes[0];
  } else if (keyCodes.length > 1) {
    keyDisplay = `${keyCodes[0]} (+${keyCodes.length - 1} key)`;
  }

  return {
    id: String(id || ''),
    amount,
    unitPrice,
    quantity,
    keyCode: data.keyCode || '',
    keyCodes,
    keyDisplay,
    plan: String(data.plan || ''),
    planLabel: String(data.planLabel || data.plan || 'Bản quyền'),
    source: String(data.source || 'key-generator'),
    note: String(data.note || ''),
    createdAtMs,
    dateKey,
    monthKey,
    formattedTime:
      parts?.displayDateTime ||
      (dateKey ? dateKey.split('-').reverse().join('/') : '—'),
  };
}

export function computeRevenueMetrics(transactions = [], nowMs = Date.now()) {
  const list = Array.isArray(transactions) ? transactions : [];
  const todayParts = getVietnamDateParts(nowMs);

  let totalRevenue = 0;
  let monthRevenue = 0;
  let dayRevenue = 0;
  let totalCount = 0;
  let monthCount = 0;
  let dayCount = 0;

  for (const tx of list) {
    if (!tx) continue;
    const amt = Math.max(0, Math.round(Number(tx.amount) || 0));
    totalRevenue += amt;
    totalCount += 1;

    if (tx.monthKey && tx.monthKey === todayParts.monthKey) {
      monthRevenue += amt;
      monthCount += 1;
    }
    if (tx.dateKey && tx.dateKey === todayParts.dateKey) {
      dayRevenue += amt;
      dayCount += 1;
    }
  }

  const recentTransactions = [...list]
    .sort((a, b) => {
      const diff = (b?.createdAtMs || 0) - (a?.createdAtMs || 0);
      if (diff !== 0) return diff;
      return String(b?.dateKey || '').localeCompare(String(a?.dateKey || ''));
    })
    .slice(0, 20);

  return {
    totalRevenue,
    monthRevenue,
    dayRevenue,
    totalCount,
    monthCount,
    dayCount,
    todayParts,
    recentTransactions,
  };
}

export const DAILY_VISITS_COLLECTION = 'daily_visits';
export const VISIT_SESSION_KEY_PREFIX = 'vsat_visit_counted_';

export function getTodayVisitDateKey(nowMs = Date.now()) {
  return getVietnamDateParts(nowMs).dateKey;
}

export function getVisitSessionStorageKey(dateKey) {
  return `${VISIT_SESSION_KEY_PREFIX}${dateKey}`;
}

export function parseDailyVisitCount(docData) {
  if (!docData || typeof docData !== 'object') return 0;
  const parsed = Math.floor(Number(docData.count));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

const inFlightVisitDateKeys = new Set();

/**
 * Ghi nhận tối đa 1 lượt truy cập / phiên trình duyệt / ngày (UTC+7).
 * Luôn bọc an toàn trong try/catch để không làm gián đoạn trải nghiệm người dùng.
 */
export async function runSessionVisitTrack({
  nowMs = Date.now(),
  storage = typeof window !== 'undefined' ? window.sessionStorage : null,
  writeVisit,
} = {}) {
  const dateKey = getTodayVisitDateKey(nowMs);
  const sessionKey = getVisitSessionStorageKey(dateKey);

  try {
    if (storage && typeof storage.getItem === 'function') {
      if (storage.getItem(sessionKey) === '1') {
        return { counted: false, skipped: true, dateKey, reason: 'session-already-counted' };
      }
    }
  } catch {
    // Bỏ qua lỗi đọc sessionStorage trong chế độ riêng tư hạn chế
  }

  if (typeof writeVisit !== 'function') {
    return { counted: false, skipped: true, dateKey, reason: 'no-writer' };
  }

  if (inFlightVisitDateKeys.has(dateKey)) {
    return { counted: false, skipped: true, dateKey, reason: 'in-flight' };
  }

  inFlightVisitDateKeys.add(dateKey);
  try {
    await writeVisit(dateKey);
    try {
      if (storage && typeof storage.setItem === 'function') {
        storage.setItem(sessionKey, '1');
      }
    } catch {
      // Bỏ qua lỗi ghi sessionStorage
    }
    return { counted: true, skipped: false, dateKey };
  } catch (err) {
    return {
      counted: false,
      skipped: false,
      dateKey,
      error: err?.message || 'unknown',
    };
  } finally {
    inFlightVisitDateKeys.delete(dateKey);
  }
}
