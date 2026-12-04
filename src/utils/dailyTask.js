import { getCachedSubjectDailyTasks } from './dailyTaskStore';

export const DAILY_TASK_STORAGE_KEY = 'vsat_daily_task_v1';
export const LEARNED_VOCAB_KEY = 'vsat_learned_vocab_ids';
export const LEARNED_PV_KEY = 'vsat_learned_pv_ids';
export const DAILY_TASK_LEARNED_KEY = 'vsat_daily_task_learned_v1';
export const DAILY_BATCH_SIZE = 10;

const SUBJECT_DAILY_CONFIGS = {
  english: {
    taskStorageKey: DAILY_TASK_STORAGE_KEY,
    legacyLearnedKey: DAILY_TASK_LEARNED_KEY,
    primary: {
      type: 'vocab',
      title: 'Từ Vựng',
      count: DAILY_BATCH_SIZE,
      learnedKey: LEARNED_VOCAB_KEY,
    },
    secondary: {
      type: 'phrasal',
      title: 'Phrasal Verb',
      count: DAILY_BATCH_SIZE,
      learnedKey: LEARNED_PV_KEY,
    },
  },
  literature: {
    taskStorageKey: 'vsat_literature_daily_task_v1',
    legacyLearnedKey: null,
    primary: {
      type: 'lit_rhetoric',
      title: 'Kiến thức Ngữ văn',
      count: DAILY_BATCH_SIZE,
      learnedKey: 'vsat_literature_learned_rhetoric_ids',
    },
    secondary: {
      type: 'lit_quotes',
      title: 'Nhận định văn học',
      count: DAILY_BATCH_SIZE,
      learnedKey: 'vsat_literature_learned_quotes_ids',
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

function sanitizeIdList(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter((id) => typeof id === 'string' && id.trim().length > 0))];
}

function readIdArray(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sanitizeIdList(parsed);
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

    window.localStorage.setItem(cfg.primary.learnedKey, JSON.stringify(sanitizeIdList(primaryIds)));
    window.localStorage.setItem(cfg.secondary.learnedKey, JSON.stringify(sanitizeIdList(secondaryIds)));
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
    const existingPrimary = readIdArray(cfg.primary.learnedKey);
    const existingSecondary = readIdArray(cfg.secondary.learnedKey);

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
          [cfg.primary.type]: sanitizeIdList(parsed?.vocab),
          [cfg.secondary.type]: sanitizeIdList(parsed?.phrasal),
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
    if (typeof id === 'string' && id.trim().length > 0) {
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

export function getDailyBankStats(subjectId = 'english', bankItems = null) {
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
  const items = Array.isArray(bankItems)
    ? bankItems
    : getCachedSubjectDailyTasks(subjectId)?.items || [];
  const learned = loadLearnedDailyIds(subjectId);
  const primaryLearned = (learned[cfg.primary.type] || []).length;
  const secondaryLearned = (learned[cfg.secondary.type] || []).length;

  return {
    primaryTotal: items.length,
    primaryLearned,
    secondaryTotal: 0,
    secondaryLearned,
    vocabTotal: items.length,
    vocabLearned: primaryLearned,
    phrasalTotal: 0,
    phrasalLearned: secondaryLearned,
  };
}

function getLocalDateKeyFallback() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDayIndexFromDateKey(dateKey) {
  const match = String(dateKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return Math.floor(Date.now() / 86400000);
  }
  const utcDay = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Math.floor(utcDay / 86400000);
}

function normalizeTaskItem(item) {
  if (!item || typeof item !== 'object') return null;
  const id = typeof item.id === 'string' ? item.id.trim() : '';
  const term = typeof item.term === 'string' ? item.term.trim() : '';
  if (!id || !term) return null;

  const badge = typeof item.badge === 'string'
    ? item.badge.trim()
    : typeof item.pos === 'string'
      ? item.pos.trim()
      : '';
  const phonetic = typeof item.phonetic === 'string'
    ? item.phonetic.trim()
    : typeof item.ipa === 'string'
      ? item.ipa.trim()
      : '';
  const meaning = typeof item.meaning === 'string' ? item.meaning.trim() : '';
  const usage = typeof item.usage === 'string' ? item.usage.trim() : '';
  const example = typeof item.example === 'string' ? item.example.trim() : '';

  const normalized = { id, term, meaning };
  if (badge) normalized.badge = badge;
  if (phonetic) normalized.phonetic = phonetic;
  if (usage) normalized.usage = usage;
  if (example) normalized.example = example;
  return normalized;
}

export function buildDailyTaskForDate(items = [], subjectConfig = null, { dateKey, previousTask } = {}) {
  const cleanItems = Array.isArray(items) ? items.map(normalizeTaskItem).filter(Boolean) : [];
  if (cleanItems.length === 0) return null;

  const subjectId = subjectConfig?.id || 'english';
  const cfg = getSubjectDailyConfig(subjectId);
  const primaryType = subjectConfig?.dailyTaskMeta?.options?.[0]?.type || cfg?.primary?.type || 'vocab';
  const title = subjectConfig?.dailyTaskMeta?.options?.[0]?.title || cfg?.primary?.title || 'Daily Task';

  const resolvedDateKey = dateKey || getLocalDateKeyFallback();
  const totalGroups = Math.max(1, Math.ceil(cleanItems.length / DAILY_BATCH_SIZE));
  const groupIndex = totalGroups > 1 ? getDayIndexFromDateKey(resolvedDateKey) % totalGroups : 0;
  const batchItems = cleanItems.slice(
    groupIndex * DAILY_BATCH_SIZE,
    (groupIndex + 1) * DAILY_BATCH_SIZE
  );

  const batchIdSet = new Set(batchItems.map((item) => item.id));
  const prevChecked =
    previousTask && previousTask.dateKey === resolvedDateKey && Array.isArray(previousTask.checkedIds)
      ? previousTask.checkedIds.filter((id) => batchIdSet.has(id))
      : [];

  const learnedSet = new Set(loadLearnedDailyIds(subjectId)[primaryType] || []);

  return {
    type: primaryType,
    subjectId,
    title,
    dateKey: resolvedDateKey,
    groupIndex,
    totalGroups,
    totalBankCount: cleanItems.length,
    createdAt: previousTask?.dateKey === resolvedDateKey ? previousTask.createdAt || Date.now() : Date.now(),
    items: batchItems,
    checkedIds: [...new Set(prevChecked)],
    preLearnedIds: batchItems.filter((item) => learnedSet.has(item.id)).map((item) => item.id),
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
    item.id.trim().length > 0 &&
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
    return {
      type: slot.type,
      subjectId,
      title: parsed.title || slot.title,
      dateKey: typeof parsed.dateKey === 'string' ? parsed.dateKey : '',
      groupIndex: Number.isFinite(Number(parsed.groupIndex)) ? Number(parsed.groupIndex) : 0,
      totalGroups: Number.isFinite(Number(parsed.totalGroups)) ? Number(parsed.totalGroups) : 1,
      totalBankCount: Number.isFinite(Number(parsed.totalBankCount))
        ? Number(parsed.totalBankCount)
        : parsed.items.length,
      createdAt: Number(parsed.createdAt) || Date.now(),
      items: parsed.items.map(normalizeTaskItem).filter(Boolean),
      checkedIds: Array.isArray(parsed.checkedIds) ? parsed.checkedIds : [],
      preLearnedIds: Array.isArray(parsed.preLearnedIds) ? parsed.preLearnedIds : [],
    };
  } catch {
    return null;
  }
}
