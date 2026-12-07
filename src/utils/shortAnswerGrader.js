const FLOAT_EPSILON = 1e-9;

/**
 * Normalizes a numeric / short-answer string:
 * - trims outer whitespace and collapses/removes spaces around numbers
 * - replaces Unicode minus characters with ASCII '-'
 * - converts decimal comma ',' to '.'
 */
export function normalizeShortAnswerInput(raw) {
  if (raw === null || raw === undefined) return '';
  let str = String(raw).trim();
  if (!str) return '';

  // Normalize Unicode minus/dash characters to ASCII hyphen-minus
  str = str.replace(/[−–—]/g, '-');
  // Remove spaces around leading sign or between digits/decimal separator
  str = str.replace(/\s+/g, ' ');
  if (/^[+-]?\s*\d[\d\s,.]*(?:[eE][+-]?\s*\d+)?$/.test(str)) {
    str = str.replace(/\s+/g, '');
  }
  // Convert decimal comma to dot (only when it looks like a numeric decimal, e.g. 1,59 or -0,25)
  if (/^[+-]?\d+,\d+(?:[eE][+-]?\d+)?$/.test(str)) {
    str = str.replace(',', '.');
  }
  // Strip redundant leading '+'
  if (/^\+\d/.test(str)) {
    str = str.slice(1);
  }
  return str;
}

/**
 * Parses a normalized numeric string into a finite number, or null if not strictly numeric.
 */
export function parseShortAnswerNumber(raw) {
  const normalized = normalizeShortAnswerInput(raw);
  if (!normalized) return null;
  if (!/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalized)) {
    return null;
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export function isIntegerCanonicalAnswer(correctAnswer) {
  const normalized = normalizeShortAnswerInput(correctAnswer);
  return /^-?\d+$/.test(normalized);
}

/**
 * Resolves the tolerance to use when comparing numeric short answers:
 * - Explicit finite non-negative `tolerance` if provided
 * - `0` if canonical `correctAnswer` is an integer
 * - `0.01` otherwise (decimal answers)
 */
export function resolveShortAnswerTolerance(correctAnswer, tolerance) {
  if (tolerance !== undefined && tolerance !== null && tolerance !== '') {
    const parsed = Number(tolerance);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return isIntegerCanonicalAnswer(correctAnswer) ? 0 : 0.01;
}

/**
 * Grades a Part IV short-answer submission against canonical answer, tolerance,
 * and optional acceptedAnswers / accept list.
 *
 * @param {string|number} userInput
 * @param {object} config
 * @param {string|number} config.correctAnswer
 * @param {number} [config.tolerance]
 * @param {Array<string|number>} [config.acceptedAnswers]
 * @param {Array<string|number>} [config.accept]
 * @returns {{ isCorrect: boolean, normalizedInput: string, numericValue: number|null, expectedAnswer: string, tolerance: number }}
 */
export function gradeShortAnswer(userInput, config = {}) {
  const { correctAnswer, answer, tolerance, acceptedAnswers, accept } = config || {};
  const stdRaw = correctAnswer !== undefined && correctAnswer !== null ? correctAnswer : answer;
  const expectedAnswer =
    stdRaw !== undefined && stdRaw !== null ? String(stdRaw).trim() : '';

  const normalizedInput = normalizeShortAnswerInput(userInput);
  const effectiveTolerance = resolveShortAnswerTolerance(expectedAnswer, tolerance);

  if (!normalizedInput) {
    return {
      isCorrect: false,
      normalizedInput: '',
      numericValue: null,
      expectedAnswer,
      tolerance: effectiveTolerance,
    };
  }

  const userNum = parseShortAnswerNumber(normalizedInput);

  // Build deduplicated list of candidate answers (canonical + acceptedAnswers + legacy accept)
  const rawCandidates = [
    ...(expectedAnswer !== '' ? [expectedAnswer] : []),
    ...(Array.isArray(acceptedAnswers) ? acceptedAnswers : []),
    ...(Array.isArray(accept) ? accept : []),
  ];

  let isCorrect = false;
  for (const candidate of rawCandidates) {
    if (candidate === null || candidate === undefined) continue;
    const normCand = normalizeShortAnswerInput(candidate);
    if (!normCand) continue;

    // 1. Exact normalized string match (case-insensitive for non-numeric tokens)
    if (normalizedInput.toLowerCase() === normCand.toLowerCase()) {
      isCorrect = true;
      break;
    }

    // 2. Numeric match within tolerance
    if (userNum !== null) {
      const candNum = parseShortAnswerNumber(normCand);
      if (candNum !== null && Math.abs(userNum - candNum) <= effectiveTolerance + FLOAT_EPSILON) {
        isCorrect = true;
        break;
      }
    }
  }

  return {
    isCorrect,
    normalizedInput,
    numericValue: userNum,
    expectedAnswer,
    tolerance: effectiveTolerance,
  };
}
