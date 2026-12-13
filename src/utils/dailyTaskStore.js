import { SUBJECTS } from '../config/subjects';

export const DAILY_TASK_STORE_EVENT = 'vsat-daily-tasks-store-updated';

const cacheBySubject = new Map();
const inflightBySubject = new Map();

function createEmptySubjectDailyData(subjectId) {
  return {
    subjectId,
    sourceCount: 0,
    itemCount: 0,
    items: [],
  };
}

function normalizeDailyTaskItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const term = typeof raw.term === 'string' ? raw.term.trim() : '';
  if (!id || !term) return null;

  const badge = typeof raw.badge === 'string'
    ? raw.badge.trim()
    : typeof raw.pos === 'string'
      ? raw.pos.trim()
      : '';
  const phonetic = typeof raw.phonetic === 'string'
    ? raw.phonetic.trim()
    : typeof raw.ipa === 'string'
      ? raw.ipa.trim()
      : '';
  const meaning = typeof raw.meaning === 'string' ? raw.meaning.trim() : '';
  const usage = typeof raw.usage === 'string' ? raw.usage.trim() : '';
  const example = typeof raw.example === 'string' ? raw.example.trim() : '';

  const normalized = { id, term, meaning };
  if (badge) normalized.badge = badge;
  if (phonetic) normalized.phonetic = phonetic;
  if (usage) normalized.usage = usage;
  if (example) normalized.example = example;
  return normalized;
}

function normalizeSubjectDailyPayload(subjectId, raw) {
  if (!raw || typeof raw !== 'object') {
    return createEmptySubjectDailyData(subjectId);
  }
  const items = Array.isArray(raw.items)
    ? raw.items.map(normalizeDailyTaskItem).filter(Boolean)
    : [];

  return {
    subjectId: raw.subjectId || subjectId,
    sourceCount: Number.isFinite(Number(raw.sourceCount)) ? Number(raw.sourceCount) : 0,
    itemCount: items.length,
    items,
  };
}

export function hasSubjectDailyTasksLoaded(subjectId) {
  return cacheBySubject.has(subjectId);
}

export function markSubjectDailyTasksEmpty(subjectId) {
  if (!subjectId) return createEmptySubjectDailyData('');
  const empty = createEmptySubjectDailyData(subjectId);
  cacheBySubject.set(subjectId, empty);
  return empty;
}

export function getCachedSubjectDailyTasks(subjectId) {
  return cacheBySubject.get(subjectId) || createEmptySubjectDailyData(subjectId);
}

export async function loadSubjectDailyTasks(subjectId, { force = false, knownEmpty = false } = {}) {
  if (!subjectId) return createEmptySubjectDailyData('');

  if (!force && cacheBySubject.has(subjectId)) {
    return cacheBySubject.get(subjectId);
  }

  if (!force && knownEmpty) {
    return markSubjectDailyTasksEmpty(subjectId);
  }

  if (!force && inflightBySubject.has(subjectId)) {
    return inflightBySubject.get(subjectId);
  }

  const promise = (async () => {
    try {
      const res = await fetch(`/generated/daily-tasks/${encodeURIComponent(subjectId)}.json`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const empty = createEmptySubjectDailyData(subjectId);
        cacheBySubject.set(subjectId, empty);
        return empty;
      }
      const json = await res.json().catch(() => null);
      const normalized = normalizeSubjectDailyPayload(subjectId, json);
      cacheBySubject.set(subjectId, normalized);
      return normalized;
    } catch {
      const empty = createEmptySubjectDailyData(subjectId);
      cacheBySubject.set(subjectId, empty);
      return empty;
    } finally {
      inflightBySubject.delete(subjectId);
    }
  })();

  inflightBySubject.set(subjectId, promise);
  return promise;
}

export async function loadAllActiveDailyTasks({ force = false } = {}) {
  const activeSubjects = SUBJECTS.filter((s) => s.hasDailyTask || !s.locked);
  const results = await Promise.all(
    activeSubjects.map((s) => loadSubjectDailyTasks(s.id, { force }))
  );
  const map = {};
  for (const data of results) {
    if (data?.subjectId) {
      map[data.subjectId] = data;
    }
  }
  return map;
}

export function subscribeDailyTasksUpdated(callback) {
  if (typeof callback !== 'function') return () => {};

  const handleCustomEvent = () => callback();
  if (typeof window !== 'undefined') {
    window.addEventListener(DAILY_TASK_STORE_EVENT, handleCustomEvent);
  }

  let hmrHandler = null;
  if (import.meta?.hot) {
    hmrHandler = () => {
      cacheBySubject.clear();
      callback();
    };
    import.meta.hot.on('vsat:daily-tasks-updated', hmrHandler);
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(DAILY_TASK_STORE_EVENT, handleCustomEvent);
    }
    if (import.meta?.hot && hmrHandler && typeof import.meta.hot.off === 'function') {
      import.meta.hot.off('vsat:daily-tasks-updated', hmrHandler);
    }
  };
}
