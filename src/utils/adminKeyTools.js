import {
  VN_OFFSET_MS,
  getVietnamDateParts,
  isUserOnline,
  normalizeSearchText,
  toEpochMs,
} from './adminAnalytics.js';

export const KEY_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const KEY_DIGITS = '23456789';

const PASSWORD_UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const PASSWORD_LOWER = 'abcdefghijkmnopqrstuvwxyz';
const PASSWORD_DIGITS = '23456789';
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export const ADMIN_KEY_PLANS = {
  '1m': {
    plan: '1m',
    planLabel: '1 tháng',
    durationDays: 30,
    isLifetime: false,
    displayMeta: '30 ngày',
    defaultPrice: 32000,
  },
  '3m': {
    plan: '3m',
    planLabel: '3 tháng',
    durationDays: 90,
    isLifetime: false,
    displayMeta: '90 ngày',
    defaultPrice: 69000,
  },
  '1y': {
    plan: '1y',
    planLabel: '1 năm',
    durationDays: 365,
    isLifetime: false,
    displayMeta: '365 ngày',
    defaultPrice: 99000,
  },
  lifetime: {
    plan: 'lifetime',
    planLabel: 'Vĩnh viễn',
    durationDays: null,
    isLifetime: true,
    displayMeta: 'Không giới hạn',
    defaultPrice: 199000,
  },
};

export const ADMIN_KEY_PLAN_LIST = [
  ADMIN_KEY_PLANS['1m'],
  ADMIN_KEY_PLANS['3m'],
  ADMIN_KEY_PLANS['1y'],
  ADMIN_KEY_PLANS.lifetime,
];

export const PRICE_PRESETS = [
  { plan: '1m', price: 32000, label: '32.000 đ' },
  { plan: '3m', price: 69000, label: '69.000 đ' },
  { plan: '1y', price: 99000, label: '99.000 đ' },
  { plan: 'lifetime', price: 199000, label: '199.000 đ' },
];

export const PLAN_DEFAULT_DAYS = {
  '1m': 30,
  '3m': 90,
  '1y': 365,
};

function randomIntBelow(maxExclusive) {
  const bound = Math.floor(maxExclusive);
  if (bound <= 1) return 0;
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const limit = Math.floor(0x1_0000_0000 / bound) * bound;
    const buf = new Uint32Array(1);
    while (true) {
      cryptoObj.getRandomValues(buf);
      if (buf[0] < limit) {
        return buf[0] % bound;
      }
    }
  }
  return Math.floor(Math.random() * bound);
}

function pickRandomChar(charset) {
  return charset[randomIntBelow(charset.length)];
}

function shuffleArrayInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randomIntBelow(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function generateLicenseKey() {
  const chars = [];
  for (let i = 0; i < 8; i += 1) {
    chars.push(pickRandomChar(KEY_LETTERS));
  }
  for (let i = 0; i < 8; i += 1) {
    chars.push(pickRandomChar(KEY_DIGITS));
  }
  return shuffleArrayInPlace(chars).join('');
}

export function formatAdminKeyGroups(code) {
  const clean = String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 16);
  return clean.replace(/(.{4})(?=.)/g, '$1-');
}

export function validateAdminKeyCode(code) {
  const text = String(code || '');
  if (text.length !== 16) return false;
  let letterCount = 0;
  let digitCount = 0;
  for (const ch of text) {
    if (KEY_LETTERS.includes(ch)) letterCount += 1;
    else if (KEY_DIGITS.includes(ch)) digitCount += 1;
    else return false;
  }
  return letterCount === 8 && digitCount === 8;
}

export function parsePositiveVnd(raw) {
  if (raw === null || raw === undefined || typeof raw === 'boolean') return null;
  if (typeof raw === 'number') {
    if (Number.isSafeInteger(raw) && raw > 0) return raw;
    return Number.isNaN(raw) ? NaN : NaN;
  }
  const cleaned = String(raw)
    .trim()
    .replace(/(?:vnđ|vnd|đ)$/i, '')
    .replace(/[\s_]+/g, '');
  if (!cleaned) return null;

  if (cleaned.includes('.') || cleaned.includes(',')) {
    if (!/^\d+(?:[.,]\d{3})+$/.test(cleaned)) return NaN;
    const n = Number(cleaned.replace(/[.,]/g, ''));
    return Number.isSafeInteger(n) && n > 0 ? n : NaN;
  }
  if (!/^\d+$/.test(cleaned)) return NaN;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) && n > 0 ? n : NaN;
}

export function formatEpochMsVn(epochMs) {
  const ms = Number(epochMs);
  if (!Number.isFinite(ms) || ms <= 0) return '';
  return getVietnamDateParts(ms).displayDateTime;
}

export function formatEpochMsDateInputVn(epochMs) {
  const ms = Number(epochMs);
  if (!Number.isFinite(ms) || ms <= 0) return '';
  return getVietnamDateParts(ms).dateKey;
}

export function getTodayVnDateStr(nowMs = Date.now()) {
  return getVietnamDateParts(nowMs).dateKey;
}

export function addDaysToDateStr(baseDateStr, days) {
  if (!ISO_DATE_RE.test(String(baseDateStr || '').trim())) return '';
  const [y, m, d] = baseDateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + Math.trunc(Number(days) || 0)));
  return dt.toISOString().slice(0, 10);
}

export function parseVnDateToEndOfDayDate(dateStr) {
  const text = String(dateStr || '').trim();
  if (!ISO_DATE_RE.test(text)) {
    throw new Error('Ngày hết hạn phải theo định dạng YYYY-MM-DD.');
  }
  const [year, month, day] = text.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error('Ngày hết hạn không hợp lệ.');
  }
  return new Date(`${text}T23:59:59+07:00`);
}

export function normalizeLicenseKeyDoc(docId, data = {}) {
  const code = String(data?.code || docId || '').trim().toUpperCase();
  const planId = String(
    data?.plan || (data?.isLifetime ? 'lifetime' : '1m')
  ).trim();
  const planMeta = ADMIN_KEY_PLANS[planId] || ADMIN_KEY_PLANS['1m'];
  const isLifetime = Boolean(data?.isLifetime === true || planId === 'lifetime');
  const createdAtMs = toEpochMs(data?.createdAt);
  const rawPrice = data?.price;
  const price =
    typeof rawPrice === 'number' && Number.isFinite(rawPrice)
      ? Math.max(0, Math.round(rawPrice))
      : null;

  return {
    code,
    formattedCode: formatAdminKeyGroups(code),
    plan: planId,
    planLabel: String(data?.planLabel || planMeta.planLabel).trim(),
    durationDays: isLifetime ? null : data?.durationDays ?? planMeta.durationDays,
    isLifetime,
    createdAtMs,
    createdAtLabel: createdAtMs > 0 ? formatEpochMsVn(createdAtMs) : '—',
    note: String(data?.note || '').trim(),
    isTester: typeof data?.isTester === 'boolean' ? data.isTester : null,
    price,
    source: String(data?.source || '').trim(),
  };
}

export function generateReadablePassword(length = 10) {
  const targetLen = Math.max(8, Math.trunc(Number(length) || 10));
  const chars = [
    pickRandomChar(PASSWORD_UPPER),
    pickRandomChar(PASSWORD_UPPER),
    pickRandomChar(PASSWORD_LOWER),
    pickRandomChar(PASSWORD_LOWER),
    pickRandomChar(PASSWORD_LOWER),
    pickRandomChar(PASSWORD_LOWER),
    pickRandomChar(PASSWORD_LOWER),
    pickRandomChar(PASSWORD_DIGITS),
    pickRandomChar(PASSWORD_DIGITS),
    pickRandomChar(PASSWORD_DIGITS),
  ];
  const pool = PASSWORD_UPPER + PASSWORD_LOWER + PASSWORD_DIGITS;
  while (chars.length < targetLen) {
    chars.push(pickRandomChar(pool));
  }
  return shuffleArrayInPlace(chars).join('');
}

export async function copyTextToClipboard(text) {
  const str = String(text ?? '');
  if (!str) return false;

  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {
    // Fallback to execCommand below
  }

  if (typeof document === 'undefined' || !document.body) return false;
  const ta = document.createElement('textarea');
  ta.value = str;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  ta.style.pointerEvents = 'none';
  document.body.appendChild(ta);
  ta.select();
  try {
    return Boolean(document.execCommand('copy'));
  } catch {
    return false;
  } finally {
    document.body.removeChild(ta);
  }
}

export function extractActivitySummary(fsData) {
  const data = fsData && typeof fsData === 'object' ? fsData : {};
  const subjects =
    data.subjects && typeof data.subjects === 'object' ? data.subjects : {};

  let totalCompleted = 0;
  let totalMocks = 0;
  let totalStudySeconds = 0;
  const activeDateKeys = new Set();

  for (const subj of Object.values(subjects)) {
    if (!subj || typeof subj !== 'object') continue;
    const dbObj = subj.db && typeof subj.db === 'object' ? subj.db : {};
    const completedLen = Array.isArray(dbObj.completedCodes) ? dbObj.completedCodes.length : 0;
    const lifetimeRaw = Number(subj.lifetime_done);
    const lifetimeDone = Number.isFinite(lifetimeRaw) && lifetimeRaw > 0 ? Math.floor(lifetimeRaw) : 0;
    totalCompleted += Math.max(lifetimeDone, completedLen);

    const studySec = Number(subj.total_study_seconds);
    if (Number.isFinite(studySec) && studySec > 0) {
      totalStudySeconds += Math.floor(studySec);
    }

    if (Array.isArray(subj.mock_history)) {
      totalMocks += subj.mock_history.length;
      for (const entry of subj.mock_history) {
        if (!entry || typeof entry !== 'object') continue;
        const ms = toEpochMs(entry.completedAt || entry.submittedAt);
        if (ms > 0) {
          activeDateKeys.add(formatEpochMsDateInputVn(ms));
        }
      }
    }
  }

  if (Array.isArray(data.proctored_mock_history)) {
    totalMocks += data.proctored_mock_history.length;
    for (const session of data.proctored_mock_history) {
      if (!session || typeof session !== 'object' || session.status === 'disqualified') {
        continue;
      }
      const ms = toEpochMs(session.completedAt || session.submittedAt);
      if (ms > 0) {
        activeDateKeys.add(formatEpochMsDateInputVn(ms));
      }
    }
  }

  const streakObj = data.streak && typeof data.streak === 'object' ? data.streak : {};
  const lastActive = typeof streakObj.lastActiveDate === 'string' ? streakObj.lastActiveDate.trim() : '';
  if (ISO_DATE_RE.test(lastActive)) {
    activeDateKeys.add(lastActive);
  }

  return {
    totalCompletedExercises: totalCompleted,
    totalMockExams: totalMocks,
    totalActiveDays: activeDateKeys.size,
    totalStudyMinutes: Math.round(totalStudySeconds / 60),
  };
}

export function serializeAdminUserRecord(uid, fsData = null, authUser = null, nowMs = Date.now()) {
  const data = fsData && typeof fsData === 'object' ? fsData : {};
  const profile = data.profile && typeof data.profile === 'object' ? data.profile : {};

  const authEmail = String(authUser?.email || '').trim();
  const email = String(data.email || authEmail || '').trim();
  const emailPrefix = email.includes('@') ? email.split('@')[0].trim().toLowerCase() : '';

  const username = String(profile.username || data.username || emailPrefix || '')
    .trim()
    .toLowerCase();

  const authDisplayName = String(authUser?.displayName || '').trim();
  const displayName =
    String(
      profile.displayName ||
        profile.name ||
        data.displayName ||
        authDisplayName ||
        username ||
        'Bạn học V-SAT'
    ).trim() || 'Bạn học V-SAT';

  const isAdmin = Boolean(
    data.isAdmin === true ||
      profile.isAdmin === true ||
      email.toLowerCase() === 'khoa@vsat.local'
  );

  let createdMs = toEpochMs(data.createdAt);
  if (createdMs <= 0 && authUser?.creationTime) {
    createdMs = toEpochMs(authUser.creationTime);
  }
  const lastSignInMs = authUser?.lastSignInTime ? toEpochMs(authUser.lastSignInTime) : 0;
  const lastActiveMs = toEpochMs(data.lastActiveAt);
  const online = isUserOnline(data, nowMs);

  let licObj = null;
  if (data.license && typeof data.license === 'object') {
    licObj = data.license;
  } else if (data.plan || data.isLifetime === true) {
    licObj = {
      plan: data.plan,
      planLabel: data.planLabel,
      code: data.code,
      durationDays: data.durationDays,
      isLifetime: data.isLifetime,
      activatedAt: data.activatedAt,
      expiresAt: data.expiresAt,
    };
  }

  let licenseInfo;
  if (!licObj) {
    licenseInfo = {
      hasLicense: false,
      plan: 'free',
      planLabel: 'Chưa kích hoạt',
      code: '',
      durationDays: null,
      isLifetime: false,
      activatedAt: '',
      expiresAt: '',
      expiresAtDateInput: '',
      expiresAtMs: 0,
      remainingDays: 0,
      status: 'free',
      statusLabel: 'Chưa kích hoạt',
    };
  } else {
    const rawPlan = String(licObj.plan || '').trim();
    const isLifetime = Boolean(licObj.isLifetime === true || rawPlan === 'lifetime');
    const planId = isLifetime
      ? 'lifetime'
      : ADMIN_KEY_PLANS[rawPlan]
        ? rawPlan
        : '1m';
    const planMeta = ADMIN_KEY_PLANS[planId] || ADMIN_KEY_PLANS['1m'];
    const planLabel = String(licObj.planLabel || planMeta.planLabel).trim();
    const activatedMs = toEpochMs(licObj.activatedAt);
    const expiresMs = isLifetime ? 0 : toEpochMs(licObj.expiresAt);

    let status;
    let statusLabel;
    let remainingDays;
    if (isLifetime) {
      status = 'lifetime';
      statusLabel = 'Vĩnh viễn';
      remainingDays = null;
    } else if (expiresMs > nowMs) {
      status = 'active';
      remainingDays = Math.max(1, Math.ceil((expiresMs - nowMs) / MS_PER_DAY));
      statusLabel = `Còn ${remainingDays} ngày`;
    } else {
      status = 'expired';
      remainingDays = 0;
      statusLabel = 'Đã hết hạn';
    }

    licenseInfo = {
      hasLicense: true,
      plan: planId,
      planLabel,
      code: String(licObj.code || ''),
      durationDays: isLifetime ? null : licObj.durationDays ?? null,
      isLifetime,
      activatedAt: formatEpochMsVn(activatedMs),
      expiresAt: isLifetime ? 'Vĩnh viễn' : formatEpochMsVn(expiresMs),
      expiresAtDateInput: isLifetime ? '' : formatEpochMsDateInputVn(expiresMs),
      expiresAtMs: expiresMs,
      remainingDays,
      status,
      statusLabel,
    };
  }

  const rawStreak = data.streak && typeof data.streak === 'object' ? data.streak : {};
  const parsedCurrent = Number(rawStreak.currentStreak);
  const currentStreak =
    Number.isFinite(parsedCurrent) && parsedCurrent >= 0 ? Math.floor(parsedCurrent) : 0;
  const parsedBest = Number(rawStreak.bestStreak);
  const bestStreak = Math.max(
    currentStreak,
    Number.isFinite(parsedBest) && parsedBest >= 0 ? Math.floor(parsedBest) : 0
  );

  const rawLastDate =
    typeof rawStreak.lastActiveDate === 'string' ? rawStreak.lastActiveDate.trim() : '';
  const lastActiveDate = ISO_DATE_RE.test(rawLastDate) ? rawLastDate : '';

  const todayVnKey = getTodayVnDateStr(nowMs);
  const yesterdayVnKey = addDaysToDateStr(todayVnKey, -1);
  const isStreakAlive = Boolean(
    lastActiveDate &&
      (lastActiveDate === todayVnKey ||
        lastActiveDate === yesterdayVnKey ||
        lastActiveDate > todayVnKey)
  );
  const effectiveStreak = isStreakAlive ? currentStreak : 0;

  return {
    uid: String(uid || ''),
    hasFirestoreDoc: fsData !== null && fsData !== undefined,
    hasAuthAccount: authUser !== null && authUser !== undefined,
    disabled: Boolean(authUser?.disabled),
    email,
    username,
    displayName,
    isAdmin,
    createdAt: formatEpochMsVn(createdMs) || '—',
    lastSignInAt: formatEpochMsVn(lastSignInMs) || '—',
    lastActiveAt: formatEpochMsVn(lastActiveMs) || '—',
    isOnline: online,
    license: licenseInfo,
    streak: {
      currentStreak,
      bestStreak,
      effectiveStreak,
      lastActiveDate,
      unlockedAt: String(rawStreak.unlockedAt || ''),
      isAlive: isStreakAlive,
    },
    activity: extractActivitySummary(data),
    rawData: data,
  };
}

export function searchAdminUsers(userDocs = [], query = '', nowMs = Date.now()) {
  const rawQuery = String(query || '').trim();
  if (!rawQuery) return [];

  const qLower = rawQuery.toLowerCase();
  const qFolded = normalizeSearchText(rawQuery);
  const scored = [];

  for (const docItem of Array.isArray(userDocs) ? userDocs : []) {
    if (!docItem || typeof docItem !== 'object') continue;
    const uid = String(docItem.id || docItem.uid || '').trim();
    if (!uid) continue;
    const profile =
      docItem.profile && typeof docItem.profile === 'object' ? docItem.profile : {};

    const emailVal = String(docItem.email || '').trim().toLowerCase();
    const emailPrefix = emailVal.includes('@') ? emailVal.split('@')[0] : '';
    const usernameVal = String(
      profile.username || docItem.username || emailPrefix || ''
    )
      .trim()
      .toLowerCase();

    const displayCandidates = [
      String(docItem.displayName || '').trim(),
      String(profile.displayName || '').trim(),
      String(profile.name || '').trim(),
    ].filter(Boolean);

    let bestScore = 0;
    if (uid.toLowerCase() === qLower) {
      bestScore = 100;
    } else if (emailVal && emailVal === qLower) {
      bestScore = 98;
    } else if (usernameVal && usernameVal === qLower) {
      bestScore = 96;
    } else if (displayCandidates.some((d) => d.toLowerCase() === qLower)) {
      bestScore = 92;
    } else if (
      qFolded &&
      displayCandidates.some((d) => normalizeSearchText(d) === qFolded)
    ) {
      bestScore = 90;
    } else if (
      (usernameVal && usernameVal.startsWith(qLower)) ||
      (emailVal && emailVal.startsWith(qLower)) ||
      displayCandidates.some((d) => d.toLowerCase().startsWith(qLower)) ||
      (qFolded &&
        displayCandidates.some((d) => normalizeSearchText(d).startsWith(qFolded)))
    ) {
      bestScore = 75;
    } else if (
      uid.toLowerCase().includes(qLower) ||
      (usernameVal && usernameVal.includes(qLower)) ||
      (emailVal && emailVal.includes(qLower)) ||
      displayCandidates.some((d) => d.toLowerCase().includes(qLower)) ||
      (qFolded &&
        displayCandidates.some((d) => normalizeSearchText(d).includes(qFolded)))
    ) {
      bestScore = 55;
    }

    if (bestScore > 0) {
      scored.push({
        score: bestScore,
        record: serializeAdminUserRecord(uid, docItem, null, nowMs),
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return normalizeSearchText(a.record.displayName || a.record.uid).localeCompare(
      normalizeSearchText(b.record.displayName || b.record.uid)
    );
  });

  return scored.slice(0, 25).map((entry) => entry.record);
}

export function buildAdminUserUpdatePayload(
  existingData = null,
  formValues = {},
  { createTimestamp = (d) => d, nowMs = Date.now() } = {}
) {
  const existing = existingData && typeof existingData === 'object' ? existingData : {};
  const existingProfile =
    existing.profile && typeof existing.profile === 'object' ? existing.profile : {};
  const existingLicense =
    existing.license && typeof existing.license === 'object' ? existing.license : {};
  const existingStreak =
    existing.streak && typeof existing.streak === 'object' ? existing.streak : {};

  const cleanName = String(
    formValues.displayName !== undefined
      ? formValues.displayName
      : existing.displayName || existingProfile.displayName || ''
  ).trim();
  if (cleanName.length < 2 || cleanName.length > 50) {
    throw new Error('Tên hiển thị cần từ 2 đến 50 ký tự.');
  }

  const planId = String(formValues.plan || 'free').trim();
  const validPlans = ['free', '1m', '3m', '1y', 'lifetime'];
  if (!validPlans.includes(planId)) {
    throw new Error(`Gói bản quyền không hợp lệ: ${planId}`);
  }

  const nowDate = new Date(nowMs);
  const nowIso = nowDate.toISOString();
  const todayVnKey = getTodayVnDateStr(nowMs);
  const yesterdayVnKey = addDaysToDateStr(todayVnKey, -1);

  const existingActivatedAt =
    existingLicense.activatedAt !== undefined && existingLicense.activatedAt !== null
      ? existingLicense.activatedAt
      : createTimestamp(nowDate);

  let nextLicense = null;
  if (planId === 'lifetime') {
    nextLicense = {
      code: String(existingLicense.code || 'ADMIN_GRANTED'),
      plan: 'lifetime',
      planLabel: ADMIN_KEY_PLANS.lifetime.planLabel,
      durationDays: null,
      isLifetime: true,
      activatedAt: existingActivatedAt,
      expiresAt: null,
    };
  } else if (planId !== 'free') {
    const planMeta = ADMIN_KEY_PLANS[planId];
    const rawExpiresDate = String(formValues.expiresDate || '').trim();
    if (!rawExpiresDate) {
      throw new Error('Vui lòng chọn ngày hết hạn cho gói thời hạn.');
    }
    const expiresDateObj = parseVnDateToEndOfDayDate(rawExpiresDate);
    const remainingSecs = (expiresDateObj.getTime() - nowDate.getTime()) / 1000;
    const computedDurationDays =
      remainingSecs > 0
        ? Math.max(1, Math.ceil(remainingSecs / 86400))
        : Number(planMeta.durationDays);

    nextLicense = {
      code: String(existingLicense.code || 'ADMIN_GRANTED'),
      plan: planMeta.plan,
      planLabel: planMeta.planLabel,
      durationDays: computedDurationDays,
      isLifetime: false,
      activatedAt: existingActivatedAt,
      expiresAt: createTimestamp(expiresDateObj),
    };
  }

  const rawCurrentStreak =
    formValues.currentStreak !== undefined
      ? formValues.currentStreak
      : existingStreak.currentStreak ?? 0;
  const rawBestStreak =
    formValues.bestStreak !== undefined
      ? formValues.bestStreak
      : existingStreak.bestStreak ?? 0;

  const currentStreak = Number(rawCurrentStreak);
  const parsedBestStreak = Number(rawBestStreak);
  if (
    !Number.isInteger(currentStreak) ||
    currentStreak < 0 ||
    !Number.isInteger(parsedBestStreak) ||
    parsedBestStreak < 0
  ) {
    throw new Error('Số ngày Streak phải là số nguyên không âm (>= 0).');
  }
  const bestStreak = Math.max(parsedBestStreak, currentStreak);

  let lastActiveDate = null;
  if (formValues.lastActiveDate !== undefined) {
    const lastActiveStr = String(formValues.lastActiveDate || '').trim();
    if (lastActiveStr) {
      if (!ISO_DATE_RE.test(lastActiveStr)) {
        throw new Error('Ngày hoạt động gần nhất phải theo định dạng YYYY-MM-DD.');
      }
      lastActiveDate = lastActiveStr;
    }
  } else if (
    typeof existingStreak.lastActiveDate === 'string' &&
    ISO_DATE_RE.test(existingStreak.lastActiveDate.trim())
  ) {
    lastActiveDate = existingStreak.lastActiveDate.trim();
  }

  if (currentStreak > 0 && (!lastActiveDate || lastActiveDate < yesterdayVnKey)) {
    lastActiveDate = todayVnKey;
  }

  const existingUnlockedAt = existingStreak.unlockedAt;
  const unlockedAt =
    typeof existingUnlockedAt === 'string' && existingUnlockedAt.trim()
      ? existingUnlockedAt
      : bestStreak >= 3
        ? nowIso
        : null;

  const nextStreak = {
    currentStreak,
    bestStreak,
    lastActiveDate,
    unlockedAt,
    updatedAt: nowIso,
  };

  const updateFields = {
    displayName: cleanName,
    'profile.displayName': cleanName,
    ...(Object.prototype.hasOwnProperty.call(existingProfile, 'name')
      ? { 'profile.name': cleanName }
      : {}),
    license: nextLicense,
    streak: nextStreak,
    updatedAt: nowIso,
  };

  if (nextLicense === null) {
    updateFields.plan = null;
    updateFields.planLabel = null;
    updateFields.isLifetime = false;
    updateFields.expiresAt = null;
    updateFields.durationDays = null;
  }

  const email = String(existing.email || formValues.email || '').trim();
  const derivedUsername = String(
    existingProfile.username ||
      existing.username ||
      (email.includes('@') ? email.split('@')[0] : '')
  )
    .trim()
    .toLowerCase();

  const mergeFields = {
    ...(email ? { email } : {}),
    displayName: cleanName,
    profile: {
      displayName: cleanName,
      ...(derivedUsername ? { username: derivedUsername } : {}),
    },
    license: nextLicense,
    streak: nextStreak,
    createdAt: existing.createdAt || nowIso,
    updatedAt: nowIso,
  };

  return {
    cleanName,
    nextLicense,
    nextStreak,
    nowIso,
    updateFields,
    mergeFields,
  };
}

export function getVnOffsetMs() {
  return VN_OFFSET_MS;
}
