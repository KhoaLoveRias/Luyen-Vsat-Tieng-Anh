import { DEFAULT_SUBJECT_ID } from '../config/subjects';

const LEGACY_STATS_KEYS = {
  dailyStudy: 'vsat_daily_study',
  totalStudy: 'vsat_total_study_seconds',
  completedExercises: 'vsat_completed_exercises',
  mockHistory: 'vsat_mock_history',
  lifetimeExercises: 'vsat_lifetime_exercises_count',
  lifetimeVocab: 'vsat_lifetime_vocab_count',
  lifetimePv: 'vsat_lifetime_pv_count',
};

export function getStatsKeys(subjectId = DEFAULT_SUBJECT_ID) {
  return {
    dailyStudy: `vsat_${subjectId}_daily_study`,
    totalStudy: `vsat_${subjectId}_total_study_seconds`,
    completedExercises: `vsat_${subjectId}_completed_exercises`,
    mockHistory: `vsat_${subjectId}_mock_history`,
    lifetimeExercises: `vsat_${subjectId}_lifetime_done`,
    lifetimeVocab: `vsat_${subjectId}_lifetime_vocab_count`,
    lifetimePv: `vsat_${subjectId}_lifetime_pv_count`,
    accuracy: `vsat_${subjectId}_accuracy`,
    partAccuracy: `vsat_${subjectId}_part_accuracy`,
  };
}

const migratedSubjects = new Set();

function ensureLegacyEnglishStatsMigrated(subjectId = DEFAULT_SUBJECT_ID) {
  if (migratedSubjects.has(subjectId) || typeof window === 'undefined') return;
  migratedSubjects.add(subjectId);
  try {
    const targetKeys = getStatsKeys(subjectId);
    // Migrate previous vsat_<subject>_lifetime_exercises_count -> vsat_<subject>_lifetime_done
    const prevCounterKey = `vsat_${subjectId}_lifetime_exercises_count`;
    if (window.localStorage.getItem(targetKeys.lifetimeExercises) === null) {
      const prevVal = window.localStorage.getItem(prevCounterKey);
      if (prevVal !== null) {
        window.localStorage.setItem(targetKeys.lifetimeExercises, prevVal);
      }
    }

    if (subjectId !== 'english') return;
    for (const field of Object.keys(LEGACY_STATS_KEYS)) {
      const oldKey = LEGACY_STATS_KEYS[field];
      const newKey = targetKeys[field];
      if (newKey && window.localStorage.getItem(newKey) === null) {
        const legacyVal = window.localStorage.getItem(oldKey);
        if (legacyVal !== null) {
          window.localStorage.setItem(newKey, legacyVal);
        }
      }
    }
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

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

export function saveDailyStudy(dailyObj, subjectId = DEFAULT_SUBJECT_ID) {
  if (typeof window === 'undefined') return;
  try {
    const { dailyStudy } = getStatsKeys(subjectId);
    const normalized = {
      date: typeof dailyObj?.date === 'string' ? dailyObj.date : getLocalDateKey(),
      seconds: Math.max(0, Math.floor(Number(dailyObj?.seconds) || 0)),
    };
    window.localStorage.setItem(dailyStudy, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadDailyStudy(subjectId = DEFAULT_SUBJECT_ID) {
  ensureLegacyEnglishStatsMigrated(subjectId);
  const today = getLocalDateKey();
  const fallback = { date: today, seconds: 0 };
  if (typeof window === 'undefined') return fallback;

  try {
    const { dailyStudy } = getStatsKeys(subjectId);
    const raw = window.localStorage.getItem(dailyStudy);
    if (!raw) {
      saveDailyStudy(fallback, subjectId);
      return fallback;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.date !== today) {
      saveDailyStudy(fallback, subjectId);
      return fallback;
    }
    return {
      date: today,
      seconds: Math.max(0, Math.floor(Number(parsed.seconds) || 0)),
    };
  } catch {
    saveDailyStudy(fallback, subjectId);
    return fallback;
  }
}

export function loadTotalStudySeconds(subjectId = DEFAULT_SUBJECT_ID) {
  ensureLegacyEnglishStatsMigrated(subjectId);
  if (typeof window === 'undefined') return 0;
  try {
    const { totalStudy } = getStatsKeys(subjectId);
    const raw = window.localStorage.getItem(totalStudy);
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveTotalStudySeconds(seconds, subjectId = DEFAULT_SUBJECT_ID) {
  if (typeof window === 'undefined') return;
  try {
    const { totalStudy } = getStatsKeys(subjectId);
    const safe = Math.max(0, Math.floor(Number(seconds) || 0));
    window.localStorage.setItem(totalStudy, String(safe));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

function saveCompletedExercises(list, subjectId = DEFAULT_SUBJECT_ID) {
  if (typeof window === 'undefined') return;
  try {
    const { completedExercises } = getStatsKeys(subjectId);
    window.localStorage.setItem(completedExercises, JSON.stringify(list));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadCompletedExercises(seedCodes = [], subjectId = DEFAULT_SUBJECT_ID) {
  ensureLegacyEnglishStatsMigrated(subjectId);
  const seed = Array.isArray(seedCodes) ? seedCodes.filter((c) => typeof c === 'string' && c) : [];
  if (typeof window === 'undefined') return [...new Set(seed)];

  try {
    const { completedExercises } = getStatsKeys(subjectId);
    const raw = window.localStorage.getItem(completedExercises);
    const parsed = raw ? JSON.parse(raw) : [];
    const stored = Array.isArray(parsed)
      ? parsed.filter((c) => typeof c === 'string' && c.trim().length > 0)
      : [];

    const merged = [...new Set([...stored, ...seed])];
    if (!raw || merged.length !== stored.length) {
      saveCompletedExercises(merged, subjectId);
    }
    return merged;
  } catch {
    const fallback = [...new Set(seed)];
    saveCompletedExercises(fallback, subjectId);
    return fallback;
  }
}

export function recordCompletedExercise(
  code,
  currentList = [],
  subjectId = DEFAULT_SUBJECT_ID
) {
  if (typeof code !== 'string' || !code.trim()) return currentList;
  const clean = code.trim();
  const base = Array.isArray(currentList) ? currentList : [];
  if (base.includes(clean)) return base;

  const next = [...base, clean];
  saveCompletedExercises(next, subjectId);
  return next;
}

export function mergeCompletedExercises(
  codes,
  currentList = [],
  subjectId = DEFAULT_SUBJECT_ID
) {
  const incoming = Array.isArray(codes) ? codes.filter((c) => typeof c === 'string' && c.trim()) : [];
  const base = Array.isArray(currentList) ? currentList : [];
  const merged = [...new Set([...base, ...incoming])];
  if (merged.length !== base.length) {
    saveCompletedExercises(merged, subjectId);
  }
  return merged;
}

export const PROCTORED_HISTORY_KEY = 'vsat_proctored_mock_history';
const MAX_SELF_STUDY_DETAIL_ENTRIES = 30;
const MAX_PROCTORED_HISTORY_ENTRIES = 40;

function sanitizeJsonClone(val) {
  if (val === undefined || val === null) return null;
  try {
    return JSON.parse(JSON.stringify(val));
  } catch {
    return null;
  }
}

function normalizeSelfStudyEntry(entry, subjectId) {
  const submittedAt =
    typeof entry.submittedAt === 'string'
      ? entry.submittedAt
      : typeof entry.completedAt === 'string'
        ? entry.completedAt
        : new Date().toISOString();
  const normalized = {
    id:
      typeof entry.id === 'string' && entry.id.trim()
        ? entry.id.trim()
        : `self-${subjectId}-${submittedAt}-${Number(entry.score)}`,
    subjectId: typeof entry.subjectId === 'string' && entry.subjectId ? entry.subjectId : subjectId,
    score: Number(entry.score),
    maxScore: isValidNumericScore(entry.maxScore) ? Number(entry.maxScore) : 150,
    submittedAt,
    completedAt: typeof entry.completedAt === 'string' ? entry.completedAt : submittedAt,
    autoSubmitted: Boolean(entry.autoSubmitted),
  };

  if (typeof entry.examId === 'string' && entry.examId.trim()) {
    normalized.examId = entry.examId.trim();
  }
  if (typeof entry.examCode === 'string' && entry.examCode.trim()) {
    normalized.examCode = entry.examCode.trim();
  }
  if (typeof entry.examTitle === 'string' && entry.examTitle.trim()) {
    normalized.examTitle = entry.examTitle.trim();
  }
  if (isValidNumericScore(entry.timeSpent)) {
    normalized.timeSpent = Math.max(0, Math.round(Number(entry.timeSpent)));
  }
  if (isValidNumericScore(entry.durationSeconds)) {
    normalized.durationSeconds = Math.max(60, Math.round(Number(entry.durationSeconds)));
  }
  if (entry.userAnswers && typeof entry.userAnswers === 'object') {
    normalized.userAnswers = sanitizeJsonClone(entry.userAnswers);
  }
  if (entry.essayGradeResult && typeof entry.essayGradeResult === 'object') {
    normalized.essayGradeResult = sanitizeJsonClone(entry.essayGradeResult);
  }
  return normalized;
}

function compactSelfStudyHistory(history = []) {
  const list = Array.isArray(history) ? history : [];
  if (list.length <= MAX_SELF_STUDY_DETAIL_ENTRIES) return list;
  const cutoff = list.length - MAX_SELF_STUDY_DETAIL_ENTRIES;
  return list.map((entry, idx) => {
    if (idx < cutoff && entry && (entry.userAnswers || entry.essayGradeResult)) {
      const { userAnswers: _ua, essayGradeResult: _eg, ...lite } = entry;
      return lite;
    }
    return entry;
  });
}

function saveMockHistory(history, subjectId = DEFAULT_SUBJECT_ID) {
  if (typeof window === 'undefined') return;
  try {
    const { mockHistory } = getStatsKeys(subjectId);
    const compacted = compactSelfStudyHistory(history);
    window.localStorage.setItem(mockHistory, JSON.stringify(compacted));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

function isValidNumericScore(val) {
  return (
    val !== null &&
    val !== undefined &&
    val !== '' &&
    typeof val !== 'boolean' &&
    !Array.isArray(val) &&
    Number.isFinite(Number(val))
  );
}

function roundTwoDecimals(val) {
  return Math.round((Number(val) || 0) * 100) / 100;
}

export function loadMockHistory(subjectId = DEFAULT_SUBJECT_ID) {
  ensureLegacyEnglishStatsMigrated(subjectId);
  if (typeof window === 'undefined') return [];
  try {
    const { mockHistory } = getStatsKeys(subjectId);
    const raw = window.localStorage.getItem(mockHistory);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && isValidNumericScore(entry.score))
      .map((entry) => normalizeSelfStudyEntry(entry, subjectId));
  } catch {
    return [];
  }
}

export function recordMockAttempt(
  score,
  currentHistory = [],
  {
    maxScore = 150,
    autoSubmitted = false,
    subjectId = DEFAULT_SUBJECT_ID,
    examId = '',
    examCode = '',
    examTitle = '',
    timeSpent = null,
    durationSeconds = null,
    userAnswers = null,
    essayGradeResult = null,
  } = {}
) {
  const numericScore = Number(score);
  if (!Number.isFinite(numericScore)) return currentHistory;

  const nowIso = new Date().toISOString();
  const entry = normalizeSelfStudyEntry(
    {
      id: `self-${subjectId}-${Date.now()}-${Math.floor(Math.random() * 1e5).toString(36)}`,
      subjectId,
      score: numericScore,
      maxScore,
      submittedAt: nowIso,
      completedAt: nowIso,
      autoSubmitted: Boolean(autoSubmitted),
      examId,
      examCode,
      examTitle,
      timeSpent,
      durationSeconds,
      userAnswers,
      essayGradeResult,
    },
    subjectId
  );

  const base = Array.isArray(currentHistory) ? currentHistory : [];
  const next = compactSelfStudyHistory([...base, entry]);
  saveMockHistory(next, subjectId);
  return next;
}

export function updateLatestMockAttemptScore(
  score,
  currentHistory = [],
  subjectId = DEFAULT_SUBJECT_ID,
  extraPatch = {}
) {
  const numericScore = Number(score);
  const base = Array.isArray(currentHistory) ? currentHistory : [];
  if (!Number.isFinite(numericScore) || base.length === 0) return base;

  const patch = extraPatch && typeof extraPatch === 'object' ? extraPatch : {};
  const next = base.map((entry, idx) =>
    idx === base.length - 1
      ? normalizeSelfStudyEntry({ ...entry, ...patch, score: numericScore }, subjectId)
      : entry
  );
  saveMockHistory(next, subjectId);
  return next;
}

export function updateSelfStudyAttemptById(
  attemptId,
  patch = {},
  subjectId = DEFAULT_SUBJECT_ID
) {
  if (!attemptId) return loadMockHistory(subjectId);
  const current = loadMockHistory(subjectId);
  const next = current.map((entry) =>
    entry.id === attemptId
      ? normalizeSelfStudyEntry({ ...entry, ...patch }, subjectId)
      : entry
  );
  saveMockHistory(next, subjectId);
  return next;
}

export function loadAllSelfStudyHistory(subjectIds = []) {
  const list = [];
  for (const sid of subjectIds) {
    const entries = loadMockHistory(sid);
    entries.forEach((entry, idx) => {
      list.push({
        ...entry,
        subjectId: entry.subjectId || sid,
        attemptNum: idx + 1,
      });
    });
  }
  return list.sort((a, b) =>
    String(b.completedAt || b.submittedAt || '').localeCompare(
      String(a.completedAt || a.submittedAt || '')
    )
  );
}

function normalizeProctoredSubjectEntry(subj) {
  if (!subj || typeof subj !== 'object' || !subj.subjectId) return null;
  return {
    subjectId: String(subj.subjectId),
    assembledCode: typeof subj.assembledCode === 'string' ? subj.assembledCode : '',
    assemblyRecipe:
      subj.assemblyRecipe && typeof subj.assemblyRecipe === 'object'
        ? sanitizeJsonClone(subj.assemblyRecipe)
        : null,
    score: isValidNumericScore(subj.score) ? Number(subj.score) : 0,
    maxScore: isValidNumericScore(subj.maxScore) ? Number(subj.maxScore) : 150,
    timeSpent: isValidNumericScore(subj.timeSpent)
      ? Math.max(0, Math.round(Number(subj.timeSpent)))
      : 0,
    durationSeconds: isValidNumericScore(subj.durationSeconds)
      ? Math.max(60, Math.round(Number(subj.durationSeconds)))
      : 3600,
    autoSubmitted: Boolean(subj.autoSubmitted),
    submittedAt:
      typeof subj.submittedAt === 'string' ? subj.submittedAt : new Date().toISOString(),
    userAnswers:
      subj.userAnswers && typeof subj.userAnswers === 'object'
        ? sanitizeJsonClone(subj.userAnswers)
        : null,
    essayGradeResult:
      subj.essayGradeResult && typeof subj.essayGradeResult === 'object'
        ? sanitizeJsonClone(subj.essayGradeResult)
        : null,
  };
}

export function normalizeProctoredSessionEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const subjects = Array.isArray(raw.subjects)
    ? raw.subjects.map(normalizeProctoredSubjectEntry).filter(Boolean)
    : [];
  const subjectIds =
    Array.isArray(raw.subjectIds) && raw.subjectIds.length > 0
      ? raw.subjectIds.filter((id) => typeof id === 'string' && id.trim())
      : subjects.map((s) => s.subjectId);
  if (subjectIds.length === 0) return null;

  const status = raw.status === 'disqualified' ? 'disqualified' : 'completed';
  const completedAt =
    typeof raw.completedAt === 'string'
      ? raw.completedAt
      : typeof raw.submittedAt === 'string'
        ? raw.submittedAt
        : new Date().toISOString();
  const maxScore = isValidNumericScore(raw.maxScore)
    ? Number(raw.maxScore)
    : subjectIds.length * 150;
  const computedTotal =
    status === 'disqualified'
      ? 0
      : subjects.length > 0
        ? Math.round(subjects.reduce((s, item) => s + (Number(item.score) || 0), 0) * 10) / 10
        : isValidNumericScore(raw.totalScore)
          ? Number(raw.totalScore)
          : 0;
  const computedTime = isValidNumericScore(raw.totalTimeSpent)
    ? Math.max(0, Math.round(Number(raw.totalTimeSpent)))
    : subjects.reduce((s, item) => s + (Number(item.timeSpent) || 0), 0);

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `proctored-${completedAt}-${subjectIds.join('-')}`,
    status,
    completedAt,
    subjectIds,
    totalScore: computedTotal,
    maxScore,
    totalTimeSpent: computedTime,
    violations: Array.isArray(raw.violations) ? sanitizeJsonClone(raw.violations.slice(0, 5)) : [],
    subjects,
  };
}

export function saveProctoredHistory(list = []) {
  if (typeof window === 'undefined') return;
  try {
    const normalized = (Array.isArray(list) ? list : [])
      .map(normalizeProctoredSessionEntry)
      .filter(Boolean)
      .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)))
      .slice(0, MAX_PROCTORED_HISTORY_ENTRIES);
    window.localStorage.setItem(PROCTORED_HISTORY_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function loadProctoredHistory() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PROCTORED_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeProctoredSessionEntry)
      .filter(Boolean)
      .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)));
  } catch {
    return [];
  }
}

export function recordProctoredSession(sessionData, currentList = null) {
  const entry = normalizeProctoredSessionEntry({
    ...sessionData,
    id:
      sessionData?.id ||
      `proctored-${Date.now()}-${Math.floor(Math.random() * 1e5).toString(36)}`,
    completedAt: sessionData?.completedAt || new Date().toISOString(),
  });
  const base = Array.isArray(currentList) ? currentList : loadProctoredHistory();
  if (!entry) return base;
  const filtered = base.filter((item) => item.id !== entry.id);
  const next = [entry, ...filtered].slice(0, MAX_PROCTORED_HISTORY_ENTRIES);
  saveProctoredHistory(next);
  return next;
}

export function updateProctoredSessionSubject(
  sessionId,
  subjectIndex,
  subjectPatch = {},
  currentList = null
) {
  const base = Array.isArray(currentList) ? currentList : loadProctoredHistory();
  if (!sessionId) return base;
  const next = base.map((session) => {
    if (session.id !== sessionId) return session;
    const nextSubjects = (session.subjects || []).map((subj, idx) =>
      idx === subjectIndex ? { ...subj, ...subjectPatch } : subj
    );
    const totalScore =
      Math.round(nextSubjects.reduce((s, it) => s + (Number(it.score) || 0), 0) * 10) / 10;
    return normalizeProctoredSessionEntry({
      ...session,
      subjects: nextSubjects,
      totalScore,
    });
  });
  saveProctoredHistory(next);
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
    if (raw === null || raw.trim() === '') return null;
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

export function loadLifetimeExercisesCount(seedCodes = [], subjectId = DEFAULT_SUBJECT_ID) {
  ensureLegacyEnglishStatsMigrated(subjectId);
  const { lifetimeExercises } = getStatsKeys(subjectId);
  const existing = readIntegerCounter(lifetimeExercises);
  if (existing !== null) return existing;

  const uniqueSeed = Array.isArray(seedCodes)
    ? new Set(seedCodes.filter((c) => typeof c === 'string' && c.trim().length > 0)).size
    : 0;
  const completedLen = loadCompletedExercises(seedCodes, subjectId).length;
  const initial = Math.max(completedLen, uniqueSeed);
  saveIntegerCounter(lifetimeExercises, initial);
  return initial;
}

export function saveLifetimeExercisesCount(count, subjectId = DEFAULT_SUBJECT_ID) {
  const { lifetimeExercises } = getStatsKeys(subjectId);
  saveIntegerCounter(lifetimeExercises, count);
}

export function loadLifetimeVocabCount(fallbackCount = 0, subjectId = DEFAULT_SUBJECT_ID) {
  ensureLegacyEnglishStatsMigrated(subjectId);
  const { lifetimeVocab } = getStatsKeys(subjectId);
  const existing = readIntegerCounter(lifetimeVocab);
  if (existing !== null) return existing;

  const initial = Math.max(0, Math.floor(Number(fallbackCount) || 0));
  saveIntegerCounter(lifetimeVocab, initial);
  return initial;
}

export function saveLifetimeVocabCount(count, subjectId = DEFAULT_SUBJECT_ID) {
  const { lifetimeVocab } = getStatsKeys(subjectId);
  saveIntegerCounter(lifetimeVocab, count);
}

export function loadLifetimePvCount(fallbackCount = 0, subjectId = DEFAULT_SUBJECT_ID) {
  ensureLegacyEnglishStatsMigrated(subjectId);
  const { lifetimePv } = getStatsKeys(subjectId);
  const existing = readIntegerCounter(lifetimePv);
  if (existing !== null) return existing;

  const initial = Math.max(0, Math.floor(Number(fallbackCount) || 0));
  saveIntegerCounter(lifetimePv, initial);
  return initial;
}

export function saveLifetimePvCount(count, subjectId = DEFAULT_SUBJECT_ID) {
  const { lifetimePv } = getStatsKeys(subjectId);
  saveIntegerCounter(lifetimePv, count);
}

export function loadSubjectAccuracy(subjectId = DEFAULT_SUBJECT_ID) {
  ensureLegacyEnglishStatsMigrated(subjectId);
  const fallback = { correct: 0, total: 0 };
  if (typeof window === 'undefined') return fallback;
  try {
    const { accuracy } = getStatsKeys(subjectId);
    const raw = window.localStorage.getItem(accuracy);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const correct = Math.max(0, Math.floor(Number(parsed?.correct) || 0));
    const total = Math.max(0, Math.floor(Number(parsed?.total) || 0));
    return { correct: Math.min(correct, total), total };
  } catch {
    return fallback;
  }
}

export function recordSubjectAccuracy(
  correctDelta,
  totalDelta,
  current = { correct: 0, total: 0 },
  subjectId = DEFAULT_SUBJECT_ID
) {
  const addTotal = Math.max(0, roundTwoDecimals(totalDelta));
  const addCorrect = Math.max(0, Math.min(addTotal, roundTwoDecimals(correctDelta)));
  if (addTotal <= 0) return current;

  const next = {
    correct: roundTwoDecimals(Math.max(0, Number(current?.correct) || 0) + addCorrect),
    total: roundTwoDecimals(Math.max(0, Number(current?.total) || 0) + addTotal),
  };

  if (typeof window !== 'undefined') {
    try {
      const { accuracy } = getStatsKeys(subjectId);
      window.localStorage.setItem(accuracy, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private mode failures gracefully
    }
  }
  return next;
}

export function getAccuracyPercent(accuracy) {
  const total = Number(accuracy?.total) || 0;
  if (total <= 0) return null;
  const correct = Number(accuracy?.correct) || 0;
  return Math.min(100, Math.max(0, Math.round((correct / total) * 100)));
}

const PART_KEYS = ['part1', 'part2', 'part3', 'part4'];

export function createEmptyPartAccuracy() {
  return {
    part1: { correct: 0, total: 0 },
    part2: { correct: 0, total: 0 },
    part3: { correct: 0, total: 0 },
    part4: { correct: 0, total: 0 },
  };
}

function normalizePartAccuracy(raw) {
  const base = createEmptyPartAccuracy();
  if (!raw || typeof raw !== 'object') return base;
  for (const key of PART_KEYS) {
    const entry = raw[key];
    const total = Math.max(0, roundTwoDecimals(entry?.total));
    const correct = Math.max(0, Math.min(total, roundTwoDecimals(entry?.correct)));
    base[key] = { correct, total };
  }
  return base;
}

export function loadPartAccuracy(subjectId = DEFAULT_SUBJECT_ID) {
  if (typeof window === 'undefined') return createEmptyPartAccuracy();
  try {
    const { partAccuracy } = getStatsKeys(subjectId);
    const raw = window.localStorage.getItem(partAccuracy);
    if (!raw) return createEmptyPartAccuracy();
    return normalizePartAccuracy(JSON.parse(raw));
  } catch {
    return createEmptyPartAccuracy();
  }
}

export function savePartAccuracy(data, subjectId = DEFAULT_SUBJECT_ID) {
  const normalized = normalizePartAccuracy(data);
  if (typeof window !== 'undefined') {
    try {
      const { partAccuracy } = getStatsKeys(subjectId);
      window.localStorage.setItem(partAccuracy, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
  return normalized;
}

export function recordPartAccuracy(
  partKey,
  correctDelta,
  totalDelta,
  current = createEmptyPartAccuracy(),
  subjectId = DEFAULT_SUBJECT_ID
) {
  if (!PART_KEYS.includes(partKey)) return current;
  return recordMultiPartAccuracy({ [partKey]: { correct: correctDelta, total: totalDelta } }, current, subjectId);
}

export function recordMultiPartAccuracy(
  deltas = {},
  current = createEmptyPartAccuracy(),
  subjectId = DEFAULT_SUBJECT_ID
) {
  const next = normalizePartAccuracy(current);
  let changed = false;

  for (const key of PART_KEYS) {
    const d = deltas[key];
    if (!d) continue;
    const addTotal = Math.max(0, roundTwoDecimals(d.total));
    const addCorrect = Math.max(0, Math.min(addTotal, roundTwoDecimals(d.correct)));
    if (addTotal > 0) {
      next[key] = {
        correct: roundTwoDecimals(next[key].correct + addCorrect),
        total: roundTwoDecimals(next[key].total + addTotal),
      };
      changed = true;
    }
  }

  if (!changed) return current;
  return savePartAccuracy(next, subjectId);
}
