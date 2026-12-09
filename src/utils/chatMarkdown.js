import katex from 'katex';
import 'katex/contrib/mhchem';
import { parseMathSegments } from './mathParser.js';

export const TABLE_BR_TOKEN = '\uE001BR\uE001';

const CODE_BLOCK_RE = /```[\s\S]*?```/g;
const INLINE_CODE_RE = /`[^`\n]+`/g;
const TABLE_ROW_LINE_RE = /^\s*\|.*\|\s*$/;
const TABLE_SEPARATOR_ROW_RE =
  /^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/;

export function renderKatexToHtml(latex, displayMode = false) {
  try {
    return katex.renderToString(String(latex || ''), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return null;
  }
}

export function isWideInlineMath(latex = '') {
  const src = String(latex || '');
  return (
    /\\begin\{/.test(src) ||
    (/\\ce\{/.test(src) &&
      (src.includes('->') || src.includes('<=>') || src.length > 35))
  );
}

function readBraceGroup(str, startIdx) {
  let idx = startIdx;
  while (idx < str.length && str[idx] === ' ') {
    idx += 1;
  }
  if (idx >= str.length || str[idx] !== '{') return -1;

  let depth = 0;
  while (idx < str.length) {
    const ch = str[idx];
    if (ch === '\\' && idx + 1 < str.length) {
      idx += 2;
      continue;
    }
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return idx + 1;
      }
    }
    idx += 1;
  }
  return -1;
}

function wrapBareLatexInPlainText(text) {
  if (!text || (!text.includes('\\frac') && !text.includes('\\dfrac') && !text.includes('\\tfrac') && !text.includes('\\ce'))) {
    return text;
  }

  let out = '';
  let i = 0;
  const len = text.length;

  while (i < len) {
    if (text[i] === '\\') {
      const rest = text.slice(i);
      const cmdMatch = rest.match(/^\\(ce|dfrac|tfrac|frac)(?=[\s{])/);
      if (cmdMatch) {
        const cmdName = cmdMatch[1];
        const argStart = i + cmdMatch[0].length;
        const firstEnd = readBraceGroup(text, argStart);
        if (firstEnd !== -1) {
          if (cmdName === 'ce') {
            out += `$${text.slice(i, firstEnd)}$`;
            i = firstEnd;
            continue;
          }
          const secondEnd = readBraceGroup(text, firstEnd);
          if (secondEnd !== -1) {
            out += `$${text.slice(i, secondEnd)}$`;
            i = secondEnd;
            continue;
          }
        }
      }
    }
    out += text[i];
    i += 1;
  }

  return out;
}

function wrapBareLatexCommands(text) {
  if (!text || (!text.includes('\\frac') && !text.includes('\\dfrac') && !text.includes('\\tfrac') && !text.includes('\\ce'))) {
    return text;
  }

  const segments = parseMathSegments(text);
  return segments
    .map((seg) => {
      if (seg.type === 'display') return `$$${seg.content}$$`;
      if (seg.type === 'inline') return `$${seg.content}$`;
      return wrapBareLatexInPlainText(seg.content);
    })
    .join('');
}

function normalizeNonTableChunk(chunk) {
  let out = chunk;

  // Convert \[ ... \] (including multi-line or double-escaped \\[ ... \\]) to display $$ ... $$
  out = out.replace(/\\{1,2}\[([\s\S]*?)\\{1,2}\]/g, (_, inner) => {
    const cleaned = String(inner || '').trim();
    if (!cleaned) return '';
    return `\n$$\n${cleaned}\n$$\n`;
  });

  // Convert \( ... \) (including double-escaped \\( ... \\)) to inline $ ... $
  out = out.replace(/\\{1,2}\(([\s\S]*?)\\{1,2}\)/g, (_, inner) => {
    const cleaned = String(inner || '')
      .replace(/\s*\n+\s*/g, ' ')
      .trim();
    if (!cleaned) return '';
    return `$${cleaned}$`;
  });

  // Convert raw HTML breaks & simple inline tags
  out = out.replace(/<br\s*\/?>/gi, '\n');
  out = out.replace(/<\/?(?:b|strong)>/gi, '**');
  out = out.replace(/<\/?(?:i|em)>/gi, '*');
  out = out.replace(/<\/?(?:div|p|section|article)\b[^>]*>/gi, '\n');

  return out;
}

function normalizeTableRowLine(line) {
  let out = line;
  out = out.replace(/<br\s*\/?>/gi, TABLE_BR_TOKEN);
  out = out.replace(/\\{1,2}\[([\s\S]*?)\\{1,2}\]/g, (_, inner) => {
    const cleaned = String(inner || '')
      .replace(/\s*\n+\s*/g, ' ')
      .trim();
    return cleaned ? `$${cleaned}$` : '';
  });
  out = out.replace(/\\{1,2}\(([\s\S]*?)\\{1,2}\)/g, (_, inner) => {
    const cleaned = String(inner || '')
      .replace(/\s*\n+\s*/g, ' ')
      .trim();
    return cleaned ? `$${cleaned}$` : '';
  });
  out = out.replace(/<\/?(?:b|strong)>/gi, '**');
  out = out.replace(/<\/?(?:i|em)>/gi, '*');
  return out;
}

export function normalizeChatMarkdown(rawText) {
  if (rawText === null || rawText === undefined) return '';
  let str = String(rawText).replace(/\r\n?/g, '\n');

  // Protect code blocks and inline code spans before math/HTML normalization
  const protectedCodes = [];
  const protect = (match) => {
    const token = `\uE000CODE_${protectedCodes.length}\uE000`;
    protectedCodes.push(match);
    return token;
  };

  str = str.replace(CODE_BLOCK_RE, protect);
  str = str.replace(INLINE_CODE_RE, protect);

  // Process table lines vs regular text chunks separately so table rows stay single-line
  const lines = str.split('\n');
  const outputChunks = [];
  let regularBuffer = [];

  const flushRegular = () => {
    if (regularBuffer.length === 0) return;
    outputChunks.push(normalizeNonTableChunk(regularBuffer.join('\n')));
    regularBuffer = [];
  };

  for (const line of lines) {
    if (TABLE_ROW_LINE_RE.test(line)) {
      flushRegular();
      outputChunks.push(normalizeTableRowLine(line));
    } else {
      regularBuffer.push(line);
    }
  }
  flushRegular();

  str = outputChunks.join('\n');
  str = wrapBareLatexCommands(str);
  str = str.replace(/\n{3,}/g, '\n\n');

  // Restore protected code snippets
  str = str.replace(/\uE000CODE_(\d+)\uE000/g, (_, idx) => protectedCodes[Number(idx)] ?? '');
  return str;
}

function expandSentinelsInText(text, codeTokens, mathTokens) {
  const parts = String(text || '').split(/(\uE002(?:CODE|MATH)_\d+\uE002)/g);
  const nodes = [];

  for (const part of parts) {
    if (!part) continue;
    const codeMatch = part.match(/^\uE002CODE_(\d+)\uE002$/);
    if (codeMatch) {
      nodes.push({ type: 'code', content: codeTokens[Number(codeMatch[1])] ?? '' });
      continue;
    }
    const mathMatch = part.match(/^\uE002MATH_(\d+)\uE002$/);
    if (mathMatch) {
      const m = mathTokens[Number(mathMatch[1])];
      if (m) {
        nodes.push({
          type: m.type === 'display' ? 'math-display' : 'math-inline',
          content: m.content,
        });
      }
      continue;
    }
    nodes.push({ type: 'text', content: part });
  }

  return nodes;
}

function parseEmphasisWithSentinels(str, codeTokens, mathTokens) {
  const nodes = [];
  const emphasisRe =
    /(\*\*[^\n]+?\*\*|(?<!\*)\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\*))/g;
  let lastIndex = 0;
  let match;

  while ((match = emphasisRe.exec(str)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        ...expandSentinelsInText(str.slice(lastIndex, match.index), codeTokens, mathTokens)
      );
    }

    const full = match[0];
    if (full.startsWith('**') && full.endsWith('**') && full.length > 4) {
      const inner = full.slice(2, -2);
      nodes.push({
        type: 'bold',
        children: parseEmphasisWithSentinels(inner, codeTokens, mathTokens),
      });
    } else if (full.startsWith('*') && full.endsWith('*') && full.length > 2) {
      const inner = full.slice(1, -1);
      nodes.push({
        type: 'italic',
        children: expandSentinelsInText(inner, codeTokens, mathTokens),
      });
    } else {
      nodes.push(...expandSentinelsInText(full, codeTokens, mathTokens));
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < str.length) {
    nodes.push(...expandSentinelsInText(str.slice(lastIndex), codeTokens, mathTokens));
  }

  return nodes;
}

export function parseInlineTokens(text) {
  if (text === null || text === undefined) return [];
  const raw = String(text);
  if (!raw) return [];

  // 1. Protect inline code spans
  const codeTokens = [];
  const withCodeSentinels = raw.replace(/`([^`\n]+)`/g, (_, codeContent) => {
    const token = `\uE002CODE_${codeTokens.length}\uE002`;
    codeTokens.push(codeContent);
    return token;
  });

  // 2. Protect math segments via currency-safe parseMathSegments
  const mathTokens = [];
  const segments = parseMathSegments(withCodeSentinels);
  const withAllSentinels = segments
    .map((seg) => {
      if (seg.type === 'text') return seg.content;
      const token = `\uE002MATH_${mathTokens.length}\uE002`;
      mathTokens.push({ type: seg.type, content: seg.content });
      return token;
    })
    .join('');

  // 3. Parse bold / italic around sentinels and expand
  return parseEmphasisWithSentinels(withAllSentinels, codeTokens, mathTokens);
}

function splitTableRow(line) {
  let trimmed = String(line || '').trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);

  const cells = [];
  let buf = '';
  let inMath = false;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === '\\' && i + 1 < trimmed.length) {
      buf += ch + trimmed[i + 1];
      i += 1;
      continue;
    }
    if (ch === '$') {
      inMath = !inMath;
      buf += ch;
      continue;
    }
    if (ch === '|' && !inMath) {
      cells.push(buf.trim().split(TABLE_BR_TOKEN).map((part) => part.trim()));
      buf = '';
      continue;
    }
    buf += ch;
  }
  cells.push(buf.trim().split(TABLE_BR_TOKEN).map((part) => part.trim()));
  return cells;
}

function isBlockStartAt(lines, idx) {
  const line = lines[idx];
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('```')) return true;
  if (trimmed.startsWith('$$')) return true;
  if (/^(?:---|\*\*\*|___)\s*$/.test(trimmed)) return true;
  if (/^#{1,4}\s+/.test(trimmed)) return true;
  if (/^>\s?/.test(trimmed)) return true;
  if (/^[-*•]\s+/.test(trimmed)) return true;
  if (/^\d+[.)]\s+/.test(trimmed)) return true;
  if (
    idx + 1 < lines.length &&
    line.includes('|') &&
    TABLE_SEPARATOR_ROW_RE.test(lines[idx + 1])
  ) {
    return true;
  }
  return false;
}

function parseLinesToBlocks(lines) {
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'code-block', lang, content: codeLines.join('\n') });
      continue;
    }

    // Display math block ($$...$$)
    if (trimmed.startsWith('$$')) {
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        blocks.push({ type: 'math-block', content: trimmed.slice(2, -2).trim() });
        i += 1;
        continue;
      }
      const mathLines = [];
      const firstLineRest = trimmed.slice(2).trim();
      if (firstLineRest) mathLines.push(firstLineRest);
      i += 1;
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (cur === '$$') {
          i += 1;
          break;
        }
        if (cur.endsWith('$$')) {
          const lastPart = cur.slice(0, -2).trim();
          if (lastPart) mathLines.push(lastPart);
          i += 1;
          break;
        }
        mathLines.push(lines[i]);
        i += 1;
      }
      const content = mathLines.join('\n').trim();
      if (content) {
        blocks.push({ type: 'math-block', content });
      }
      continue;
    }

    // Horizontal rule
    if (/^(?:---|\*\*\*|___)\s*$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(trimmed)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      blocks.push({
        type: 'blockquote',
        blocks: parseLinesToBlocks(quoteLines),
      });
      continue;
    }

    // Markdown table
    if (
      i + 1 < lines.length &&
      line.includes('|') &&
      TABLE_SEPARATOR_ROW_RE.test(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length) {
        const rowLine = lines[i];
        const rowTrimmed = rowLine.trim();
        if (!rowTrimmed || !rowLine.includes('|')) break;
        rows.push(splitTableRow(rowLine));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length) {
        const curTrim = lines[i].trim();
        const m = curTrim.match(/^[-*•]\s+(.+)$/);
        if (!m) break;
        items.push(m[1]);
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length) {
        const curTrim = lines[i].trim();
        const m = curTrim.match(/^(\d+[.)])\s+(.+)$/);
        if (!m) break;
        items.push({ marker: m[1], text: m[2] });
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (preserve line breaks inside consecutive paragraph lines)
    const paraLines = [];
    while (i < lines.length && !isBlockStartAt(lines, i)) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: paraLines });
    } else {
      i += 1;
    }
  }

  return blocks;
}

export function parseChatBlocks(rawText) {
  const normalized = normalizeChatMarkdown(rawText);
  if (!normalized.trim()) return [];
  return parseLinesToBlocks(normalized.split('\n'));
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderTokensToHtml(tokens) {
  return tokens
    .map((tok) => {
      if (tok.type === 'text') return escapeHtml(tok.content);
      if (tok.type === 'code') return `<code>${escapeHtml(tok.content)}</code>`;
      if (tok.type === 'bold') return `<strong>${renderTokensToHtml(tok.children)}</strong>`;
      if (tok.type === 'italic') return `<em>${renderTokensToHtml(tok.children)}</em>`;
      if (tok.type === 'math-display') {
        const html = renderKatexToHtml(tok.content, true);
        return html
          ? `<span class="chat-math-display">${html}</span>`
          : escapeHtml(`$$${tok.content}$$`);
      }
      if (tok.type === 'math-inline') {
        const html = renderKatexToHtml(tok.content, false);
        return html ? `<span class="math-inline">${html}</span>` : escapeHtml(`$${tok.content}$`);
      }
      return '';
    })
    .join('');
}

function renderBlocksToHtml(blocks) {
  return blocks
    .map((block) => {
      if (block.type === 'code-block') {
        return `<pre><code>${escapeHtml(block.content)}</code></pre>`;
      }
      if (block.type === 'math-block') {
        const html = renderKatexToHtml(block.content, true);
        return html
          ? `<div class="chat-math-display">${html}</div>`
          : `<p>${escapeHtml(`$$${block.content}$$`)}</p>`;
      }
      if (block.type === 'hr') return '<hr />';
      if (block.type === 'heading') {
        const tag = `h${Math.min(4, Math.max(1, block.level))}`;
        return `<${tag}>${renderTokensToHtml(parseInlineTokens(block.text))}</${tag}>`;
      }
      if (block.type === 'blockquote') {
        return `<blockquote>${renderBlocksToHtml(block.blocks)}</blockquote>`;
      }
      if (block.type === 'ul') {
        const lis = block.items
          .map((item) => `<li>${renderTokensToHtml(parseInlineTokens(item))}</li>`)
          .join('');
        return `<ul>${lis}</ul>`;
      }
      if (block.type === 'ol') {
        const lis = block.items
          .map((item) => `<li>${renderTokensToHtml(parseInlineTokens(item.text))}</li>`)
          .join('');
        return `<ol>${lis}</ol>`;
      }
      if (block.type === 'table') {
        const ths = block.headers
          .map(
            (cellLines) =>
              `<th>${cellLines.map((l) => renderTokensToHtml(parseInlineTokens(l))).join('<br />')}</th>`
          )
          .join('');
        const trs = block.rows
          .map((row) => {
            const tds = row
              .map(
                (cellLines) =>
                  `<td>${cellLines.map((l) => renderTokensToHtml(parseInlineTokens(l))).join('<br />')}</td>`
              )
              .join('');
            return `<tr>${tds}</tr>`;
          })
          .join('');
        return `<div class="table-wrap"><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
      }
      if (block.type === 'paragraph') {
        return `<p>${block.lines.map((l) => renderTokensToHtml(parseInlineTokens(l))).join('<br />')}</p>`;
      }
      return '';
    })
    .join('\n');
}

export function renderChatMarkdownToHtml(rawText) {
  return renderBlocksToHtml(parseChatBlocks(rawText));
}
