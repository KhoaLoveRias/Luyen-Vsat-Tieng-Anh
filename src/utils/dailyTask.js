import { PHRASAL_VERB_BANK, VOCABULARY_BANK } from '../data/dailyTaskBank.js';
import { LIT_QUOTES_BANK, LIT_RHETORIC_BANK } from '../data/literature/dailyTaskBank.js';

export const DAILY_TASK_STORAGE_KEY = 'vsat_daily_task_v1';
export const LEARNED_VOCAB_KEY = 'vsat_learned_vocab_ids';
export const LEARNED_PV_KEY = 'vsat_learned_pv_ids';
export const DAILY_TASK_LEARNED_KEY = 'vsat_daily_task_learned_v1';

export { VOCABULARY_BANK, PHRASAL_VERB_BANK, LIT_RHETORIC_BANK, LIT_QUOTES_BANK };

const SUBJECT_DAILY_CONFIGS = {
  english: {
    taskStorageKey: DAILY_TASK_STORAGE_KEY,
    legacyLearnedKey: DAILY_TASK_LEARNED_KEY,
    primary: {
      type: 'vocab',
      title: 'Từ Vựng',
      count: 10,
      learnedKey: LEARNED_VOCAB_KEY,
      bank: VOCABULARY_BANK,
      validSet: new Set(VOCABULARY_BANK.map((item) => item.id)),
    },
    secondary: {
      type: 'phrasal',
      title: 'Phrasal Verb',
      count: 5,
      learnedKey: LEARNED_PV_KEY,
      bank: PHRASAL_VERB_BANK,
      validSet: new Set(PHRASAL_VERB_BANK.map((item) => item.id)),
    },
  },
  literature: {
    taskStorageKey: 'vsat_literature_daily_task_v1',
    legacyLearnedKey: null,
    primary: {
      type: 'lit_rhetoric',
      title: 'Tu từ & Thuật ngữ',
      count: 5,
      learnedKey: 'vsat_literature_learned_rhetoric_ids',
      bank: LIT_RHETORIC_BANK,
      validSet: new Set(LIT_RHETORIC_BANK.map((item) => item.id)),
    },
    secondary: {
      type: 'lit_quotes',
      title: 'Nhận định văn học',
      count: 5,
      learnedKey: 'vsat_literature_learned_quotes_ids',
      bank: LIT_QUOTES_BANK,
      validSet: new Set(LIT_QUOTES_BANK.map((item) => item.id)),
    },
  },
};

function getSubjectDailyConfig(subjectId = 'english') {
  return SUBJECT_DAILY_CONFIGS[subjectId] || null;
}

function getSlotByType(subjectId, type) {
  const cfg = getSubjectDailyConfig(subjectId);
  if (!cfg) return null;
  return type === cfg.secondary.type ? cfg.secondary : cfg.primary;
}

function shuffleItems(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function readIdArray(key, validSet) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id) => validSet.has(id)))];
  } catch {
    return [];
  }
}

export function saveLearnedDailyIds(data, subjectId = 'english') {
  if (typeof window === 'undefined') return;
  const cfg = getSubjectDailyConfig(subjectId);
  if (!cfg) return;
  try {
    const primaryIds = Array.isArray(data?.[cfg.primary.type])
      ? data[cfg.primary.type]
      : Array.isArray(data?.primary)
        ? data.primary
        : [];
    const secondaryIds = Array.isArray(data?.[cfg.secondary.type])
      ? data[cfg.secondary.type]
      : Array.isArray(data?.secondary)
        ? data.secondary
        : [];

    const primaryClean = [...new Set(primaryIds.filter((id) => cfg.primary.validSet.has(id)))];
    const secondaryClean = [...new Set(secondaryIds.filter((id) => cfg.secondary.validSet.has(id)))];

    window.localStorage.setItem(cfg.primary.learnedKey, JSON.stringify(primaryClean));
    window.localStorage.setItem(cfg.secondary.learnedKey, JSON.stringify(secondaryClean));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadLearnedDailyIds(subjectId = 'english') {
  const cfg = getSubjectDailyConfig(subjectId);
  if (!cfg) return {};
  const empty = {
    [cfg.primary.type]: [],
    [cfg.secondary.type]: [],
  };
  if (typeof window === 'undefined') return empty;

  try {
    const existingPrimary = readIdArray(cfg.primary.learnedKey, cfg.primary.validSet);
    const existingSecondary = readIdArray(cfg.secondary.learnedKey, cfg.secondary.validSet);

    if (existingPrimary !== null || existingSecondary !== null) {
      return {
        [cfg.primary.type]: existingPrimary || [],
        [cfg.secondary.type]: existingSecondary || [],
      };
    }

    if (cfg.legacyLearnedKey) {
      const legacyRaw = window.localStorage.getItem(cfg.legacyLearnedKey);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        const migrated = {
          [cfg.primary.type]: Array.isArray(parsed?.vocab)
            ? [...new Set(parsed.vocab.filter((id) => cfg.primary.validSet.has(id)))]
            : [],
          [cfg.secondary.type]: Array.isArray(parsed?.phrasal)
            ? [...new Set(parsed.phrasal.filter((id) => cfg.secondary.validSet.has(id)))]
            : [],
        };
        saveLearnedDailyIds(migrated, subjectId);
        return migrated;
      }
    }

    return empty;
  } catch {
    return empty;
  }
}

export function markDailyItemsLearned(type, itemIds, subjectId = 'english') {
  const slot = getSlotByType(subjectId, type);
  if (!slot) return {};
  if (!Array.isArray(itemIds) || itemIds.length === 0) {
    return loadLearnedDailyIds(subjectId);
  }
  const current = loadLearnedDailyIds(subjectId);
  const merged = new Set(current[slot.type] || []);
  for (const id of itemIds) {
    if (slot.validSet.has(id)) {
      merged.add(id);
    }
  }
  const next = {
    ...current,
    [slot.type]: [...merged],
  };
  saveLearnedDailyIds(next, subjectId);
  return next;
}

export function unmarkDailyItemLearned(type, itemId, subjectId = 'english') {
  const slot = getSlotByType(subjectId, type);
  if (!slot) return {};
  const current = loadLearnedDailyIds(subjectId);
  const list = current[slot.type] || [];
  if (!list.includes(itemId)) return current;

  const next = {
    ...current,
    [slot.type]: list.filter((id) => id !== itemId),
  };
  saveLearnedDailyIds(next, subjectId);
  return next;
}

export function getDailyBankStats(subjectId = 'english') {
  const cfg = getSubjectDailyConfig(subjectId);
  if (!cfg) {
    return {
      primaryTotal: 0,
      primaryLearned: 0,
      secondaryTotal: 0,
      secondaryLearned: 0,
      vocabTotal: 0,
      vocabLearned: 0,
      phrasalTotal: 0,
      phrasalLearned: 0,
    };
  }
  const learned = loadLearnedDailyIds(subjectId);
  const primaryLearned = (learned[cfg.primary.type] || []).length;
  const secondaryLearned = (learned[cfg.secondary.type] || []).length;

  return {
    primaryTotal: cfg.primary.bank.length,
    primaryLearned,
    secondaryTotal: cfg.secondary.bank.length,
    secondaryLearned,
    vocabTotal: cfg.primary.bank.length,
    vocabLearned: primaryLearned,
    phrasalTotal: cfg.secondary.bank.length,
    phrasalLearned: secondaryLearned,
  };
}

export function createDailyTask(type, subjectId = 'english') {
  const slot = getSlotByType(subjectId, type);
  if (!slot) return null;
  const learnedSet = new Set(loadLearnedDailyIds(subjectId)[slot.type] || []);
  const unlearned = [];
  const learned = [];

  for (const item of slot.bank) {
    if (learnedSet.has(item.id)) {
      learned.push(item);
    } else {
      unlearned.push(item);
    }
  }

  const picked = shuffleItems(unlearned).slice(0, slot.count);
  if (picked.length < slot.count) {
    const remaining = slot.count - picked.length;
    picked.push(...shuffleItems(learned).slice(0, remaining));
  }

  return {
    type: slot.type,
    subjectId,
    title: slot.title,
    createdAt: Date.now(),
    items: picked,
    checkedIds: [],
    preLearnedIds: picked.filter((item) => learnedSet.has(item.id)).map((item) => item.id),
  };
}

export function getDailyTaskProgress(task) {
  if (!task || !Array.isArray(task.items) || task.items.length === 0) {
    return {
      checkedCount: 0,
      totalCount: 0,
      percent: 0,
      isComplete: false,
    };
  }

  const validIds = new Set(task.items.map((item) => item.id));
  const checkedSet = new Set(
    (Array.isArray(task.checkedIds) ? task.checkedIds : []).filter((id) => validIds.has(id))
  );
  const totalCount = task.items.length;
  const checkedCount = checkedSet.size;
  const percent = Math.round((checkedCount / totalCount) * 100);

  return {
    checkedCount,
    totalCount,
    percent,
    isComplete: checkedCount === totalCount && totalCount > 0,
  };
}

export function saveDailyTask(task, subjectId = 'english') {
  if (typeof window === 'undefined') return;
  const cfg = getSubjectDailyConfig(subjectId);
  if (!cfg) return;
  try {
    if (!task) {
      window.localStorage.removeItem(cfg.taskStorageKey);
      return;
    }
    window.localStorage.setItem(cfg.taskStorageKey, JSON.stringify(task));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

function isValidTaskItem(item) {
  return (
    item &&
    typeof item.id === 'string' &&
    typeof item.term === 'string' &&
    item.term.trim().length > 0 &&
    typeof item.meaning === 'string'
  );
}

export function loadDailyTask(subjectId = 'english') {
  if (typeof window === 'undefined') return null;
  const cfg = getSubjectDailyConfig(subjectId);
  if (!cfg) return null;
  try {
    const raw = window.localStorage.getItem(cfg.taskStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const validTypes = [cfg.primary.type, cfg.secondary.type];
    if (
      !parsed ||
      !validTypes.includes(parsed.type) ||
      !Array.isArray(parsed.items) ||
      parsed.items.length === 0 ||
      !parsed.items.every(isValidTaskItem)
    ) {
      window.localStorage.removeItem(cfg.taskStorageKey);
      return null;
    }

    const slot = getSlotByType(subjectId, parsed.type);
    const normalized = {
      type: slot.type,
      subjectId,
      title: slot.title,
      createdAt: Number(parsed.createdAt) || Date.now(),
      items: parsed.items,
      checkedIds: Array.isArray(parsed.checkedIds) ? parsed.checkedIds : [],
      preLearnedIds: Array.isArray(parsed.preLearnedIds) ? parsed.preLearnedIds : [],
    };

    if (getDailyTaskProgress(normalized).isComplete) {
      window.localStorage.removeItem(cfg.taskStorageKey);
      return null;
    }

    return normalized;
  } catch {
    return null;
  }
}
