import { DEFAULT_SUBJECT_ID, SUBJECTS } from '../config/subjects.js';

export const SOLO_PART_KEYS = ['part1', 'part2', 'part3', 'part4'];

export const CODE_PREFIX_BY_PART = {
  part1: 'tf',
  part2: 'rd',
  part3: 'af',
  part4: 'wrt',
};

export const PART_LABEL_BY_KEY = {
  part1: 'Part 1 • Thông báo T/F',
  part2: 'Part 2 • Đọc hiểu',
  part3: 'Part 3 • Nối câu',
  part4: 'Part 4 • Điền từ',
};

const PART3_CATEGORY_LABELS = {
  social: 'Giao tiếp xã hội',
  'cause-effect': 'Nguyên nhân – Kết quả',
  'inversion-conditional': 'Đảo ngữ & Điều kiện',
  'relative-clause': 'Mệnh đề quan hệ',
  cleft: 'Câu chẻ & Nhấn mạnh',
  'author-work': 'Tác giả – Tác phẩm',
  rhetoric: 'Biện pháp tu từ',
  style: 'Phong cách ngôn ngữ',
  genre: 'Thể loại văn học',
  discourse: 'Phương thức biểu đạt',
};

const BY_SUBJECT_CODE = new Map();
const BY_SUBJECT_LEGACY_ID = new Map();
const BY_GLOBAL_CODE = new Map();
const LOADED_SUBJECTS = new Set();

export function isSubjectCatalogLoaded(subjectId) {
  return LOADED_SUBJECTS.has(subjectId);
}

export function registerDynamicExercises(subjectId, dynamicBank = {}, { replace = true } = {}) {
  if (!subjectId || !dynamicBank || typeof dynamicBank !== 'object') return;
  const subject = SUBJECTS.find((s) => s.id === subjectId);

  if (replace) {
    const oldCodeMap = BY_SUBJECT_CODE.get(subjectId);
    if (oldCodeMap) {
      for (const [normCode, entry] of oldCodeMap.entries()) {
        if (BY_GLOBAL_CODE.get(normCode) === entry) {
          BY_GLOBAL_CODE.delete(normCode);
        }
      }
    }
    BY_SUBJECT_CODE.set(subjectId, new Map());
    BY_SUBJECT_LEGACY_ID.set(subjectId, new Map());
  }

  let codeMap = BY_SUBJECT_CODE.get(subjectId);
  if (!codeMap) {
    codeMap = new Map();
    BY_SUBJECT_CODE.set(subjectId, codeMap);
  }
  let idMap = BY_SUBJECT_LEGACY_ID.get(subjectId);
  if (!idMap) {
    idMap = new Map();
    BY_SUBJECT_LEGACY_ID.set(subjectId, idMap);
  }

  for (const partKey of SOLO_PART_KEYS) {
    const list = Array.isArray(dynamicBank[partKey]) ? dynamicBank[partKey] : [];
    list.forEach((item, index) => {
      if (!item?.code) return;
      const normalized = normalizeExerciseCode(item.code);
      if (!normalized) return;
      const entry = {
        subjectId,
        code: item.code,
        partKey,
        partLabel: subject?.partMeta?.[partKey]?.shortBadge || PART_LABEL_BY_KEY[partKey],
        index,
        item,
      };
      codeMap.set(normalized, entry);
      if (!BY_GLOBAL_CODE.has(normalized)) {
        BY_GLOBAL_CODE.set(normalized, entry);
      }
      if (item.id) {
        idMap.set(item.id, item.code);
      }
    });
  }

  LOADED_SUBJECTS.add(subjectId);
}

export function normalizeExerciseCode(rawCode) {
  if (rawCode === null || rawCode === undefined) return '';
  return String(rawCode)
    .trim()
    .toLowerCase()
    .replace(/^#+/, '')
    .replace(/[\s_-]+/g, '');
}

export function findExerciseByCode(rawCode, subjectId = null) {
  const code = normalizeExerciseCode(rawCode);
  if (!code) return null;
  if (subjectId) {
    return BY_SUBJECT_CODE.get(subjectId)?.get(code) || null;
  }
  return BY_GLOBAL_CODE.get(code) || null;
}

export function getCodeByLegacyId(id, subjectId = DEFAULT_SUBJECT_ID) {
  if (!id) return null;
  return BY_SUBJECT_LEGACY_ID.get(subjectId)?.get(id) || null;
}

function truncateText(text, maxLen = 140) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).trimEnd()}…`;
}

export function getExercisePreview(partKey, item) {
  if (!item) return { title: '', excerpt: '' };

  if (partKey === 'part1') {
    return {
      title: item.title || item.kind || item.source || item.code,
      excerpt: truncateText(item.content ?? item.text),
    };
  }

  if (partKey === 'part2') {
    const firstParagraphs = Array.isArray(item.paragraphs)
      ? item.paragraphs
          .map((p) => (typeof p === 'string' ? p : p?.text || ''))
          .filter(Boolean)
          .join(' ')
      : '';
    return {
      title: item.title || item.source || item.code,
      excerpt: truncateText(firstParagraphs || item.content || ''),
    };
  }

  if (partKey === 'part3') {
    const categoryLabel = PART3_CATEGORY_LABELS[item.category] || 'Nối câu (Matching 4x6)';
    const promptPreview = Array.isArray(item.prompts)
      ? item.prompts
          .slice(0, 2)
          .map((p) => p?.text || '')
          .filter(Boolean)
          .join(' / ')
      : '';
    return {
      title: item.title || categoryLabel,
      excerpt: truncateText(promptPreview || item.instruction || item.source),
    };
  }

  if (partKey === 'part4') {
    const firstBlankPrompt =
      item.type === 'short-answer' && Array.isArray(item.blanks) && item.blanks[0]?.prompt
        ? item.blanks[0].prompt
        : '';
    return {
      title: item.title || item.source || item.code,
      excerpt: truncateText(item.prompt || item.content || item.text || firstBlankPrompt),
    };
  }

  return {
    title: item.title || item.code || '',
    excerpt: '',
  };
}
