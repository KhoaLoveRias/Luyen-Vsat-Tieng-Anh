import vsatBank from '../data/vsatBank.json';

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
  cause_effect: 'Nguyên nhân – Kết quả',
  inversion_conditional: 'Đảo ngữ & Điều kiện',
  relative_clause: 'Mệnh đề quan hệ',
  cleft_sentence: 'Câu chẻ nhấn mạnh',
};

const BY_CODE = new Map();
const CODE_BY_ID = new Map();

for (const partKey of SOLO_PART_KEYS) {
  const list = Array.isArray(vsatBank[partKey]) ? vsatBank[partKey] : [];
  list.forEach((item, index) => {
    if (!item?.code) return;
    const normalized = String(item.code).trim().toLowerCase();
    BY_CODE.set(normalized, {
      code: item.code,
      partKey,
      partLabel: PART_LABEL_BY_KEY[partKey],
      index,
      item,
    });
    if (item.id) {
      CODE_BY_ID.set(item.id, item.code);
    }
  });
}

export function normalizeExerciseCode(rawCode) {
  if (rawCode === null || rawCode === undefined) return '';
  return String(rawCode)
    .trim()
    .toLowerCase()
    .replace(/^#+/, '')
    .replace(/[\s_-]+/g, '');
}

export function findExerciseByCode(rawCode) {
  const code = normalizeExerciseCode(rawCode);
  if (!code) return null;
  return BY_CODE.get(code) || null;
}

export function getCodeByLegacyId(id) {
  if (!id) return null;
  return CODE_BY_ID.get(id) || null;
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
      excerpt: truncateText(item.text),
    };
  }

  if (partKey === 'part2') {
    const firstParagraphs = Array.isArray(item.paragraphs)
      ? item.paragraphs.map((p) => p?.text || '').join(' ')
      : '';
    return {
      title: item.title || item.source || item.code,
      excerpt: truncateText(firstParagraphs),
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
    return {
      title: item.title || item.source || item.code,
      excerpt: truncateText(item.text),
    };
  }

  return {
    title: item.title || item.code || '',
    excerpt: '',
  };
}
