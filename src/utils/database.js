import { DEFAULT_SUBJECT_ID } from '../config/subjects';
import {
  SOLO_PART_KEYS,
  findExerciseByCode,
  getCodeByLegacyId,
  normalizeExerciseCode,
} from './exerciseLookup';

const LEGACY_COMPLETED_KEY = 'vsat_english_completed_v1';
const memoryStorageFallbacks = new Map();

export { findExerciseByCode, normalizeExerciseCode };

export function getDatabaseStorageKey(subjectId = DEFAULT_SUBJECT_ID) {
  return `vsat_${subjectId}_db_v2`;
}

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Fallback when localStorage is blocked or unavailable
  }
  return null;
}

function createEmptyDatabase() {
  return {
    version: 2,
    completedCodes: [],
    savedCodes: [],
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeCodeList(list, subjectId = DEFAULT_SUBJECT_ID) {
  if (!Array.isArray(list)) return { valid: [], ignoredCount: 0 };
  const seen = new Set();
  const valid = [];
  let ignoredCount = 0;

  for (const raw of list) {
    const normalized = normalizeExerciseCode(raw);
    const found = normalized ? findExerciseByCode(normalized, subjectId) : null;
    if (!found) {
      ignoredCount += 1;
      continue;
    }
    if (!seen.has(found.code)) {
      seen.add(found.code);
      valid.push(found.code);
    }
  }

  return { valid, ignoredCount };
}

function migrateLegacyCompletedCodes(storage, subjectId = DEFAULT_SUBJECT_ID) {
  if (!storage || subjectId !== 'english') return [];
  try {
    const raw = storage.getItem(LEGACY_COMPLETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return [];

    const migrated = [];
    const seen = new Set();
    for (const partKey of SOLO_PART_KEYS) {
      const ids = Array.isArray(parsed[partKey]) ? parsed[partKey] : [];
      for (const id of ids) {
        const code = getCodeByLegacyId(id, subjectId);
        if (code && !seen.has(code)) {
          seen.add(code);
          migrated.push(code);
        }
      }
    }
    return migrated;
  } catch {
    return [];
  }
}

export function loadDatabase(subjectId = DEFAULT_SUBJECT_ID) {
  const storageKey = getDatabaseStorageKey(subjectId);
  const storage = getStorage();
  try {
    const raw = storage ? storage.getItem(storageKey) : memoryStorageFallbacks.get(subjectId);
    if (!raw) {
      const migratedCompleted = migrateLegacyCompletedCodes(storage, subjectId);
      const initial = {
        ...createEmptyDatabase(),
        completedCodes: migratedCompleted,
      };
      if (migratedCompleted.length > 0) {
        saveDatabase(initial, subjectId);
      }
      return initial;
    }

    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyDatabase();
    }

    return {
      version: 2,
      completedCodes: sanitizeCodeList(parsed.completedCodes, subjectId).valid,
      savedCodes: sanitizeCodeList(parsed.savedCodes, subjectId).valid,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createEmptyDatabase();
  }
}

export function saveDatabase(db, subjectId = DEFAULT_SUBJECT_ID) {
  const storageKey = getDatabaseStorageKey(subjectId);
  const normalized = {
    version: 2,
    completedCodes: sanitizeCodeList(db?.completedCodes, subjectId).valid,
    savedCodes: sanitizeCodeList(db?.savedCodes, subjectId).valid,
    updatedAt: new Date().toISOString(),
  };

  const serialized = JSON.stringify(normalized);
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(storageKey, serialized);
    } catch {
      memoryStorageFallbacks.set(subjectId, serialized);
    }
  } else {
    memoryStorageFallbacks.set(subjectId, serialized);
  }

  return normalized;
}

export function markCodeCompleted(
  rawCode,
  currentDb = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  const found = findExerciseByCode(rawCode, subjectId);
  if (!found) return currentDb;
  if (currentDb.completedCodes.includes(found.code)) return currentDb;

  return saveDatabase(
    {
      ...currentDb,
      completedCodes: [...currentDb.completedCodes, found.code],
    },
    subjectId
  );
}

export function toggleSavedCode(
  rawCode,
  currentDb = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  const found = findExerciseByCode(rawCode, subjectId);
  if (!found) return currentDb;

  const exists = currentDb.savedCodes.includes(found.code);
  const nextSaved = exists
    ? currentDb.savedCodes.filter((code) => code !== found.code)
    : [found.code, ...currentDb.savedCodes];

  return saveDatabase(
    {
      ...currentDb,
      savedCodes: nextSaved,
    },
    subjectId
  );
}

export function removeSavedCode(
  rawCode,
  currentDb = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  const found = findExerciseByCode(rawCode, subjectId);
  if (!found) return currentDb;
  if (!currentDb.savedCodes.includes(found.code)) return currentDb;

  return saveDatabase(
    {
      ...currentDb,
      savedCodes: currentDb.savedCodes.filter((code) => code !== found.code),
    },
    subjectId
  );
}

export function resetPartCompletedCodes(
  partKey,
  currentDb = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  if (!SOLO_PART_KEYS.includes(partKey)) return currentDb;

  const nextCompleted = currentDb.completedCodes.filter((code) => {
    const entry = findExerciseByCode(code, subjectId);
    return entry && entry.partKey !== partKey;
  });

  // Intentionally preserves savedCodes when resetting part progress
  return saveDatabase(
    {
      ...currentDb,
      completedCodes: nextCompleted,
    },
    subjectId
  );
}

export function getCompletedCodesForPart(
  partKey,
  db = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  if (!SOLO_PART_KEYS.includes(partKey)) return [];
  const completed = Array.isArray(db?.completedCodes) ? db.completedCodes : [];
  return completed.filter((code) => findExerciseByCode(code, subjectId)?.partKey === partKey);
}

export function isPartFullyCompleted(
  partKey,
  items = [],
  db = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  if (!Array.isArray(items) || items.length === 0) return false;
  const completedSet = new Set(getCompletedCodesForPart(partKey, db, subjectId));
  return items.every((item) => item?.code && completedSet.has(item.code));
}

export function pickNextUncompletedExercise(
  partKey,
  items = [],
  currentCode = null,
  db = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  if (!Array.isArray(items) || items.length === 0) {
    return { item: null, allCompleted: false, isLastRemaining: false };
  }

  const completedSet = new Set(getCompletedCodesForPart(partKey, db, subjectId));
  const uncompleted = items.filter((item) => item?.code && !completedSet.has(item.code));

  if (uncompleted.length === 0) {
    return { item: null, allCompleted: true, isLastRemaining: false };
  }

  const normalizedCurrent = normalizeExerciseCode(currentCode);
  const candidates =
    uncompleted.length > 1 && normalizedCurrent
      ? uncompleted.filter((item) => item.code !== normalizedCurrent)
      : uncompleted;

  const pool = candidates.length > 0 ? candidates : uncompleted;
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  return {
    item: chosen,
    allCompleted: false,
    isLastRemaining: uncompleted.length === 1,
  };
}

export function exportDatabaseJSON(
  currentDb = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  const db = saveDatabase(currentDb, subjectId);
  const now = new Date();
  const dateStamp = now.toISOString().slice(0, 10);
  const payload = {
    app: 'vsat-practice',
    subject: subjectId,
    version: 2,
    exportedAt: now.toISOString(),
    completedCodes: db.completedCodes,
    savedCodes: db.savedCodes,
  };

  return {
    filename: `vsat-${subjectId}-backup-${dateStamp}.json`,
    jsonString: JSON.stringify(payload, null, 2),
    payload,
  };
}

export function importDatabaseJSON(
  rawInput,
  mode = 'replace',
  subjectId = DEFAULT_SUBJECT_ID
) {
  let parsed = rawInput;
  if (typeof rawInput === 'string') {
    try {
      parsed = JSON.parse(rawInput);
    } catch {
      throw new Error('File sao lưu không phải định dạng JSON hợp lệ.');
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Cấu trúc file sao lưu không hợp lệ.');
  }

  if (!Array.isArray(parsed.completedCodes) && !Array.isArray(parsed.savedCodes)) {
    throw new Error('File sao lưu thiếu trường completedCodes hoặc savedCodes.');
  }

  const completedCheck = sanitizeCodeList(parsed.completedCodes || [], subjectId);
  const savedCheck = sanitizeCodeList(parsed.savedCodes || [], subjectId);

  let nextCompleted = completedCheck.valid;
  let nextSaved = savedCheck.valid;

  if (mode === 'merge') {
    const existing = loadDatabase(subjectId);
    nextCompleted = Array.from(new Set([...existing.completedCodes, ...completedCheck.valid]));
    nextSaved = Array.from(new Set([...savedCheck.valid, ...existing.savedCodes]));
  }

  const savedDb = saveDatabase(
    {
      version: 2,
      completedCodes: nextCompleted,
      savedCodes: nextSaved,
    },
    subjectId
  );

  return {
    db: savedDb,
    importedCompletedCount: savedDb.completedCodes.length,
    importedSavedCount: savedDb.savedCodes.length,
    ignoredCount: completedCheck.ignoredCount + savedCheck.ignoredCount,
  };
}
