import fs from 'node:fs';
import path from 'node:path';
import { naturalSortFileNames } from '../examSchema.mjs';

const PAGE_MARKER_RE = /^(?:trang\s*\d+(?:\s*\/\s*\d+)?|page\s*\d+(?:\s*(?:of|\/)\s*\d+)?|[-–—]\s*\d+\s*[-–—]|\d+\s*\/\s*\d+)$/i;

const ITEM_START_RE = /^(?:(?:mục|muc|item)\s+(\d+)|#(\d+)|(\d{1,4}))(?:\s*[.):\-–—]\s*|\s+)(.*)$/i;

const LABEL_DEFINITIONS = [
  {
    field: 'term',
    labels: [
      'từ vựng',
      'tu vung',
      'thuật ngữ',
      'thuat ngu',
      'dẫn chứng',
      'dan chung',
      'nhận định',
      'nhan dinh',
      'cụm từ',
      'cum tu',
      'từ',
      'tu',
      'mục',
      'muc',
      'term',
      'word',
      'phrase',
      'title',
    ],
  },
  {
    field: 'badge',
    labels: [
      'nhóm kiến thức',
      'nhom kien thuc',
      'từ loại',
      'tu loai',
      'phân loại',
      'phan loai',
      'chủ đề',
      'chu de',
      'loại',
      'loai',
      'nhóm',
      'nhom',
      'category',
      'badge',
      'type',
      'pos',
      'tag',
    ],
  },
  {
    field: 'phonetic',
    labels: [
      'phiên âm',
      'phien am',
      'cách đọc',
      'cach doc',
      'tác giả',
      'tac gia',
      'lĩnh vực',
      'linh vuc',
      'ngữ cảnh',
      'ngu canh',
      'nguồn',
      'nguon',
      'phonetic',
      'author',
      'context',
      'source',
      'ipa',
    ],
  },
  {
    field: 'meaning',
    labels: [
      'nội dung cốt lõi',
      'noi dung cot loi',
      'giải nghĩa',
      'giai nghia',
      'giải thích',
      'giai thich',
      'định nghĩa',
      'dinh nghia',
      'nội dung',
      'noi dung',
      'ý nghĩa',
      'y nghia',
      'nghĩa',
      'nghia',
      'definition',
      'meaning',
      'content',
    ],
  },
  {
    field: 'usage',
    labels: [
      'cách vận dụng',
      'cach van dung',
      'cụm từ đi kèm',
      'cum tu di kem',
      'cách dùng',
      'cach dung',
      'vận dụng',
      'van dung',
      'cấu trúc',
      'cau truc',
      'collocations',
      'collocation',
      'ghi chú',
      'ghi chu',
      'lưu ý',
      'luu y',
      'usage',
      'note',
    ],
  },
  {
    field: 'example',
    labels: [
      'dẫn chứng mẫu',
      'dan chung mau',
      'câu ví dụ',
      'cau vi du',
      'minh họa',
      'minh hoa',
      'đoạn mẫu',
      'doan mau',
      'ví dụ',
      'vi du',
      'examples',
      'example',
      'sample',
      'e.g.',
      'eg',
    ],
  },
];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALL_LABEL_ENTRIES = LABEL_DEFINITIONS.flatMap((def) =>
  def.labels.map((label) => ({ field: def.field, label }))
).sort((a, b) => b.label.length - a.label.length);

const LABEL_PATTERN = ALL_LABEL_ENTRIES.map((e) => escapeRegExp(e.label)).join('|');
const LABEL_LINE_RE = new RegExp(`^(${LABEL_PATTERN})\\s*[:：]\\s*(.*)$`, 'i');

function resolveLabelField(rawLabel, currentItem) {
  const normalized = rawLabel.trim().toLowerCase();
  // "Cấu trúc" can act as `term` if item has no term yet, or `usage` if term is already set
  if (normalized === 'cấu trúc' || normalized === 'cau truc') {
    return currentItem && currentItem.term ? 'usage' : 'term';
  }
  const matched = ALL_LABEL_ENTRIES.find((entry) => entry.label === normalized);
  return matched ? matched.field : null;
}

function parseInlineHeader(restText) {
  let working = String(restText || '').trim();
  if (!working) return {};

  let phonetic = '';
  let badge = '';

  // Extract inline IPA like /ɪˈmɪʃ.ən/
  const ipaMatch = working.match(/(\/[^/\n]{2,60}\/)/);
  if (ipaMatch) {
    phonetic = ipaMatch[1].trim();
    working = working.replace(ipaMatch[0], ' ').replace(/\s+/g, ' ').trim();
  }

  // Extract inline badge like (v), (n), (adj), [Thuật ngữ]
  const parenMatch = working.match(/^\s*([^()[\]]+?)\s*(?:\(([^()]{1,30})\)|\[([^\[\]]{1,30})\])\s*(.*)$/);
  if (parenMatch) {
    const before = parenMatch[1].trim();
    const tag = (parenMatch[2] || parenMatch[3] || '').trim();
    const after = parenMatch[4].trim();
    if (tag) {
      badge = tag;
      working = [before, after].filter(Boolean).join(' ').trim();
    }
  }

  return {
    term: working,
    badge,
    phonetic,
  };
}

function appendFieldValue(item, field, lineText) {
  const cleaned = String(lineText || '').trim();
  if (!cleaned) return;
  if (!item[field]) {
    item[field] = cleaned;
    return;
  }
  const isBullet = /^[-•*–]\s+/.test(cleaned);
  item[field] = isBullet ? `${item[field]}\n${cleaned}` : `${item[field]} ${cleaned}`;
}

function finalizeItem(rawItem, prefix, seq) {
  if (!rawItem) return null;
  const term = String(rawItem.term || '').trim();
  if (!term) return null;

  const badge = String(rawItem.badge || '').trim();
  const phonetic = String(rawItem.phonetic || '').trim();
  const meaning = String(rawItem.meaning || '').trim();
  const usage = String(rawItem.usage || '').trim();
  const example = String(rawItem.example || '').trim();

  const item = {
    id: `dt-${prefix}-${String(seq).padStart(3, '0')}`,
    term,
  };
  if (badge) item.badge = badge;
  if (phonetic) item.phonetic = phonetic;
  item.meaning = meaning;
  if (usage) item.usage = usage;
  if (example) item.example = example;

  return item;
}

export function parseDailyTasksFromText(rawText = '', { prefix = 'item', startIndex = 1 } = {}) {
  const normalizedPrefix = String(prefix || 'item')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '') || 'item';

  const lines = String(rawText || '')
    .replace(/\r\n?/g, '\n')
    .split('\n');

  const items = [];
  let current = null;
  let currentField = null;
  let seq = Number.isFinite(Number(startIndex)) && Number(startIndex) > 0 ? Number(startIndex) : 1;

  const flushCurrent = () => {
    const finalized = finalizeItem(current, normalizedPrefix, seq);
    if (finalized) {
      items.push(finalized);
      seq += 1;
    }
    current = null;
    currentField = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (PAGE_MARKER_RE.test(line)) continue;

    // 1. Check numbered item start: "1. ...", "Mục 1: ...", "Item 1: ..."
    const startMatch = line.match(ITEM_START_RE);
    if (startMatch) {
      const rest = (startMatch[4] || '').trim();
      const hasNumberedPrefix = Boolean(startMatch[1] || startMatch[2] || startMatch[3]);
      if (hasNumberedPrefix) {
        flushCurrent();
        current = { term: '', badge: '', phonetic: '', meaning: '', usage: '', example: '' };
        currentField = null;

        if (rest) {
          const restLabelMatch = rest.match(LABEL_LINE_RE);
          if (restLabelMatch) {
            const field = resolveLabelField(restLabelMatch[1], current);
            if (field) {
              currentField = field;
              appendFieldValue(current, field, restLabelMatch[2]);
            }
          } else {
            const inline = parseInlineHeader(rest);
            if (inline.term) current.term = inline.term;
            if (inline.badge) current.badge = inline.badge;
            if (inline.phonetic) current.phonetic = inline.phonetic;
            currentField = 'term';
          }
        }
        continue;
      }
    }

    // 2. Check explicit field label: "Từ: ...", "Nghĩa: ...", etc.
    const labelMatch = line.match(LABEL_LINE_RE);
    if (labelMatch) {
      const field = resolveLabelField(labelMatch[1], current);
      if (field) {
        if (!current) {
          current = { term: '', badge: '', phonetic: '', meaning: '', usage: '', example: '' };
        } else if (field === 'term' && current.term) {
          // Unnumbered items separated by "Từ:" / "Term:"
          flushCurrent();
          current = { term: '', badge: '', phonetic: '', meaning: '', usage: '', example: '' };
        }
        currentField = field;
        appendFieldValue(current, field, labelMatch[2]);
        continue;
      }
    }

    // 3. Multi-line continuation for the active field
    if (current && currentField) {
      appendFieldValue(current, currentField, line);
    }
  }

  flushCurrent();
  return items;
}

export async function parseDailyTasksForSubjectDir(subjectDir, { subjectId = '', prefix = '' } = {}) {
  if (!subjectDir || !fs.existsSync(subjectDir)) {
    return { sourceCount: 0, items: [] };
  }

  const entries = fs.readdirSync(subjectDir);
  const jsonFiles = naturalSortFileNames(entries.filter((name) => /\.json$/i.test(name)));
  const pdfFiles = naturalSortFileNames(entries.filter((name) => /\.pdf$/i.test(name)));

  if (jsonFiles.length === 0 && pdfFiles.length === 0) {
    return { sourceCount: 0, items: [] };
  }

  const normalizedPrefix = String(prefix || subjectId || 'item')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '') || 'item';

  const allItems = [];
  for (const fileName of jsonFiles) {
    const filePath = path.join(subjectDir, fileName);
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
      for (const item of list) {
        if (item && typeof item === 'object' && item.term) {
          allItems.push({
            id: item.id || `dt-${normalizedPrefix}-${String(allItems.length + 1).padStart(3, '0')}`,
            ...item,
          });
        }
      }
    } catch (err) {
      console.warn(
        `[sync-daily-tasks] Failed to parse JSON ${path.basename(subjectDir)}/${fileName}:`,
        err?.message || err
      );
    }
  }

  if (pdfFiles.length > 0) {
    const { extractTextFromPdfFile } = await import('../legacy/parsers/pdfTextExtractor.mjs');
    for (const fileName of pdfFiles) {
      const filePath = path.join(subjectDir, fileName);
      try {
        const rawText = await extractTextFromPdfFile(filePath);
        const parsed = parseDailyTasksFromText(rawText, {
          prefix: normalizedPrefix,
          startIndex: allItems.length + 1,
        });
        allItems.push(...parsed);
      } catch (err) {
        console.warn(
          `[sync-daily-tasks] Failed to parse ${path.basename(subjectDir)}/${fileName}:`,
          err?.message || err
        );
      }
    }
  }

  return {
    sourceCount: jsonFiles.length + pdfFiles.length,
    items: allItems,
  };
}
