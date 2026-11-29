import { DEFAULT_SUBJECT_ID } from '../config/subjects';
import { importDatabaseJSON } from './database';

export function exportFullBackupJSON() {
  const storage = {};
  if (typeof window !== 'undefined' && window.localStorage) {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('vsat_')) {
        storage[key] = window.localStorage.getItem(key);
      }
    }
  }

  const now = new Date();
  const dateStamp = now.toISOString().slice(0, 10);
  const payload = {
    app: 'vsat-practice-full-backup',
    version: 3,
    exportedAt: now.toISOString(),
    storage,
  };

  return {
    filename: `vsat-full-backup-${dateStamp}.json`,
    jsonString: JSON.stringify(payload, null, 2),
    keyCount: Object.keys(storage).length,
    payload,
  };
}

export function importFullBackupJSON(rawInput, fallbackSubjectId = DEFAULT_SUBJECT_ID) {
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

  // Full backup v3 format
  if (parsed.storage && typeof parsed.storage === 'object' && !Array.isArray(parsed.storage)) {
    let restoredKeysCount = 0;
    if (typeof window !== 'undefined' && window.localStorage) {
      for (const [key, value] of Object.entries(parsed.storage)) {
        if (typeof key === 'string' && key.startsWith('vsat_') && typeof value === 'string') {
          window.localStorage.setItem(key, value);
          restoredKeysCount += 1;
        }
      }
    }
    return {
      isFullBackup: true,
      restoredKeysCount,
    };
  }

  // Legacy single-subject v2 fallback
  const targetSubject =
    typeof parsed.subject === 'string' && parsed.subject ? parsed.subject : fallbackSubjectId;
  const legacyResult = importDatabaseJSON(parsed, 'replace', targetSubject);
  return {
    isFullBackup: false,
    subjectId: targetSubject,
    ...legacyResult,
  };
}
