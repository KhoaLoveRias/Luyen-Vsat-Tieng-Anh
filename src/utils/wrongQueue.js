import { DEFAULT_SUBJECT_ID } from '../config/subjects';
import {
  findExerciseByCode,
  isSubjectCatalogLoaded,
  normalizeExerciseCode,
} from './exerciseLookup';

export function getWrongIdsStorageKey(subjectId = DEFAULT_SUBJECT_ID) {
  return `vsat_${subjectId}_wrong_ids`;
}

function sanitizeWrongIds(list, subjectId = DEFAULT_SUBJECT_ID) {
  if (!Array.isArray(list)) return [];
  const catalogLoaded = isSubjectCatalogLoaded(subjectId);
  const seen = new Set();
  const valid = [];
  for (const raw of list) {
    const normalized = normalizeExerciseCode(raw);
    if (!normalized) continue;
    if (!catalogLoaded) {
      if (!seen.has(normalized)) {
        seen.add(normalized);
        valid.push(normalized);
      }
      continue;
    }
    const found = findExerciseByCode(normalized, subjectId);
    if (found && !seen.has(found.code)) {
      seen.add(found.code);
      valid.push(found.code);
    }
  }
  return valid;
}

export function loadWrongIds(subjectId = DEFAULT_SUBJECT_ID) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getWrongIdsStorageKey(subjectId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return sanitizeWrongIds(parsed, subjectId);
  } catch {
    return [];
  }
}

export function saveWrongIds(ids = [], subjectId = DEFAULT_SUBJECT_ID) {
  const clean = sanitizeWrongIds(ids, subjectId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getWrongIdsStorageKey(subjectId), JSON.stringify(clean));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
  return clean;
}

export function addWrongId(code, currentList = [], subjectId = DEFAULT_SUBJECT_ID) {
  return addWrongIds([code], currentList, subjectId);
}

export function addWrongIds(codes = [], currentList = [], subjectId = DEFAULT_SUBJECT_ID) {
  const base = Array.isArray(currentList) ? currentList : [];
  const incoming = Array.isArray(codes) ? codes : [codes];
  const merged = sanitizeWrongIds([...base, ...incoming], subjectId);
  if (merged.length === base.length && merged.every((c, idx) => c === base[idx])) {
    return base;
  }
  return saveWrongIds(merged, subjectId);
}

export function removeWrongId(code, currentList = [], subjectId = DEFAULT_SUBJECT_ID) {
  const normalized = normalizeExerciseCode(code);
  const found = normalized ? findExerciseByCode(normalized, subjectId) : null;
  const target = found?.code || normalized;
  const base = Array.isArray(currentList) ? currentList : [];
  if (!target || !base.includes(target)) return base;
  const next = base.filter((c) => c !== target);
  return saveWrongIds(next, subjectId);
}
