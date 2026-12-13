import { getOrderedPart2Entries } from './examStore.js';

export function isTypingElement(el) {
  if (!el) return false;
  const tag = String(el.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
}

const KEY_TO_INDEX = {
  '1': 0,
  a: 0,
  '2': 1,
  b: 1,
  '3': 2,
  c: 2,
  '4': 3,
  d: 3,
  '5': 4,
  e: 4,
  '6': 5,
  f: 5,
};

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Applies a keyboard shortcut (1-4 / A-D, or 1-6 / A-F for Part 3)
 * to the first unanswered sub-question in Part 1, Part 2, or Part 3.
 * Returns the updated answers object, or null if no change applies.
 */
export function applyPracticeAnswerShortcut(partKey, item, answers = {}, rawKey = '') {
  if (!item || !partKey) return null;
  const lower = String(rawKey || '').toLowerCase();
  const idx = KEY_TO_INDEX[lower];
  if (idx === undefined) return null;

  if (partKey === 'part1') {
    if (idx > 1) return null; // Only T (1/A) or F (2/B)
    const val = idx === 0 ? 'T' : 'F';
    const nextSt = (item.statements || []).find((st) => !answers?.[st.id]);
    if (!nextSt) return null;
    return {
      ...answers,
      [nextSt.id]: val,
    };
  }

  if (partKey === 'part2') {
    const tfAns = answers?.tf || {};
    const mcqAns = answers?.mcq || {};
    const ordered = getOrderedPart2Entries(item);

    for (const entry of ordered) {
      if (entry.kind === 'tf') {
        const group = entry.item;
        const gMap = tfAns[group.id] || {};
        const nextSt = (group.statements || []).find((st) => !gMap[st.id]);
        if (nextSt) {
          if (idx > 1) return null;
          const val = idx === 0 ? 'T' : 'F';
          return {
            ...answers,
            tf: {
              ...tfAns,
              [group.id]: {
                ...gMap,
                [nextSt.id]: val,
              },
            },
          };
        }
      } else {
        const q = entry.item;
        if (!mcqAns[q.id]) {
          if (idx > 3) return null;
          const letter = LETTERS[idx];
          return {
            ...answers,
            mcq: {
              ...mcqAns,
              [q.id]: letter,
            },
          };
        }
      }
    }

    return null;
  }

  if (partKey === 'part3') {
    if (idx > 5) return null;
    const letter = LETTERS[idx];
    const nextPrompt = (item.prompts || []).find((p) => !answers?.[p.id]);
    if (!nextPrompt) return null;
    return {
      ...answers,
      [nextPrompt.id]: letter,
    };
  }

  return null;
}
