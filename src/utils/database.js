import { DEFAULT_SUBJECT_ID } from '../config/subjects';
import {
  SOLO_PART_KEYS,
  findExerciseByCode,
  getCodeByLegacyId,
  isSubjectCatalogLoaded,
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
    savedItems: {},
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeSavedItems(rawMap) {
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return {};
  const clean = {};
  for (const [key, val] of Object.entries(rawMap)) {
    if (!val || typeof val !== 'object' || !val.item) continue;
    const code = String(val.code || key || '').trim();
    if (!code) continue;
    clean[code] = {
      code,
      subjectId: val.subjectId || DEFAULT_SUBJECT_ID,
      partKey: val.partKey || 'part1',
      examTitle: val.examTitle || val.item?.source || '',
      savedAt: val.savedAt || new Date().toISOString(),
      item: val.item,
    };
  }
  return clean;
}

function findSavedSnapshot(savedItems, rawCode) {
  if (!savedItems || typeof savedItems !== 'object') return null;
  if (savedItems[rawCode]) return savedItems[rawCode];
  const norm = normalizeExerciseCode(rawCode);
  if (!norm) return null;
  for (const entry of Object.values(savedItems)) {
    if (normalizeExerciseCode(entry?.code) === norm) {
      return entry;
    }
  }
  return null;
}

function sanitizeCodeList(list, subjectId = DEFAULT_SUBJECT_ID, savedItems = {}) {
  if (!Array.isArray(list)) return { valid: [], ignoredCount: 0 };
  const seen = new Set();
  const valid = [];
  let ignoredCount = 0;
  const catalogLoaded = isSubjectCatalogLoaded(subjectId);

  for (const raw of list) {
    const normalized = normalizeExerciseCode(raw);
    if (!normalized) {
      ignoredCount += 1;
      continue;
    }

    const snapshot = findSavedSnapshot(savedItems, raw);
    if (!catalogLoaded) {
      const cleanRaw = snapshot?.code || String(raw).trim();
      if (cleanRaw && !seen.has(normalized)) {
        seen.add(normalized);
        valid.push(cleanRaw);
      }
      continue;
    }

    const found = findExerciseByCode(normalized, subjectId);
    if (!found) {
      if (snapshot?.code && !seen.has(normalized)) {
        seen.add(normalized);
        valid.push(snapshot.code);
      } else {
        ignoredCount += 1;
      }
      continue;
    }
    if (!seen.has(normalized)) {
      seen.add(normalized);
      valid.push(found.code);
    }
  }

  return { valid, ignoredCount };
}

function migrateLegacyCompletedCodes(storage, subjectId = DEFAULT_SUBJECT_ID) {
  if (!storage || subjectId !== 'english' || !isSubjectCatalogLoaded(subjectId)) return [];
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

    const cleanSavedItems = sanitizeSavedItems(parsed.savedItems);
    const completedCodes = sanitizeCodeList(parsed.completedCodes, subjectId, cleanSavedItems).valid;
    const migratedCompleted =
      completedCodes.length === 0 ? migrateLegacyCompletedCodes(storage, subjectId) : [];
    const finalCompleted = completedCodes.length > 0 ? completedCodes : migratedCompleted;
    const nextDb = {
      version: 2,
      completedCodes: finalCompleted,
      savedCodes: sanitizeCodeList(parsed.savedCodes, subjectId, cleanSavedItems).valid,
      savedItems: cleanSavedItems,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
    if (migratedCompleted.length > 0) {
      saveDatabase(nextDb, subjectId);
    }
    return nextDb;
  } catch {
    return createEmptyDatabase();
  }
}

export function saveDatabase(db, subjectId = DEFAULT_SUBJECT_ID) {
  const storageKey = getDatabaseStorageKey(subjectId);
  const cleanSavedItems = sanitizeSavedItems(db?.savedItems);
  const normalized = {
    version: 2,
    completedCodes: sanitizeCodeList(db?.completedCodes, subjectId, cleanSavedItems).valid,
    savedCodes: sanitizeCodeList(db?.savedCodes, subjectId, cleanSavedItems).valid,
    savedItems: cleanSavedItems,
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
  const completed = Array.isArray(currentDb?.completedCodes) ? currentDb.completedCodes : [];
  if (completed.includes(found.code)) return currentDb;

  return saveDatabase(
    {
      ...currentDb,
      completedCodes: [...completed, found.code],
    },
    subjectId
  );
}

export function toggleSavedCode(
  rawCode,
  currentDb = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID,
  fallbackPayload = null
) {
  const found = findExerciseByCode(rawCode, subjectId);
  const resolvedCode = found?.code || fallbackPayload?.item?.code || String(rawCode || '').trim();
  const resolvedItem = found?.item || fallbackPayload?.item || null;
  const resolvedPartKey = found?.partKey || fallbackPayload?.partKey || 'part1';

  if (!resolvedCode || (!found && !resolvedItem)) return currentDb;

  const normTarget = normalizeExerciseCode(resolvedCode);
  const currentSaved = Array.isArray(currentDb?.savedCodes) ? currentDb.savedCodes : [];
  const exists = currentSaved.some((c) => normalizeExerciseCode(c) === normTarget);
  const nextSaved = exists
    ? currentSaved.filter((c) => normalizeExerciseCode(c) !== normTarget)
    : [resolvedCode, ...currentSaved];

  const nextSavedItems = { ...(currentDb?.savedItems || {}) };
  if (exists) {
    for (const key of Object.keys(nextSavedItems)) {
      if (normalizeExerciseCode(key) === normTarget) {
        delete nextSavedItems[key];
      }
    }
  } else if (resolvedItem) {
    nextSavedItems[resolvedCode] = {
      code: resolvedCode,
      subjectId,
      partKey: resolvedPartKey,
      examTitle: resolvedItem.source || '',
      savedAt: new Date().toISOString(),
      item: resolvedItem,
    };
  }

  return saveDatabase(
    {
      ...currentDb,
      savedCodes: nextSaved,
      savedItems: nextSavedItems,
    },
    subjectId
  );
}

export function removeSavedCode(
  rawCode,
  currentDb = loadDatabase(DEFAULT_SUBJECT_ID),
  subjectId = DEFAULT_SUBJECT_ID
) {
  const normTarget = normalizeExerciseCode(rawCode);
  if (!normTarget) return currentDb;
  const currentSaved = Array.isArray(currentDb?.savedCodes) ? currentDb.savedCodes : [];
  if (!currentSaved.some((c) => normalizeExerciseCode(c) === normTarget)) return currentDb;

  const nextSavedItems = { ...(currentDb?.savedItems || {}) };
  for (const key of Object.keys(nextSavedItems)) {
    if (normalizeExerciseCode(key) === normTarget) {
      delete nextSavedItems[key];
    }
  }

  return saveDatabase(
    {
      ...currentDb,
      savedCodes: currentSaved.filter((c) => normalizeExerciseCode(c) !== normTarget),
      savedItems: nextSavedItems,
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

  const completed = Array.isArray(currentDb?.completedCodes) ? currentDb.completedCodes : [];
  const nextCompleted = completed.filter((code) => {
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

export function pickRandomExercise(items = [], currentCode = null) {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const validItems = items.filter((item) => item && item.code);
  if (validItems.length === 0) {
    return null;
  }

  const normalizedCurrent = normalizeExerciseCode(currentCode);
  const candidates =
    validItems.length > 1 && normalizedCurrent
      ? validItems.filter((item) => normalizeExerciseCode(item.code) !== normalizedCurrent)
      : validItems;

  const pool = candidates.length > 0 ? candidates : validItems;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickNextUncompletedExercise(
  _partKey,
  items = [],
  currentCode = null
) {
  return {
    item: pickRandomExercise(items, currentCode),
    allCompleted: false,
    isLastRemaining: false,
  };
}
