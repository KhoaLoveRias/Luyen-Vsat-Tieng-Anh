import { createElement } from 'react';

export const SUBJECT_HIGHLIGHT_CLASS = 'font-semibold text-blue-600 dark:text-blue-400';

export const SUBJECT_HIGHLIGHT_PHRASES = [
  'môn Giáo dục kinh tế và pháp luật',
  'môn Ngữ văn',
  'môn Tiếng Anh',
  'môn Toán học',
  'môn Vật lí',
  'môn Vật lý',
  'môn Hóa học',
  'môn Hoá học',
  'môn Sinh học',
  'môn Lịch sử',
  'môn Địa lí',
  'môn Địa lý',
  'môn Tin học',
  'Giáo dục kinh tế và pháp luật',
  'Ngữ văn',
  'Tiếng Anh',
  'Toán học',
  'Toán',
  'Vật lí',
  'Vật lý',
  'Hóa học',
  'Hoá học',
  'Hóa',
  'Hoá',
  'Sinh học',
  'Lịch sử',
  'Địa lí',
  'Địa lý',
  'Tin học',
  'môn Văn',
  'môn Anh',
  'môn Toán',
  'môn Lý',
  'môn Lí',
  'môn Hóa',
  'môn Hoá',
  'môn Sinh',
  'môn Sử',
  'môn Địa',
];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORTED_SUBJECT_PHRASES = [...SUBJECT_HIGHLIGHT_PHRASES].sort(
  (a, b) => b.length - a.length
);

const SUBJECT_HIGHLIGHT_REGEX = new RegExp(
  `(?<![\\p{L}\\p{M}\\p{N}])(?:${SORTED_SUBJECT_PHRASES.map(escapeRegExp).join('|')})(?![\\p{L}\\p{M}\\p{N}])`,
  'giu'
);

const HOA_COMPOUND_PREFIX_RE =
  /(?:chuẩn|tối\s+ưu|đồng\s+bộ|mã|số|tự\s+động|cá\s+nhân|hiện\s+đại|văn|chuyển)\s+$/iu;

const TOAN_COMPOUND_PREFIX_RE =
  /(?:thanh|tính|thuật|bài|dự|kế|kiểm)\s+$/iu;

function isFalsePositiveCompoundMatch(matchedText, prefixText) {
  if (matchedText === 'hóa' || matchedText === 'hoá') {
    return HOA_COMPOUND_PREFIX_RE.test(prefixText);
  }
  if (matchedText === 'toán') {
    return TOAN_COMPOUND_PREFIX_RE.test(prefixText);
  }
  return false;
}

/**
 * Split an update text string into plain and subject-highlighted segments without HTML injection.
 */
export function splitSubjectHighlightSegments(text) {
  const source = text == null ? '' : String(text);
  if (!source) return [];

  const segments = [];
  let lastIndex = 0;
  SUBJECT_HIGHLIGHT_REGEX.lastIndex = 0;

  let match;
  while ((match = SUBJECT_HIGHLIGHT_REGEX.exec(source)) !== null) {
    const matchedText = match[0];
    const start = match.index;
    const end = start + matchedText.length;
    const prefixText = source.slice(0, start);

    if (isFalsePositiveCompoundMatch(matchedText, prefixText)) {
      continue;
    }

    if (start > lastIndex) {
      const plainChunk = source.slice(lastIndex, start);
      if (segments.length > 0 && !segments[segments.length - 1].isSubject) {
        segments[segments.length - 1].text += plainChunk;
      } else {
        segments.push({ text: plainChunk, isSubject: false });
      }
    }

    segments.push({ text: matchedText, isSubject: true });
    lastIndex = end;
  }

  if (lastIndex < source.length) {
    const trailing = source.slice(lastIndex);
    if (segments.length > 0 && !segments[segments.length - 1].isSubject) {
      segments[segments.length - 1].text += trailing;
    } else {
      segments.push({ text: trailing, isSubject: false });
    }
  }

  return segments;
}

/**
 * Render an update highlight string into an array of safe React nodes, highlighting subject names.
 */
export function renderUpdateHighlightNodes(text) {
  const segments = splitSubjectHighlightSegments(text);
  return segments.map((segment, idx) => {
    if (!segment.isSubject) {
      return segment.text;
    }
    return createElement(
      'span',
      { key: `subj-${idx}`, className: SUBJECT_HIGHLIGHT_CLASS },
      segment.text
    );
  });
}
