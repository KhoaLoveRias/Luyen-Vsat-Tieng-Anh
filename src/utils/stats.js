export const DAILY_STUDY_KEY = 'vsat_daily_study';
export const TOTAL_STUDY_KEY = 'vsat_total_study_seconds';
export const COMPLETED_EXERCISES_KEY = 'vsat_completed_exercises';
export const MOCK_HISTORY_KEY = 'vsat_mock_history';
export const LIFETIME_EXERCISES_KEY = 'vsat_lifetime_exercises_count';
export const LIFETIME_VOCAB_KEY = 'vsat_lifetime_vocab_count';
export const LIFETIME_PV_KEY = 'vsat_lifetime_pv_count';

/**
 * Returns local calendar date in YYYY-MM-DD (never UTC).
 */
export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatStudyTimeDigital(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = String(Math.floor(safe / 3600)).padStart(2, '0');
  const mins = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${hours}:${mins}:${secs}`;
}

export function formatStudyTimeVietnamese(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hours > 0) {
    return `${hours} giờ ${mins} phút ${secs} giây`;
  }
  if (mins > 0) {
    return `${mins} phút ${secs} giây`;
  }
  return `${secs} giây`;
}

export function saveDailyStudy(dailyObj) {
  if (typeof window === 'undefined') return;
  try {
    const normalized = {
      date: typeof dailyObj?.date === 'string' ? dailyObj.date : getLocalDateKey(),
      seconds: Math.max(0, Math.floor(Number(dailyObj?.seconds) || 0)),
    };
    window.localStorage.setItem(DAILY_STUDY_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadDailyStudy() {
  const today = getLocalDateKey();
  const fallback = { date: today, seconds: 0 };
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(DAILY_STUDY_KEY);
    if (!raw) {
      saveDailyStudy(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.date !== today) {
      saveDailyStudy(fallback);
      return fallback;
    }
    return {
      date: today,
      seconds: Math.max(0, Math.floor(Number(parsed.seconds) || 0)),
    };
  } catch {
    saveDailyStudy(fallback);
    return fallback;
  }
}

export function loadTotalStudySeconds() {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(TOTAL_STUDY_KEY);
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveTotalStudySeconds(seconds) {
  if (typeof window === 'undefined') return;
  try {
    const safe = Math.max(0, Math.floor(Number(seconds) || 0));
    window.localStorage.setItem(TOTAL_STUDY_KEY, String(safe));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

function saveCompletedExercises(list) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COMPLETED_EXERCISES_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadCompletedExercises(seedCodes = []) {
  const seed = Array.isArray(seedCodes) ? seedCodes.filter((c) => typeof c === 'string' && c) : [];
  if (typeof window === 'undefined') return [...new Set(seed)];

  try {
    const raw = window.localStorage.getItem(COMPLETED_EXERCISES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const stored = Array.isArray(parsed)
      ? parsed.filter((c) => typeof c === 'string' && c.trim().length > 0)
      : [];

    const merged = [...new Set([...stored, ...seed])];
    if (!raw || merged.length !== stored.length) {
      saveCompletedExercises(merged);
    }
    return merged;
  } catch {
    const fallback = [...new Set(seed)];
    saveCompletedExercises(fallback);
    return fallback;
  }
}

export function recordCompletedExercise(code, currentList = []) {
  if (typeof code !== 'string' || !code.trim()) return currentList;
  const clean = code.trim();
  const base = Array.isArray(currentList) ? currentList : [];
  if (base.includes(clean)) return base;

  const next = [...base, clean];
  saveCompletedExercises(next);
  return next;
}

export function mergeCompletedExercises(codes, currentList = []) {
  const incoming = Array.isArray(codes) ? codes.filter((c) => typeof c === 'string' && c.trim()) : [];
  const base = Array.isArray(currentList) ? currentList : [];
  const merged = [...new Set([...base, ...incoming])];
  if (merged.length !== base.length) {
    saveCompletedExercises(merged);
  }
  return merged;
}

function saveMockHistory(history) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadMockHistory() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MOCK_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && Number.isFinite(Number(entry.score)))
      .map((entry) => ({
        score: Number(entry.score),
        maxScore: Number.isFinite(Number(entry.maxScore)) ? Number(entry.maxScore) : 150,
        submittedAt:
          typeof entry.submittedAt === 'string' ? entry.submittedAt : new Date().toISOString(),
        autoSubmitted: Boolean(entry.autoSubmitted),
      }));
  } catch {
    return [];
  }
}

export function recordMockAttempt(
  score,
  currentHistory = [],
  { maxScore = 150, autoSubmitted = false } = {}
) {
  const numericScore = Number(score);
  if (!Number.isFinite(numericScore)) return currentHistory;

  const entry = {
    score: numericScore,
    maxScore,
    submittedAt: new Date().toISOString(),
    autoSubmitted: Boolean(autoSubmitted),
  };

  const base = Array.isArray(currentHistory) ? currentHistory : [];
  const next = [...base, entry];
  saveMockHistory(next);
  return next;
}

export function getMockStats(history = []) {
  const list = Array.isArray(history) ? history : [];
  const count = list.length;
  if (count === 0) {
    return {
      count: 0,
      averageScore: null,
      averageLabel: 'Chưa có dữ liệu',
      bestScore: null,
    };
  }

  const sum = list.reduce((acc, item) => acc + (Number(item.score) || 0), 0);
  const avg = (sum / count).toFixed(1);
  const bestScore = Math.max(...list.map((item) => Number(item.score) || 0));

  return {
    count,
    averageScore: Number(avg),
    averageLabel: `${avg} / 150`,
    bestScore,
  };
}

function readIntegerCounter(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return null;
    return Math.floor(parsed);
  } catch {
    return null;
  }
}

function saveIntegerCounter(key, value) {
  if (typeof window === 'undefined') return;
  try {
    const safe = Math.max(0, Math.floor(Number(value) || 0));
    window.localStorage.setItem(key, String(safe));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadLifetimeExercisesCount(seedCodes = []) {
  const existing = readIntegerCounter(LIFETIME_EXERCISES_KEY);
  if (existing !== null) return existing;

  const uniqueSeed = Array.isArray(seedCodes)
    ? new Set(seedCodes.filter((c) => typeof c === 'string' && c.trim().length > 0)).size
    : 0;
  const completedLen = loadCompletedExercises(seedCodes).length;
  const initial = Math.max(completedLen, uniqueSeed);
  saveIntegerCounter(LIFETIME_EXERCISES_KEY, initial);
  return initial;
}

export function saveLifetimeExercisesCount(count) {
  saveIntegerCounter(LIFETIME_EXERCISES_KEY, count);
}

export function loadLifetimeVocabCount(fallbackCount = 0) {
  const existing = readIntegerCounter(LIFETIME_VOCAB_KEY);
  if (existing !== null) return existing;

  const initial = Math.max(0, Math.floor(Number(fallbackCount) || 0));
  saveIntegerCounter(LIFETIME_VOCAB_KEY, initial);
  return initial;
}

export function saveLifetimeVocabCount(count) {
  saveIntegerCounter(LIFETIME_VOCAB_KEY, count);
}

export function loadLifetimePvCount(fallbackCount = 0) {
  const existing = readIntegerCounter(LIFETIME_PV_KEY);
  if (existing !== null) return existing;

  const initial = Math.max(0, Math.floor(Number(fallbackCount) || 0));
  saveIntegerCounter(LIFETIME_PV_KEY, initial);
  return initial;
}

export function saveLifetimePvCount(count) {
  saveIntegerCounter(LIFETIME_PV_KEY, count);
}
