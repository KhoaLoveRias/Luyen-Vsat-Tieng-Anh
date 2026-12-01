import fs from 'node:fs';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

export function naturalSortFileNames(names = []) {
  return [...names].sort((a, b) =>
    String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
  );
}

export function extractExamNumberFromFileName(fileName = '', fallbackIndex = 1) {
  const match =
    String(fileName).match(/(\d{1,4})(?=\.pdf$|$)/i) || String(fileName).match(/(\d{1,4})/);
  if (match) {
    return Number(match[1]);
  }
  return fallbackIndex;
}

const FOOTER_LINE_RE =
  /^(?:(?:Đề thi thử V-SAT|KỲ THI ĐÁNH GIÁ ĐẦU VÀO ĐẠI HỌC)[\s\S]*?)?(?:Page\s+\d+\s+of\s+\d+|Trang\s+\d+(?:\s*(?:\/|trên)\s*\d+)?|[-–—]{1,3}\s*HẾT\s*[-–—]{1,3}|[-–—]\s*\d+\s*[-–—])$/i;

const FULL_WIDTH_BREAK_RE =
  /^(?:PART\s*(?:I{1,3}|IV|[1-4])\b|PHẦN\s*(?:I{1,3}|IV|[1-4])\b|ANSWER\s+KEY\b|ĐÁP ÁN\b|HƯỚNG DẪN CHẤM\b|Question\s*(?:1[6-9]|20)\b.*Match\b|Câu\s*(?:1[6-9]|20)\b.*Ghép\b|For\s+questions?\s*\d+)/i;

const LEFT_TABLE_HEADER_RE =
  /^(?:Messages\s*\/\s*Notices\s*\/\s*Advertisements?|Thông tin|Questions(?:\s*\/\s*Statements\s*\(1[–-]4\))?|Sentence\s+beginnings(?:\s*\(1[–-]4\))?|Nội dung cần ghép(?:\s*\(1[–-]4\))?|Thao tác lập luận(?:\s*\(1[–-]4\))?|Tác phẩm văn học(?:\s*\(1[–-]4\))?|Câu văn mắc lỗi(?:\s*\(1[–-]4\))?|Cột\s*[A1])$/i;

const RIGHT_TABLE_HEADER_RE =
  /^(?:Statements|Options|Responses(?:\s*\(A[–-]F\))?|Possible\s+endings(?:\s*\(A[–-]F\))?|Các lựa chọn(?:\s*\(A[–-]F\))?|Đặc điểm nhận diện(?:\s*\(A[–-]F\))?|Giá trị tư tưởng tiêu biểu(?:\s*\(A[–-]F\))?|Nguyên nhân lỗi diễn đạt(?:\s*\(A[–-]F\))?|Cột\s*[B2])$/i;

const TF_HEADER_TOKEN_RE = /^(?:T|F|Đúng|Sai|Đ|S)$/i;

const TABLE_HEADER_TOKENS = new Set([
  'messages / notices / advertisements',
  'messages/notices/advertisements',
  'messages / notices / advertisement',
  'messages/notices/advertisement',
  'statements',
  't f',
  't | f',
  't',
  'f',
  'đúng sai',
  'đúng | sai',
  'đúng',
  'sai',
  'thông tin',
  'nhận định',
  'cột a',
  'cột b',
  'cột 1',
  'cột 2',
  'questions / statements (1–4)',
  'questions / statements (1-4)',
  'responses (a–f)',
  'responses (a-f)',
  'sentence beginnings',
  'sentence beginnings (1–4)',
  'sentence beginnings (1-4)',
  'possible endings',
  'possible endings (a–f)',
  'possible endings (a-f)',
  'nội dung cần ghép (1–4)',
  'nội dung cần ghép (1-4)',
  'các lựa chọn (a–f)',
  'các lựa chọn (a-f)',
  'thao tác lập luận (1–4)',
  'thao tác lập luận (1-4)',
  'đặc điểm nhận diện (a–f)',
  'đặc điểm nhận diện (a-f)',
  'tác phẩm văn học (1–4)',
  'tác phẩm văn học (1-4)',
  'giá trị tư tưởng tiêu biểu (a–f)',
  'giá trị tư tưởng tiêu biểu (a-f)',
  'câu văn mắc lỗi (1–4)',
  'câu văn mắc lỗi (1-4)',
  'nguyên nhân lỗi diễn đạt (a–f)',
  'nguyên nhân lỗi diễn đạt (a-f)',
  'questions',
  'options',
]);

const SOURCE_CITATION_RE = /^\((?:Trích|Theo|Adapted|Nguồn)\b/i;

function sanitizeExtractedFragment(str) {
  return String(str || '')
    .normalize('NFC')
    .replace(/\u0000/g, ' → ')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ');
}

function isFooterLineText(text) {
  const normalized = String(text || '').replace(/\t\|\t/g, ' ').replace(/\s+/g, ' ').trim();
  return FOOTER_LINE_RE.test(normalized);
}

function isPureTableHeaderLine(lineText) {
  const parts = String(lineText || '')
    .split('\t|\t')
    .map((p) => p.replace(/\s+/g, ' ').trim().toLowerCase())
    .filter(Boolean);
  if (parts.length === 0) return true;
  if (parts.every((p) => TABLE_HEADER_TOKENS.has(p))) {
    return true;
  }
  const combined = parts.join(' ');
  return TABLE_HEADER_TOKENS.has(combined);
}

function stripTrailingColumnHeaders(lineText) {
  return String(lineText || '')
    .replace(/(?:\t\|\t|\s+)(?:T(?:\t\|\t|\s+)F|Đúng(?:\t\|\t|\s+)Sai|Đ(?:\t\|\t|\s+)S)\s*$/i, '')
    .trimEnd();
}

function groupItemsIntoVisualRows(rawItems, yTolerance = 4.0) {
  const items = (rawItems || [])
    .map((it) => ({
      str: typeof it.x === 'number' ? it.str : sanitizeExtractedFragment(it.str || ''),
      x: typeof it.x === 'number' ? it.x : (it.transform?.[4] ?? 0),
      y: typeof it.y === 'number' ? it.y : (it.transform?.[5] ?? 0),
      w: typeof it.w === 'number' ? it.w : (it.width ?? 0),
    }))
    .filter((it) => it.str.trim().length > 0)
    .sort((a, b) => {
      if (Math.abs(b.y - a.y) > yTolerance) return b.y - a.y;
      return a.x - b.x;
    });

  const rows = [];
  let currentY = null;
  let currentRow = [];

  for (const item of items) {
    if (currentY === null || Math.abs(item.y - currentY) <= yTolerance) {
      currentRow.push(item);
      if (currentY === null) currentY = item.y;
    } else {
      currentRow.sort((a, b) => a.x - b.x);
      rows.push(currentRow);
      currentRow = [item];
      currentY = item.y;
    }
  }
  if (currentRow.length > 0) {
    currentRow.sort((a, b) => a.x - b.x);
    rows.push(currentRow);
  }
  return rows;
}

function joinRowItems(rowItems = []) {
  if (!rowItems || rowItems.length === 0) return '';
  let out = rowItems[0].str.trim();
  for (let i = 1; i < rowItems.length; i += 1) {
    const prev = rowItems[i - 1];
    const curr = rowItems[i];
    const prevEnd = prev.x + prev.w;
    const gap = curr.x - prevEnd;
    const text = curr.str.trim();
    if (!text) continue;
    if (gap > 1.0 || (out && !/\s$/.test(out) && !/^[.,;:!?)'"\]%]/.test(text))) {
      out = `${out} ${text}`;
    } else {
      out = `${out}${text}`;
    }
  }
  return out.replace(/[ \t]+/g, ' ').trim();
}

function detectTableHeaderRow(rowItems = []) {
  if (!rowItems || rowItems.length < 2) return null;

  let leftHeader = null;
  let rightHeader = null;
  let tfHeaderX = null;

  for (const it of rowItems) {
    const s = it.str.replace(/\s+/g, ' ').trim();
    if (!leftHeader && LEFT_TABLE_HEADER_RE.test(s)) {
      leftHeader = it;
    } else if (!rightHeader && RIGHT_TABLE_HEADER_RE.test(s)) {
      rightHeader = it;
    } else if (TF_HEADER_TOKEN_RE.test(s)) {
      if (tfHeaderX === null || it.x < tfHeaderX) {
        tfHeaderX = it.x;
      }
    }
  }

  if (leftHeader && rightHeader && rightHeader.x > leftHeader.x) {
    return {
      leftHeaderX: leftHeader.x,
      leftHeaderEnd: leftHeader.x + leftHeader.w,
      rightHeaderX: rightHeader.x,
      tfColumnX: tfHeaderX,
    };
  }
  return null;
}

function computeTableSplitX(blockRows, headerInfo) {
  const { leftHeaderX, leftHeaderEnd, rightHeaderX, tfColumnX } = headerInfo;
  const candidates = [];

  for (const row of blockRows) {
    for (const it of row) {
      const s = it.str.trim();
      if (!s) continue;
      if (tfColumnX !== null && it.x >= tfColumnX - 6 && TF_HEADER_TOKEN_RE.test(s)) {
        continue;
      }
      if (it.x >= leftHeaderX + 60 && it.x <= rightHeaderX + 20) {
        candidates.push(it.x);
      }
    }
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => a - b);
    // Find the leftmost cluster with at least 2 occurrences (or minimum candidate)
    let bestStart = candidates[0];
    let bestCount = 0;
    let currStart = candidates[0];
    let currCount = 1;
    for (let i = 1; i < candidates.length; i += 1) {
      if (candidates[i] - currStart <= 8) {
        currCount += 1;
      } else {
        if (currCount > bestCount && currStart >= leftHeaderX + 120) {
          bestCount = currCount;
          bestStart = currStart;
        }
        currStart = candidates[i];
        currCount = 1;
      }
    }
    if (currCount > bestCount && currStart >= leftHeaderX + 120) {
      bestStart = currStart;
    }
    return bestStart - 8;
  }

  return (leftHeaderEnd + rightHeaderX) / 2;
}

function emitTwoColumnTableBlock(blockRows, headerInfo) {
  const splitX = computeTableSplitX(blockRows, headerInfo);
  const tfColumnX = headerInfo.tfColumnX;

  const leftItems = [];
  const rightItems = [];

  for (const row of blockRows) {
    for (const it of row) {
      const s = it.str.trim();
      if (!s) continue;
      if (tfColumnX !== null && it.x >= tfColumnX - 6 && TF_HEADER_TOKEN_RE.test(s)) {
        continue;
      }
      if (it.x < splitX) {
        leftItems.push(it);
      } else {
        rightItems.push(it);
      }
    }
  }

  const leftRows = groupItemsIntoVisualRows(leftItems, 4.0)
    .map(joinRowItems)
    .filter((l) => l && !isFooterLineText(l) && !isPureTableHeaderLine(l));
  const rightRows = groupItemsIntoVisualRows(rightItems, 4.0)
    .map(joinRowItems)
    .filter((l) => l && !isFooterLineText(l) && !isPureTableHeaderLine(l));

  const maxLen = Math.max(leftRows.length, rightRows.length);
  const out = [];
  for (let i = 0; i < maxLen; i += 1) {
    const l = leftRows[i] || '';
    const r = rightRows[i] || '';
    if (l && r) {
      out.push(`${l}\t|\t${r}`);
    } else if (r) {
      out.push(`\t|\t${r}`);
    } else if (l) {
      out.push(l);
    }
  }
  return { lines: out, splitX };
}

function detectTableRightAnchor(visualLines) {
  const candidates = [];
  for (const lineItems of visualLines) {
    const rawPreview = joinRowItems(lineItems);
    if (!rawPreview || isFooterLineText(rawPreview)) continue;

    for (let i = 1; i < lineItems.length; i += 1) {
      const prev = lineItems[i - 1];
      const curr = lineItems[i];
      const prevEnd = prev.x + prev.w;
      const nextX = curr.x;
      const gap = nextX - prevEnd;
      if (gap >= 10 && nextX >= 220 && nextX <= 440) {
        candidates.push(nextX);
      }
    }
  }

  if (candidates.length < 3) return null;

  candidates.sort((a, b) => a - b);
  let bestCluster = [];
  let currentCluster = [candidates[0]];

  for (let i = 1; i < candidates.length; i += 1) {
    if (candidates[i] - currentCluster[0] <= 6) {
      currentCluster.push(candidates[i]);
    } else {
      if (currentCluster.length > bestCluster.length) {
        bestCluster = currentCluster;
      }
      currentCluster = [candidates[i]];
    }
  }
  if (currentCluster.length > bestCluster.length) {
    bestCluster = currentCluster;
  }

  if (bestCluster.length < 3) return null;
  const sum = bestCluster.reduce((acc, v) => acc + v, 0);
  return sum / bestCluster.length;
}

function formatFallbackRow(lineItems, tableRightX) {
  if (!lineItems || lineItems.length === 0) return '';

  const segments = [];
  let currentSeg = [lineItems[0]];

  for (let i = 1; i < lineItems.length; i += 1) {
    const prev = lineItems[i - 1];
    const curr = lineItems[i];
    const prevEnd = prev.x + prev.w;
    const nextX = curr.x;
    const gap = nextX - prevEnd;

    const isColumnSplit =
      gap > 35 ||
      (tableRightX !== null && gap >= 10 && Math.abs(nextX - tableRightX) <= 8);

    if (isColumnSplit) {
      segments.push(joinRowItems(currentSeg));
      currentSeg = [curr];
    } else {
      currentSeg.push(curr);
    }
  }

  const lastSeg = joinRowItems(currentSeg);
  if (lastSeg) segments.push(lastSeg);

  let joined = segments.filter(Boolean).join('\t|\t');
  if (!joined) return '';

  const firstX = lineItems[0].x;
  if (
    !joined.includes('\t|\t') &&
    tableRightX !== null &&
    Math.abs(firstX - tableRightX) <= 6 &&
    !SOURCE_CITATION_RE.test(joined) &&
    !isFooterLineText(joined)
  ) {
    joined = `\t|\t${joined}`;
  }

  return joined;
}

export async function extractTextFromPdfBuffer(arrayBufferOrUint8) {
  const data =
    arrayBufferOrUint8 instanceof Uint8Array
      ? arrayBufferOrUint8
      : new Uint8Array(arrayBufferOrUint8);

  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    verbosity: 0,
  });
  const pdf = await loadingTask.promise;
  const pageTexts = [];
  let carriedTableHeader = null;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    const visualRows = groupItemsIntoVisualRows(content.items || [], 4.0);
    const fallbackRightX = detectTableRightAnchor(visualRows);
    const lines = [];

    let i = 0;
    while (i < visualRows.length) {
      const row = visualRows[i];
      const headerInfo = detectTableHeaderRow(row);

      if (headerInfo) {
        // Collect all rows belonging to this 2-column table block
        const blockRows = [];
        i += 1;
        while (i < visualRows.length) {
          const nextRow = visualRows[i];
          if (detectTableHeaderRow(nextRow)) break;
          const rowText = joinRowItems(nextRow);
          if (isFooterLineText(rowText)) {
            i += 1;
            continue;
          }
          if (FULL_WIDTH_BREAK_RE.test(rowText)) break;
          blockRows.push(nextRow);
          i += 1;
        }
        const emitted = emitTwoColumnTableBlock(blockRows, headerInfo);
        lines.push(...emitted.lines);
        carriedTableHeader = headerInfo;
        continue;
      }

      const rowPreview = joinRowItems(row);
      if (!rowPreview || isFooterLineText(rowPreview)) {
        i += 1;
        continue;
      }

      if (FULL_WIDTH_BREAK_RE.test(rowPreview)) {
        carriedTableHeader = null;
      }

      // If a table from the previous page continues immediately at the top of this page without repeating header
      if (
        carriedTableHeader &&
        i === 0 &&
        /^(?:[A-F1-4]\s*[.)]|Messages|\t|\|)/.test(rowPreview)
      ) {
        const blockRows = [];
        while (i < visualRows.length) {
          const nextRow = visualRows[i];
          if (detectTableHeaderRow(nextRow)) break;
          const nextText = joinRowItems(nextRow);
          if (isFooterLineText(nextText)) {
            i += 1;
            continue;
          }
          if (FULL_WIDTH_BREAK_RE.test(nextText)) break;
          blockRows.push(nextRow);
          i += 1;
        }
        const emitted = emitTwoColumnTableBlock(blockRows, carriedTableHeader);
        lines.push(...emitted.lines);
        continue;
      }

      carriedTableHeader = null;
      if (isPureTableHeaderLine(rowPreview)) {
        i += 1;
        continue;
      }

      let formatted = formatFallbackRow(row, fallbackRightX);
      if (!formatted || isFooterLineText(formatted) || isPureTableHeaderLine(formatted)) {
        i += 1;
        continue;
      }

      formatted = stripTrailingColumnHeaders(formatted);
      if (formatted && !isPureTableHeaderLine(formatted)) {
        lines.push(formatted);
      }
      i += 1;
    }

    pageTexts.push(lines.join('\n'));
  }

  return pageTexts.join('\n\n').normalize('NFC');
}

export async function extractTextFromPdfFile(filePath) {
  const buf = fs.readFileSync(filePath);
  return extractTextFromPdfBuffer(new Uint8Array(buf));
}
