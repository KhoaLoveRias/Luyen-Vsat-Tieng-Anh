import { PHRASAL_VERB_BANK, VOCABULARY_BANK } from '../data/dailyTaskBank.js';

export const DAILY_TASK_STORAGE_KEY = 'vsat_daily_task_v1';
export const LEARNED_VOCAB_KEY = 'vsat_learned_vocab_ids';
export const LEARNED_PV_KEY = 'vsat_learned_pv_ids';
export const DAILY_TASK_LEARNED_KEY = 'vsat_daily_task_learned_v1';

export { VOCABULARY_BANK, PHRASAL_VERB_BANK };

const VALID_VOCAB_IDS = new Set(VOCABULARY_BANK.map((item) => item.id));
const VALID_PHRASAL_IDS = new Set(PHRASAL_VERB_BANK.map((item) => item.id));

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

export function saveLearnedDailyIds(data) {
  if (typeof window === 'undefined') return;
  try {
    const vocab = Array.isArray(data?.vocab)
      ? [...new Set(data.vocab.filter((id) => VALID_VOCAB_IDS.has(id)))]
      : [];
    const phrasal = Array.isArray(data?.phrasal)
      ? [...new Set(data.phrasal.filter((id) => VALID_PHRASAL_IDS.has(id)))]
      : [];
    window.localStorage.setItem(LEARNED_VOCAB_KEY, JSON.stringify(vocab));
    window.localStorage.setItem(LEARNED_PV_KEY, JSON.stringify(phrasal));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadLearnedDailyIds() {
  const empty = { vocab: [], phrasal: [] };
  if (typeof window === 'undefined') return empty;

  try {
    const existingVocab = readIdArray(LEARNED_VOCAB_KEY, VALID_VOCAB_IDS);
    const existingPv = readIdArray(LEARNED_PV_KEY, VALID_PHRASAL_IDS);

    if (existingVocab !== null || existingPv !== null) {
      return {
        vocab: existingVocab || [],
        phrasal: existingPv || [],
      };
    }

    // One-time migration from legacy key if present
    const legacyRaw = window.localStorage.getItem(DAILY_TASK_LEARNED_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      const migrated = {
        vocab: Array.isArray(parsed?.vocab)
          ? [...new Set(parsed.vocab.filter((id) => VALID_VOCAB_IDS.has(id)))]
          : [],
        phrasal: Array.isArray(parsed?.phrasal)
          ? [...new Set(parsed.phrasal.filter((id) => VALID_PHRASAL_IDS.has(id)))]
          : [],
      };
      saveLearnedDailyIds(migrated);
      return migrated;
    }

    return empty;
  } catch {
    return empty;
  }
}

export function markDailyItemsLearned(type, itemIds) {
  if (!Array.isArray(itemIds) || itemIds.length === 0) {
    return loadLearnedDailyIds();
  }
  const key = type === 'vocab' ? 'vocab' : 'phrasal';
  const validSet = key === 'vocab' ? VALID_VOCAB_IDS : VALID_PHRASAL_IDS;
  const current = loadLearnedDailyIds();
  const merged = new Set(current[key]);
  for (const id of itemIds) {
    if (validSet.has(id)) {
      merged.add(id);
    }
  }
  const next = {
    ...current,
    [key]: [...merged],
  };
  saveLearnedDailyIds(next);
  return next;
}

export function unmarkDailyItemLearned(type, itemId) {
  const key = type === 'vocab' ? 'vocab' : 'phrasal';
  const current = loadLearnedDailyIds();
  if (!current[key].includes(itemId)) return current;

  const next = {
    ...current,
    [key]: current[key].filter((id) => id !== itemId),
  };
  saveLearnedDailyIds(next);
  return next;
}

export function getDailyBankStats() {
  const learned = loadLearnedDailyIds();
  return {
    vocabTotal: VOCABULARY_BANK.length,
    vocabLearned: learned.vocab.length,
    phrasalTotal: PHRASAL_VERB_BANK.length,
    phrasalLearned: learned.phrasal.length,
  };
}

export function createDailyTask(type) {
  const isVocab = type === 'vocab';
  const key = isVocab ? 'vocab' : 'phrasal';
  const source = isVocab ? VOCABULARY_BANK : PHRASAL_VERB_BANK;
  const count = isVocab ? 10 : 5;

  const learnedSet = new Set(loadLearnedDailyIds()[key]);
  const unlearned = [];
  const learned = [];

  for (const item of source) {
    if (learnedSet.has(item.id)) {
      learned.push(item);
    } else {
      unlearned.push(item);
    }
  }

  const picked = shuffleItems(unlearned).slice(0, count);
  if (picked.length < count) {
    const remaining = count - picked.length;
    picked.push(...shuffleItems(learned).slice(0, remaining));
  }

  return {
    type: key,
    title: isVocab ? 'Từ Vựng' : 'Phrasal Verb',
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

export function saveDailyTask(task) {
  if (typeof window === 'undefined') return;
  try {
    if (!task) {
      window.localStorage.removeItem(DAILY_TASK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(DAILY_TASK_STORAGE_KEY, JSON.stringify(task));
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

export function loadDailyTask() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DAILY_TASK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      (parsed.type !== 'vocab' && parsed.type !== 'phrasal') ||
      !Array.isArray(parsed.items) ||
      parsed.items.length === 0 ||
      !parsed.items.every(isValidTaskItem)
    ) {
      window.localStorage.removeItem(DAILY_TASK_STORAGE_KEY);
      return null;
    }

    const normalized = {
      type: parsed.type,
      title: parsed.type === 'vocab' ? 'Từ Vựng' : 'Phrasal Verb',
      createdAt: Number(parsed.createdAt) || Date.now(),
      items: parsed.items,
      checkedIds: Array.isArray(parsed.checkedIds) ? parsed.checkedIds : [],
      preLearnedIds: Array.isArray(parsed.preLearnedIds) ? parsed.preLearnedIds : [],
    };

    if (getDailyTaskProgress(normalized).isComplete) {
      window.localStorage.removeItem(DAILY_TASK_STORAGE_KEY);
      return null;
    }

    return normalized;
  } catch {
    return null;
  }
}
