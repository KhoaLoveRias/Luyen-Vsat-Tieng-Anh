export const ONLINE_WINDOW_MS = 5 * 60 * 1000;
export const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function padTwo(num) {
  return String(Math.max(0, Math.floor(Number(num) || 0))).padStart(2, '0');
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

export function computeUserMetrics(userDocs = [], nowMs = Date.now()) {
  const list = Array.isArray(userDocs) ? userDocs : [];
  let onlineUsers = 0;
  for (const docItem of list) {
    if (isUserOnline(docItem, nowMs)) {
      onlineUsers += 1;
    }
  }
  return {
    totalUsers: list.length,
    onlineUsers,
  };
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
