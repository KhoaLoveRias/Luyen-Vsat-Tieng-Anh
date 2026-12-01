const PAGE_FOOTER_RE =
  /^\s*(?:(?:Đề thi thử V-SAT|KỲ THI ĐÁNH GIÁ ĐẦU VÀO ĐẠI HỌC)[^\n]*?)?(?:Page\s+\d+\s+of\s+\d+|Trang\s+\d+(?:\s*(?:\/|trên)\s*\d+)?|[-–—]{1,3}\s*HẾT\s*[-–—]{1,3}|[-–—]\s*\d+\s*[-–—])\s*$/gim;

const PURE_TABLE_HEADER_LINE_RE =
  /^\s*(?:Messages\s*\/\s*Notices\s*\/\s*Advertisements?(?:\s*(?:\t\|\t|\|)\s*Statements(?:\s*(?:\t\|\t|\|)\s*T\s*(?:\t\|\t|\s+|\|)\s*F)?)?|Statements(?:\s*(?:\t\|\t|\|)\s*T\s*(?:\t\|\t|\s+|\|)\s*F)?|Questions(?:\s*(?:\t\|\t|\|)\s*Options)?|Sentence\s+beginnings(?:\s*(?:\t\|\t|\|)\s*Possible\s+endings)?|Thông tin(?:\s*(?:\t\|\t|\|)\s*Đúng\s*(?:\t\|\t|\s+|\|)\s*Sai)?|Đúng\s*(?:\t\|\t|\s+|\|)\s*Sai|T\s*(?:\t\|\t|\s+|\|)\s*F)\s*$/gim;

export function normalizeDashes(str = '') {
  return String(str || '').replace(/[–—−]/g, '-');
}

export function sanitizePdfText(rawText = '') {
  return String(rawText || '')
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/([1-4])\s*\u0000\s*([A-F])\b/gi, '$1 → $2')
    .replace(/\u0000/g, ' → ')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(PAGE_FOOTER_RE, '')
    .replace(PURE_TABLE_HEADER_LINE_RE, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function stripTrailingSectionHeaders(text = '') {
  return String(text || '')
    .replace(
      /(?:^|\n)\s*(?:PART\s*(?:I{1,3}|IV|[1-4])\b|PHẦN\s*(?:I{1,3}|IV|[1-4])\b|IV\.?\s*RUBRIC\b|RUBRIC\s*CHẤM\s*ĐIỂM\b)[\s\S]*$/im,
      ''
    )
    .trim();
}

export function stripInlineAnswerKeyPipeJunk(text = '') {
  return String(text || '')
    .replace(
      /(?:^|\s)\|\s*[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b(?:\s*\|\s*[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b)*/gi,
      ' '
    )
    .replace(
      /^\s*[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b(?:\s*(?:\||;)\s*[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b)+\s*/gi,
      ''
    )
    .replace(/(?:\t\|\t|\s+)(?:T(?:\t\|\t|\s+|\|)F|Đúng(?:\t\|\t|\s+|\|)Sai)\s*$/gim, '')
    .replace(/\t\|\t/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function normalizeWhitespace(str = '') {
  return String(str || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function normalizeMultilineText(str = '') {
  const lines = String(str || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean);

  if (lines.length === 0) return '';

  const merged = [];
  for (const line of lines) {
    const isBulletOrHeading = /^(?:[-•*–]|(?:Question|Câu|Q)\s*\d+\b|Ý\s*[1-4]\b|[1-4]\s*(?:[-–—→>]|\s)+\s*[A-F]\s*:|[a-dA-D1-4][).:]|\d+\.)\s*/i.test(line);
    if (merged.length === 0) {
      merged.push(line);
    } else if (isBulletOrHeading) {
      merged.push(line);
    } else {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${line}`;
    }
  }

  return merged.join('\n').trim();
}

export function normalizeTfAnswer(raw) {
  if (raw === null || raw === undefined) return null;
  const val = String(raw).trim().toLowerCase();
  if (val === 'true' || val === 't' || val === 'đúng' || val === 'đ') return 'TRUE';
  if (val === 'false' || val === 'f' || val === 'sai' || val === 's') return 'FALSE';
  return null;
}

export function splitQuestionChunks(sectionText = '') {
  const chunks = {};
  const ordered = [];
  const text = String(sectionText || '');
  const regex = /(?:^|\n)\s*(?:Question|Câu|Q)\s*(\d{1,2})\b[.:]?\s*/gi;
  const matches = [...text.matchAll(regex)];
  for (let i = 0; i < matches.length; i += 1) {
    const qNum = Number(matches[i][1]);
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const body = text.slice(start, end).trim();
    if (!chunks[qNum]) {
      chunks[qNum] = body;
      ordered.push({ number: qNum, body });
    }
  }
  return { chunks, ordered };
}
