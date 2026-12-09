export const STREAK_STORAGE_KEY = 'vsat_study_streak';
export const STREAK_UNLOCK_DAYS = 3;

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const ISO_DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export const STREAK_TIERS = [
  {
    id: 'ice',
    level: 1,
    minDays: 3,
    maxDays: 6,
    name: 'Kim cương Băng tinh',
    englishName: 'Ice Crystal',
    rangeLabel: '3 – 6 ngày',
    shortLabel: 'Băng tinh',
  },
  {
    id: 'cobalt',
    level: 2,
    minDays: 7,
    maxDays: 13,
    name: 'Kim cương Cobalt',
    englishName: 'Cobalt Cut',
    rangeLabel: '7 – 13 ngày',
    shortLabel: 'Cobalt',
  },
  {
    id: 'emerald',
    level: 3,
    minDays: 14,
    maxDays: 29,
    name: 'Kim cương Lục bảo',
    englishName: 'Emerald Facet',
    rangeLabel: '14 – 29 ngày',
    shortLabel: 'Lục bảo',
  },
  {
    id: 'gold',
    level: 4,
    minDays: 30,
    maxDays: 59,
    name: 'Kim cương Hoàng kim',
    englishName: 'Amber Gold',
    rangeLabel: '30 – 59 ngày',
    shortLabel: 'Hoàng kim',
  },
  {
    id: 'prismatic',
    level: 5,
    minDays: 60,
    maxDays: null,
    name: 'Kim cương Lăng kính',
    englishName: 'Prismatic Sovereign',
    rangeLabel: '60+ ngày',
    shortLabel: 'Lăng kính',
  },
];

export function isValidDateKey(value) {
  if (typeof value !== 'string' || !ISO_DATE_KEY_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Converts a Date, ISO string, or epoch ms into a YYYY-MM-DD calendar key in UTC+7 (Vietnam).
 */
export function getVietnamDateKey(dateInput = new Date()) {
  const date =
    dateInput instanceof Date
      ? dateInput
      : typeof dateInput === 'number' || typeof dateInput === 'string'
        ? new Date(dateInput)
        : new Date();
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return null;
  }
  const vnTime = new Date(date.getTime() + VN_OFFSET_MS);
  const year = vnTime.getUTCFullYear();
  const month = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnTime.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey, deltaDays = 0) {
  if (!isValidDateKey(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + Math.trunc(Number(deltaDays) || 0)));
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getVietnamYesterdayKey(now = new Date()) {
  const todayKey = getVietnamDateKey(now);
  return todayKey ? shiftDateKey(todayKey, -1) : null;
}

export function createEmptyStreak() {
  return {
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    unlockedAt: null,
    updatedAt: null,
  };
}

export function normalizeStreakData(raw) {
  if (!raw || typeof raw !== 'object') {
    return createEmptyStreak();
  }
  const parsedCurrent = Number(raw.currentStreak);
  const currentStreak =
    Number.isFinite(parsedCurrent) && parsedCurrent >= 0 ? Math.floor(parsedCurrent) : 0;

  const parsedBest = Number(raw.bestStreak);
  const bestBase = Number.isFinite(parsedBest) && parsedBest >= 0 ? Math.floor(parsedBest) : 0;
  const bestStreak = Math.max(currentStreak, bestBase);

  const lastActiveDate = isValidDateKey(raw.lastActiveDate) ? raw.lastActiveDate : null;
  const unlockedAt =
    typeof raw.unlockedAt === 'string' && raw.unlockedAt.trim() ? raw.unlockedAt.trim() : null;
  const updatedAt =
    typeof raw.updatedAt === 'string' && raw.updatedAt.trim() ? raw.updatedAt.trim() : null;

  return {
    currentStreak,
    bestStreak,
    lastActiveDate,
    unlockedAt,
    updatedAt,
  };
}

export function isStreakEmpty(raw) {
  const n = normalizeStreakData(raw);
  return n.currentStreak === 0 && n.bestStreak === 0 && !n.lastActiveDate;
}

export function loadStreak() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyStreak();
  }
  try {
    const raw = window.localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) return createEmptyStreak();
    return normalizeStreakData(JSON.parse(raw));
  } catch {
    return createEmptyStreak();
  }
}

export function saveStreak(data) {
  const normalized = normalizeStreakData(data);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
  return normalized;
}

export function getStreakTier(days) {
  const count = Math.max(0, Math.floor(Number(days) || 0));
  if (count < STREAK_UNLOCK_DAYS) return null;
  for (let i = STREAK_TIERS.length - 1; i >= 0; i -= 1) {
    if (count >= STREAK_TIERS[i].minDays) {
      return STREAK_TIERS[i];
    }
  }
  return STREAK_TIERS[0];
}

export function getNextStreakTier(days) {
  const count = Math.max(0, Math.floor(Number(days) || 0));
  if (count < STREAK_UNLOCK_DAYS) {
    return STREAK_TIERS[0];
  }
  for (const tier of STREAK_TIERS) {
    if (count < tier.minDays) {
      return tier;
    }
  }
  return null;
}

export function getEffectiveStreakStatus(streakData, now = new Date()) {
  const normalized = normalizeStreakData(streakData);
  const todayKey = getVietnamDateKey(now);
  const yesterdayKey = todayKey ? shiftDateKey(todayKey, -1) : null;

  const isActiveToday = Boolean(todayKey && normalized.lastActiveDate === todayKey);
  const isAlive = Boolean(
    normalized.lastActiveDate &&
      todayKey &&
      (normalized.lastActiveDate === todayKey ||
        normalized.lastActiveDate === yesterdayKey ||
        normalized.lastActiveDate > todayKey)
  );

  const effectiveStreak = isAlive ? normalized.currentStreak : 0;
  const bestStreak = Math.max(normalized.bestStreak, effectiveStreak);
  const isUnlocked = effectiveStreak >= STREAK_UNLOCK_DAYS;
  const daysToUnlock = isUnlocked ? 0 : Math.max(0, STREAK_UNLOCK_DAYS - effectiveStreak);
  const tier = getStreakTier(effectiveStreak);
  const nextTier = getNextStreakTier(effectiveStreak);

  let progressToNextPct = 100;
  if (!isUnlocked) {
    progressToNextPct = Math.min(
      100,
      Math.max(0, Math.round((effectiveStreak / STREAK_UNLOCK_DAYS) * 100))
    );
  } else if (nextTier && tier) {
    const span = Math.max(1, nextTier.minDays - tier.minDays);
    const done = Math.max(0, effectiveStreak - tier.minDays);
    progressToNextPct = Math.min(100, Math.max(0, Math.round((done / span) * 100)));
  }

  return {
    raw: normalized,
    effectiveStreak,
    bestStreak,
    lastActiveDate: normalized.lastActiveDate,
    unlockedAt: normalized.unlockedAt,
    todayKey,
    isActiveToday,
    isUnlocked,
    daysToUnlock,
    tier,
    nextTier,
    progressToNextPct,
  };
}

export function recordStreakActivity(currentState, now = new Date()) {
  const base = normalizeStreakData(currentState);
  const prevStatus = getEffectiveStreakStatus(base, now);
  const todayKey = getVietnamDateKey(now);
  const yesterdayKey = todayKey ? shiftDateKey(todayKey, -1) : null;
  const nowDate =
    now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const nowIso = nowDate.toISOString();

  if (!todayKey) {
    return {
      streak: base,
      changed: false,
      justUnlocked: false,
      tierUpgraded: false,
      prevTier: prevStatus.tier,
      nextTier: prevStatus.tier,
    };
  }

  let nextCurrent = base.currentStreak;
  let nextLastActiveDate = base.lastActiveDate;
  let changed = false;

  if (base.lastActiveDate === todayKey) {
    if (base.currentStreak === 0) {
      nextCurrent = 1;
      changed = true;
    }
  } else if (base.lastActiveDate && base.lastActiveDate > todayKey) {
    // Guard against minor device clock skew without corrupting future-stamped streak
    changed = false;
  } else if (base.lastActiveDate === yesterdayKey) {
    nextCurrent = Math.max(0, base.currentStreak) + 1;
    nextLastActiveDate = todayKey;
    changed = true;
  } else {
    nextCurrent = 1;
    nextLastActiveDate = todayKey;
    changed = true;
  }

  const nextBest = Math.max(base.bestStreak, nextCurrent);
  const nextUnlockedAt = base.unlockedAt || (nextCurrent >= STREAK_UNLOCK_DAYS ? nowIso : null);

  const streak = normalizeStreakData({
    currentStreak: nextCurrent,
    bestStreak: nextBest,
    lastActiveDate: nextLastActiveDate,
    unlockedAt: nextUnlockedAt,
    updatedAt: changed ? nowIso : base.updatedAt || nowIso,
  });

  const nextTier = getStreakTier(streak.currentStreak);
  const justUnlocked = !prevStatus.isUnlocked && streak.currentStreak >= STREAK_UNLOCK_DAYS;
  const tierUpgraded = Boolean(
    nextTier && (!prevStatus.tier || nextTier.level > prevStatus.tier.level)
  );

  return {
    streak,
    changed,
    justUnlocked,
    tierUpgraded,
    prevTier: prevStatus.tier,
    nextTier,
  };
}

export function recordAndSaveStreakActivity(now = new Date()) {
  const current = loadStreak();
  const outcome = recordStreakActivity(current, now);
  saveStreak(outcome.streak);
  return outcome;
}

/**
 * Reconstructs streak from existing self-study mock history & completed (non-disqualified) proctored mock sessions.
 */
export function deriveStreakFromHistory(
  { subjects = {}, proctoredHistory = [] } = {},
  now = new Date()
) {
  const todayKey = getVietnamDateKey(now);
  const yesterdayKey = todayKey ? shiftDateKey(todayKey, -1) : null;
  if (!todayKey) return createEmptyStreak();

  const dateKeys = new Set();

  if (subjects && typeof subjects === 'object') {
    for (const subj of Object.values(subjects)) {
      const history = Array.isArray(subj?.mock_history) ? subj.mock_history : [];
      for (const entry of history) {
        const ts = entry?.completedAt || entry?.submittedAt;
        if (!ts) continue;
        const key = getVietnamDateKey(ts);
        if (key && key <= todayKey) {
          dateKeys.add(key);
        }
      }
    }
  }

  if (Array.isArray(proctoredHistory)) {
    for (const session of proctoredHistory) {
      if (!session || session.status === 'disqualified') continue;
      const ts = session.completedAt || session.submittedAt;
      if (!ts) continue;
      const key = getVietnamDateKey(ts);
      if (key && key <= todayKey) {
        dateKeys.add(key);
      }
    }
  }

  if (dateKeys.size === 0) {
    return createEmptyStreak();
  }

  const sorted = [...dateKeys].sort();
  let bestRun = 1;
  let currentRun = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    const prevPlusOne = shiftDateKey(sorted[i - 1], 1);
    if (prevPlusOne === sorted[i]) {
      currentRun += 1;
      if (currentRun > bestRun) {
        bestRun = currentRun;
      }
    } else {
      currentRun = 1;
    }
  }

  const lastActiveDate = sorted[sorted.length - 1];
  const isAlive = lastActiveDate === todayKey || lastActiveDate === yesterdayKey;
  const activeStreak = isAlive ? currentRun : 0;
  const nowIso = (now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date()).toISOString();

  return normalizeStreakData({
    currentStreak: activeStreak,
    bestStreak: bestRun,
    lastActiveDate,
    unlockedAt: bestRun >= STREAK_UNLOCK_DAYS || activeStreak >= STREAK_UNLOCK_DAYS ? nowIso : null,
    updatedAt: nowIso,
  });
}

export function mergeStreakData(cloudStreak, localStreak, now = new Date()) {
  const c = normalizeStreakData(cloudStreak);
  const l = normalizeStreakData(localStreak);

  if (isStreakEmpty(c)) return l;
  if (isStreakEmpty(l)) return c;

  const cStatus = getEffectiveStreakStatus(c, now);
  const lStatus = getEffectiveStreakStatus(l, now);

  let chosen = c;
  if (lStatus.effectiveStreak > cStatus.effectiveStreak) {
    chosen = l;
  } else if (
    lStatus.effectiveStreak === cStatus.effectiveStreak &&
    (l.lastActiveDate || '') > (c.lastActiveDate || '')
  ) {
    chosen = l;
  }

  let unlockedAt = null;
  if (c.unlockedAt && l.unlockedAt) {
    unlockedAt = c.unlockedAt <= l.unlockedAt ? c.unlockedAt : l.unlockedAt;
  } else {
    unlockedAt = c.unlockedAt || l.unlockedAt || null;
  }

  const bestStreak = Math.max(c.bestStreak, l.bestStreak, chosen.currentStreak);
  const nowIso = (now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date()).toISOString();

  return normalizeStreakData({
    currentStreak: chosen.currentStreak,
    bestStreak,
    lastActiveDate: chosen.lastActiveDate,
    unlockedAt: unlockedAt || (bestStreak >= STREAK_UNLOCK_DAYS ? nowIso : null),
    updatedAt: chosen.updatedAt || c.updatedAt || l.updatedAt || nowIso,
  });
}
