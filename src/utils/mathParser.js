const CURRENCY_PROSE_START_RE = /^\d[\d,.]*\s+[a-zA-ZÀ-ỹ]/;
const MATH_SIGNAL_RE = /[\\=+\-*/^_<>≤≥≈±×÷·(){}[\]|]/;

function isWhitespace(ch) {
  return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

/**
 * Safely splits a string into plain text, inline math ($...$), and display math ($$...$$)
 * segments without falsely matching currency amounts such as "$50", "$100", "$6 ... $10",
 * or "$50-$100".
 *
 * @param {string} input
 * @returns {Array<{ type: 'text' | 'inline' | 'display', content: string }>}
 */
export function parseMathSegments(input) {
  if (input === null || input === undefined) return [];
  const str = String(input);
  if (!str) return [];
  if (!str.includes('$')) {
    return [{ type: 'text', content: str }];
  }

  const segments = [];
  let textBuf = '';
  const flushText = () => {
    if (textBuf) {
      segments.push({ type: 'text', content: textBuf });
      textBuf = '';
    }
  };

  let i = 0;
  const len = str.length;

  while (i < len) {
    // Escaped dollar sign: \$ -> literal $
    if (str[i] === '\\' && i + 1 < len && str[i + 1] === '$') {
      textBuf += '$';
      i += 2;
      continue;
    }

    if (str[i] !== '$') {
      textBuf += str[i];
      i += 1;
      continue;
    }

    // 1. Display math: $$...$$
    if (i + 1 < len && str[i + 1] === '$' && str[i + 2] !== '$') {
      let closeIdx = -1;
      let j = i + 2;
      while (j < len - 1) {
        if (str[j] === '\\' && j + 1 < len) {
          j += 2;
          continue;
        }
        if (str[j] === '$' && str[j + 1] === '$') {
          closeIdx = j;
          break;
        }
        j += 1;
      }

      if (closeIdx !== -1) {
        const inner = str.slice(i + 2, closeIdx).trim();
        if (inner.length > 0) {
          flushText();
          segments.push({ type: 'display', content: inner });
          i = closeIdx + 2;
          continue;
        }
      }

      textBuf += '$';
      i += 1;
      continue;
    }

    // 2. Inline math: $...$
    // Opening $ must not be followed by whitespace or another $
    if (i + 1 >= len || isWhitespace(str[i + 1]) || str[i + 1] === '$') {
      textBuf += '$';
      i += 1;
      continue;
    }

    // Scan forward on the same line for the very next unescaped $
    let closeIdx = -1;
    let j = i + 1;
    while (j < len) {
      const ch = str[j];
      if (ch === '\n' || ch === '\r') {
        break;
      }
      if (ch === '\\' && j + 1 < len) {
        j += 2;
        continue;
      }
      if (ch === '$') {
        closeIdx = j;
        break;
      }
      j += 1;
    }

    if (closeIdx !== -1) {
      const candidate = str.slice(i + 1, closeIdx);
      const prevChar = str[closeIdx - 1];
      const nextChar = closeIdx + 1 < len ? str[closeIdx + 1] : '';

      const validClosing =
        candidate.length > 0 &&
        !isWhitespace(prevChar) &&
        !isDigit(nextChar) &&
        nextChar !== '$';

      const looksLikeCurrencyProse =
        CURRENCY_PROSE_START_RE.test(candidate) && !MATH_SIGNAL_RE.test(candidate);

      if (validClosing && !looksLikeCurrencyProse) {
        flushText();
        segments.push({ type: 'inline', content: candidate });
        i = closeIdx + 1;
        continue;
      }
    }

    textBuf += '$';
    i += 1;
  }

  flushText();
  return segments;
}

export function hasMathExpressions(input) {
  if (!input || !String(input).includes('$')) return false;
  return parseMathSegments(input).some((seg) => seg.type !== 'text');
}
