const STORAGE_KEY = 'vsat_english_completed_v1';

const EMPTY_PROGRESS = {
  part1: [],
  part2: [],
  part3: [],
  part4: [],
};

export function loadCompleted() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_PROGRESS };
    const parsed = JSON.parse(raw);
    return {
      part1: Array.isArray(parsed.part1) ? parsed.part1 : [],
      part2: Array.isArray(parsed.part2) ? parsed.part2 : [],
      part3: Array.isArray(parsed.part3) ? parsed.part3 : [],
      part4: Array.isArray(parsed.part4) ? parsed.part4 : [],
    };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function saveCompleted(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function markItemCompleted(currentMap, partKey, id) {
  const prevList = currentMap[partKey] || [];
  if (prevList.includes(id)) {
    return currentMap;
  }
  const updated = {
    ...currentMap,
    [partKey]: [...prevList, id],
  };
  saveCompleted(updated);
  return updated;
}

export function resetPartCompleted(currentMap, partKey) {
  const updated = {
    ...currentMap,
    [partKey]: [],
  };
  saveCompleted(updated);
  return updated;
}

export function resetAllCompleted() {
  const fresh = { ...EMPTY_PROGRESS };
  saveCompleted(fresh);
  return fresh;
}

/**
 * Randomly selects an unseen item (excluding currentId).
 * If all items have been completed, falls back to picking a different item from the full pool
 * and marks `allCompleted: true`.
 */
export function rollNextItem(items, completedIds = [], currentId = null) {
  if (!Array.isArray(items) || items.length === 0) {
    return { item: null, allCompleted: false };
  }

  const completedSet = new Set(completedIds);
  const unseen = items.filter((it) => !completedSet.has(it.id) && it.id !== currentId);

  if (unseen.length > 0) {
    const picked = unseen[Math.floor(Math.random() * unseen.length)];
    return { item: picked, allCompleted: false };
  }

  // Check if the only unseen item happens to be currentId
  const allUnseen = items.filter((it) => !completedSet.has(it.id));
  if (allUnseen.length > 0) {
    return { item: allUnseen[0], allCompleted: false };
  }

  // All items in this part have been completed; pick any item other than currentId
  const candidates = items.filter((it) => it.id !== currentId);
  const pool = candidates.length > 0 ? candidates : items;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return { item: picked, allCompleted: true };
}
