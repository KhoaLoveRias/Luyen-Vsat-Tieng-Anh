import {
  normalizeDashes,
  normalizeMultilineText,
  normalizeTfAnswer,
  normalizeWhitespace,
  sanitizePdfText,
  stripInlineAnswerKeyPipeJunk,
  stripTrailingSectionHeaders,
} from './textCleaner.mjs';

const INDEX_TOKEN_MAP = {
  a: 1,
  b: 2,
  c: 3,
  d: 4,
  1: 1,
  2: 2,
  3: 3,
  4: 4,
};

export function splitExamAndAnswerKey(rawText = '') {
  const text = sanitizePdfText(rawText);
  const markerRegex =
    /(?:^|\n)\s*(?:ANSWER\s+KEY|ĐÁP ÁN\s*(?:&|VÀ)?\s*(?:HƯỚNG DẪN GIẢI|GIẢI THÍCH CHI TIẾT)|ĐÁP ÁN CHI TIẾT|HƯỚNG DẪN CHẤM|ĐÁP ÁN\s*&\s*HƯỚNG DẪN|ĐÁP ÁN|KEY\s*(?:&|AND)?\s*EXPLANATIONS?)\b[^\n]*/im;
  const match = text.match(markerRegex);
  if (!match || match.index === undefined) {
    return { examBody: text, answerBody: '' };
  }
  return {
    examBody: text.slice(0, match.index).trim(),
    answerBody: text.slice(match.index).trim(),
  };
}

function detectExplicitTfLabelInExplanation(expText = '') {
  const clean = normalizeDashes(expText).trim();
  if (!clean) return null;
  const match = clean.match(
    /^\s*(?:[•\-*]\s*)?(?:Ý\s*[1-4]\s*(?:-\s*)?)?(?:\*\*)?(TRUE|FALSE|ĐÚNG|SAI)\b(?:\s*\([TFĐS]\))?/i
  );
  if (match) {
    return normalizeTfAnswer(match[1]);
  }
  return null;
}

function parseTfAnswerBlock(rest = '') {
  const summaryAnswers = {};
  const explanations = {};
  const explanationAnswers = {};
  const conflicts = [];

  const working = normalizeDashes(stripTrailingSectionHeaders(rest));
  const lines = working.split('\n');

  // Separate summary line(s) (e.g. "1. T | 2. F | 3. F | 4. T" or "1-T; 2-F; 3-F; 4-T")
  // from detailed bullet/line explanations before parsing explanations.
  const explanationLines = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    // Check if line is a pure pipe/semicolon summary row
    const hasMultiplePairs =
      (line.match(/(?:^|[\s|;])[a-dA-D1-4]\s*[).:\-]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b/gi) || [])
        .length >= 2;

    if (hasMultiplePairs) {
      const pairRegex =
        /(?:^|[\s|;])([a-dA-D1-4])\s*[).:\-]\s*(True|False|T|F|Đúng|Sai|Đ|S)\b/gi;
      for (const m of line.matchAll(pairRegex)) {
        const idx = INDEX_TOKEN_MAP[m[1].toLowerCase()];
        const norm = normalizeTfAnswer(m[2]);
        if (idx && norm && !summaryAnswers[idx]) {
          summaryAnswers[idx] = norm;
        }
      }
      continue;
    }

    explanationLines.push(lines[i]);
  }

  const expSource = explanationLines.join('\n').trim();

  // Format A: handles missing bullet, missing dash, no-space dash, or newline right after ":"
  // e.g. "• Ý 1 - TRUE (T):\n...", "Ý 2  FALSE (F): ...", "• Ý 4- TRUE (T): ..."
  const bulletExpRegex =
    /(?:^|\n)\s*[•\-*]?\s*Ý\s*([1-4])\s*(?:-\s*)?(?:(TRUE|FALSE|ĐÚNG|SAI|T|F|Đ|S)\s*(?:\([TFĐS]\))?)?\s*[:.\-]\s*([\s\S]*?)(?=(?:\n\s*[•\-*]?\s*Ý\s*[1-4]\b)|$)/gi;

  for (const m of expSource.matchAll(bulletExpRegex)) {
    const idx = Number(m[1]);
    if (!idx) continue;
    const explicitLabel = m[2] ? normalizeTfAnswer(m[2]) : detectExplicitTfLabelInExplanation(m[3]);
    if (explicitLabel) {
      explanationAnswers[idx] = explicitLabel;
    }
    const bodyWithoutLeadingLabel = String(m[3] || '').replace(
      /^\s*(?:TRUE|FALSE|ĐÚNG|SAI)\s*(?:\([TFĐS]\))?\s*[:.\-]?\s*/i,
      ''
    );
    const cleanedExp = stripInlineAnswerKeyPipeJunk(normalizeMultilineText(bodyWithoutLeadingLabel));
    if (cleanedExp) {
      explanations[idx] = cleanedExp;
    }
  }

  // Format B: "a) Đúng — ..." or "1. True: ..."
  if (Object.keys(explanations).length === 0) {
    const stmtRegex =
      /(?:^|\n|;)\s*([a-dA-D1-4])\s*[).:\-]\s*(True|False|T|F|Đúng|Sai|Đ|S)\b([\s\S]*?)(?=(?:(?:\n|;)\s*[a-dA-D1-4]\s*[).:\-]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b)|$)/gi;
    for (const m of expSource.matchAll(stmtRegex)) {
      const idx = INDEX_TOKEN_MAP[m[1].toLowerCase()];
      if (!idx) continue;
      const norm = normalizeTfAnswer(m[2]);
      if (norm) {
        explanationAnswers[idx] = norm;
      }
      const rawExp = (m[3] || '').replace(/^[:.\-\s|]+/, '');
      const cleanedExp = stripInlineAnswerKeyPipeJunk(normalizeMultilineText(rawExp));
      if (cleanedExp) {
        explanations[idx] = cleanedExp;
      }
    }
  }

  // Combine answers WITHOUT silent fallback. Record any contradiction for strict validator.
  const answers = {};
  for (let idx = 1; idx <= 4; idx += 1) {
    const sAns = summaryAnswers[idx] || null;
    const eAns = explanationAnswers[idx] || null;
    if (sAns && eAns && sAns !== eAns) {
      conflicts.push({
        index: idx,
        summaryAnswer: sAns,
        explanationAnswer: eAns,
      });
    }
    answers[idx] = sAns || eAns || null;
  }

  return { answers, explanations, explanationAnswers, conflicts };
}

function parseMcqAnswerBlock(rest = '') {
  const working = stripTrailingSectionHeaders(rest).replace(/^[—–\-\s]+/, '').trim();
  const ansMatch =
    working.match(/(?:Answer|Đáp án(?:\s*đúng)?)\s*[:\-–—]?\s*\b([A-D])\b/i) ||
    working.match(/^\s*([A-D])\b(?:\s*[:.\-–—]|\s|$)/i);

  const correctAnswer = ansMatch ? ansMatch[1].toUpperCase() : null;

  let expRaw = working
    .replace(/^(?:(?:Answer|Đáp án(?:\s*đúng)?)\s*[:\-–—]?\s*)?[A-D]\s*[:.\-–—]?\s*/i, '')
    .replace(/^(?:Giải thích|Hướng dẫn)\s*[:\-–—]?\s*/i, '')
    .trim();
  expRaw = stripInlineAnswerKeyPipeJunk(normalizeMultilineText(expRaw));

  return {
    correctAnswer,
    explanationVi: expRaw,
  };
}

function parseMatchingAnswerBlock(rest = '') {
  const working = normalizeDashes(stripTrailingSectionHeaders(rest));
  const answers = {};
  const pairExplanations = {};

  const lines = working.split('\n');
  const detailLines = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const multiPairCount = (line.match(/(?:^|[\s|;])[1-4]\s*(?:[-:]|→)\s*[A-F]\b/gi) || []).length;
    if (multiPairCount >= 2) {
      for (const m of line.matchAll(/(?:^|[\s|;])([1-4])\s*(?:[-:]|→)\s*([A-F])\b/gi)) {
        const idx = Number(m[1]);
        if (idx && !answers[idx]) answers[idx] = m[2].toUpperCase();
      }
      continue;
    }
    detailLines.push(rawLine);
  }

  const detailText = detailLines.join('\n').trim();
  const bulletPairRegex =
    /(?:^|\n)\s*[•\-*]?\s*(?:Cặp\s*)?([1-4])\s*(?:[-→>]|\s)+\s*([A-F])\s*:\s*([\s\S]*?)(?=(?:\n\s*[•\-*]?\s*(?:Cặp\s*)?[1-4]\s*(?:[-→>]|\s)+\s*[A-F]\s*:)|$)/gi;

  for (const m of detailText.matchAll(bulletPairRegex)) {
    const idx = Number(m[1]);
    if (!idx) continue;
    if (!answers[idx]) answers[idx] = m[2].toUpperCase();
    const pairExp = stripInlineAnswerKeyPipeJunk(normalizeMultilineText(m[3]));
    if (pairExp) {
      pairExplanations[idx] = pairExp;
    }
  }

  return { answers, pairExplanations };
}

function buildShortAcceptList(rawAnswer = '') {
  const parts = String(rawAnswer || '')
    .split(/\s*(?:\/|\bhoặc\b|\bor\b)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  const accept = new Set();
  for (const p of parts) {
    accept.add(p);
    if (/^-?\d+[.,]\d+$/.test(p)) {
      accept.add(p.replace(',', '.'));
      accept.add(p.replace('.', ','));
    }
  }
  return Array.from(accept);
}

function parseShortAnswerBlock(rest = '') {
  const working = normalizeDashes(stripTrailingSectionHeaders(rest)).trim();
  // Match forms like:
  // "- Đáp án: on - Collocation..."
  // "- Đáp án: 12.5 (hoặc 12,5) - Giải thích..."
  // "- Đáp án: on\nCụm tính từ..."
  // ": 1945\nGiải thích: ..."
  // Note: only split on " - " (with spaces) so hyphenated words like "well-known" remain intact.
  const ansPrefixMatch = working.match(
    /^[-\s]*(?:Answer|Đáp án(?:\s*đúng)?)\s*[:-]?\s*([^\n]+?)(?:\s+-\s+([\s\S]*)|(?:\n([\s\S]*))|$)/i
  );

  let rawAns = '';
  let rawExp = '';

  if (ansPrefixMatch) {
    const firstPart = ansPrefixMatch[1].trim();
    if (ansPrefixMatch[2] !== undefined || ansPrefixMatch[3] !== undefined) {
      rawAns = firstPart;
      rawExp = (ansPrefixMatch[2] || ansPrefixMatch[3] || '').trim();
    } else {
      const inlineSplit = firstPart.match(/^(.+?)\s+-\s+([\s\S]*)$/);
      if (inlineSplit) {
        rawAns = inlineSplit[1].trim();
        rawExp = inlineSplit[2].trim();
      } else {
        rawAns = firstPart;
      }
    }
  } else {
    const fallbackMatch = working.match(/^([^\n]+?)(?:\s+-\s+([\s\S]*)|(?:\n([\s\S]*))|$)/);
    if (fallbackMatch) {
      rawAns = fallbackMatch[1].trim();
      rawExp = (fallbackMatch[2] || fallbackMatch[3] || '').trim();
    }
  }

  // Handle "12.5 (hoặc 12,5)" inside rawAns
  rawAns = rawAns.replace(/\((?:hoặc|or)\s+([^)]+)\)/gi, '/ $1').trim();
  const accept = buildShortAcceptList(rawAns);
  const correctAnswer = accept[0] || '';

  rawExp = rawExp.replace(/^(?:Giải thích|Hướng dẫn)\s*[:-]?\s*/i, '').trim();
  const explanationVi = stripInlineAnswerKeyPipeJunk(normalizeMultilineText(rawExp));

  return {
    correctAnswer,
    accept,
    explanationVi,
  };
}

/**
 * Parses an answer-key section into typed question maps.
 * `inferType(qNum)` returns `'tf' | 'mcq' | 'matching' | 'short'`.
 */
export function parseAnswerKey(answerBody = '', inferType = null) {
  const tf = {};
  const mcq = {};
  const matching = {};
  const short = {};

  if (!answerBody) {
    return { tf, mcq, matching, short };
  }

  // Stop before RUBRIC block so rubric criteria lines aren't misread as question blocks
  const rubricStart = answerBody.search(
    /(?:^|\n)\s*(?:IV\.?\s*RUBRIC|RUBRIC\s*CHẤM|HƯỚNG DẪN CHẤM\s*(?:TỰ LUẬN|BÀI VIẾT|CÂU\s*21))\b/im
  );
  const keySection = rubricStart >= 0 ? answerBody.slice(0, rubricStart).trim() : answerBody;

  const blocks = keySection.split(/(?=(?:^|\n)\s*(?:Question|Câu|Q)\s*\d{1,2}\b)/i);

  for (const block of blocks) {
    const headerMatch = block.match(/^\s*(?:Question|Câu|Q)\s*(\d{1,2})\b(?:\s*\([^)]*\))?\s*[:.]?\s*([\s\S]*)/i);
    if (!headerMatch) continue;
    const qNum = Number(headerMatch[1]);
    const rest = headerMatch[2].trim();
    const qType = typeof inferType === 'function' ? inferType(qNum, rest) : null;

    if (qType === 'tf') {
      tf[qNum] = parseTfAnswerBlock(rest);
    } else if (qType === 'mcq') {
      mcq[qNum] = parseMcqAnswerBlock(rest);
    } else if (qType === 'matching') {
      matching[qNum] = parseMatchingAnswerBlock(rest);
    } else if (qType === 'short') {
      short[qNum] = parseShortAnswerBlock(rest);
    }
  }

  return { tf, mcq, matching, short };
}

function parseBulletList(sectionText = '') {
  if (!sectionText) return [];
  const items = [];
  for (const rawLine of String(sectionText).split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^(?:[-•*+]|\d+[.)])\s+/.test(line)) {
      items.push(line.replace(/^(?:[-•*+]|\d+[.)])\s+/, '').trim());
    } else if (items.length > 0) {
      items[items.length - 1] = `${items[items.length - 1]} ${line}`.trim();
    } else {
      items.push(line);
    }
  }
  return items.map((s) => normalizeWhitespace(s)).filter(Boolean);
}

function resolveCriterionKey(name = '', index = 0) {
  const lower = String(name || '').toLowerCase();
  if (/hình\s*thức|diễn\s*đạt|dung\s*lượng/.test(lower)) return 'form';
  if (/triển\s*khai|luận\s*điểm|dẫn\s*chứng/.test(lower)) return 'content';
  if (/sáng\s*tạo|điểm\s*thưởng/.test(lower)) return 'creativity';
  if (/xác\s*định|vấn\s*đề|dạng\s*đề/.test(lower)) return 'topic';
  return ['form', 'topic', 'content', 'creativity'][index] || `c${index + 1}`;
}

function parseCriterionHeader(rawHeaderLine = '') {
  const cleanLine = rawHeaderLine
    .replace(/^(?:c\d+\s*[.):]|Tiêu chí\s*\d+\s*[:.)]|\d+\s*[.)]|[-•*])\s*/i, '')
    .trim();
  if (!cleanLine) return { name: '', maxPoints: 0, inlineDescription: '' };

  if (cleanLine.includes('|')) {
    const parts = cleanLine.split('|').map((p) => p.trim()).filter(Boolean);
    const name = parts[0] || '';
    const ptsMatch = (parts[1] || '').match(/(\d+(?:[.,]\d+)?)/);
    const maxPoints = ptsMatch ? Number(ptsMatch[1].replace(',', '.')) : 0;
    const inlineDescription = parts.slice(2).join(' — ').trim();
    return { name, maxPoints, inlineDescription };
  }

  const ptsMatches = [
    ...cleanLine.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:điểm|đ|pts)(?=$|[\s).,;:\]])/gi),
  ];
  const maxPoints =
    ptsMatches.length > 0 ? Number(ptsMatches[ptsMatches.length - 1][1].replace(',', '.')) : 0;

  let name = cleanLine;
  let inlineDescription = '';
  const colonIdx = cleanLine.indexOf(':');
  const dashParts = cleanLine.split(/\s+[—–]\s+/);

  if (colonIdx > 0 && colonIdx < 110) {
    name = cleanLine.slice(0, colonIdx).trim();
    inlineDescription = cleanLine.slice(colonIdx + 1).trim();
  } else if (dashParts.length >= 2 && !/điểm\s*thưởng/i.test(dashParts[0])) {
    name = dashParts[0].trim();
    inlineDescription = dashParts.slice(1).join(' — ').trim();
  }

  name = name
    .replace(/\(\s*\d+(?:[.,]\d+)?\s*(?:điểm|đ|pts)\s*\)/gi, '')
    .replace(/\d+(?:[.,]\d+)?\s*%\s*/g, '')
    .replace(/[.:;\-–—\s]+$/, '')
    .trim();

  inlineDescription = inlineDescription
    .replace(/^\d+(?:[.,]\d+)?\s*%\s*(?:\(\s*\d+(?:[.,]\d+)?\s*(?:điểm|đ|pts)\s*\))?[.:;\s]*/i, '')
    .replace(/^\(\s*\d+(?:[.,]\d+)?\s*(?:điểm|đ|pts)\s*\)[.:;\s]*/i, '')
    .trim();

  return { name, maxPoints, inlineDescription };
}

function parseCriterionBody(bodyLines = []) {
  const requirements = [];
  const requiredPoints = [];
  const scoringBands = [];
  const extraNotes = [];

  let mode = null;
  for (const rawLine of bodyLines) {
    const line = rawLine.trim();
    if (!line) continue;

    const reqHeader = line.match(/^(?:[-•*]\s*)?Yêu cầu\s*:\s*(.*)$/i);
    if (reqHeader) {
      mode = 'requirements';
      if (reqHeader[1]?.trim()) {
        requirements.push(reqHeader[1].trim());
      }
      continue;
    }

    const reqPointsHeader = line.match(
      /^(?:[-•*]\s*)?Các\s*ý\s*bắt\s*buộc(?:\s*của\s*riêng\s*đề\s*này)?\s*:\s*(.*)$/i
    );
    if (reqPointsHeader) {
      mode = 'requiredPoints';
      if (reqPointsHeader[1]?.trim()) {
        requiredPoints.push({ name: '', maxPoints: null, detail: reqPointsHeader[1].trim() });
      }
      continue;
    }

    const bandsHeader = line.match(/^(?:[-•*]\s*)?Quy tắc chấm\s*:\s*(.*)$/i);
    if (bandsHeader) {
      mode = 'scoringBands';
      if (bandsHeader[1]?.trim()) {
        scoringBands.push({ label: '', range: '', detail: bandsHeader[1].trim() });
      }
      continue;
    }

    const isSubBullet = /^[+*•\-]\s+/.test(line);
    const cleanedItem = line.replace(/^[+*•\-]\s+/, '').trim();

    if (mode === 'requirements') {
      if (isSubBullet || requirements.length === 0) {
        requirements.push(cleanedItem);
      } else {
        requirements[requirements.length - 1] = `${requirements[requirements.length - 1]} ${cleanedItem}`.trim();
      }
    } else if (mode === 'requiredPoints') {
      if (isSubBullet || requiredPoints.length === 0) {
        const ptMatch = cleanedItem.match(
          /^([^:()]+?)\s*(?:\(\s*(\d+(?:[.,]\d+)?)\s*(?:điểm|đ|pts)\s*\))?\s*:\s*(.+)$/i
        );
        if (ptMatch) {
          requiredPoints.push({
            name: ptMatch[1].trim(),
            maxPoints: ptMatch[2] ? Number(ptMatch[2].replace(',', '.')) : null,
            detail: ptMatch[3].trim(),
          });
        } else {
          requiredPoints.push({ name: '', maxPoints: null, detail: cleanedItem });
        }
      } else {
        const last = requiredPoints[requiredPoints.length - 1];
        last.detail = `${last.detail} ${cleanedItem}`.trim();
      }
    } else if (mode === 'scoringBands') {
      if (isSubBullet || scoringBands.length === 0) {
        const bandMatch = cleanedItem.match(/^([^:()]+?)\s*\(\s*([^)]+?)\s*\)\s*:\s*(.+)$/);
        if (bandMatch) {
          scoringBands.push({
            label: bandMatch[1].trim(),
            range: bandMatch[2].trim(),
            detail: bandMatch[3].trim(),
          });
        } else {
          scoringBands.push({ label: '', range: '', detail: cleanedItem });
        }
      } else {
        const last = scoringBands[scoringBands.length - 1];
        last.detail = `${last.detail} ${cleanedItem}`.trim();
      }
    } else {
      extraNotes.push(cleanedItem);
    }
  }

  return { requirements, requiredPoints, scoringBands, extraNotes };
}

/**
 * Parses a structured Literature Rubric block from the answer body.
 * Supports both legacy simple rubrics and the AI-ready 30-point rubric spec.
 * Returns null if no valid rubric with criteria is found.
 */
export function parseLiteratureRubric(answerBody = '') {
  if (!answerBody) return null;

  const rubricMatch = answerBody.match(
    /(?:^|\n)\s*(?:(?:IV|4)\.?\s*RUBRIC[^\n]*|RUBRIC\s*CHẤM\s*(?:ĐIỂM|BÀI)[^\n]*|HƯỚNG DẪN CHẤM\s*(?:TỰ LUẬN|BÀI VIẾT|CÂU\s*21)[^\n]*)([\s\S]*)$/i
  );
  if (!rubricMatch) return null;

  const rawBlock = rubricMatch[0].trim();
  const headerLine = rawBlock.split('\n')[0] || '';
  const headerMaxMatch = headerLine.match(/(\d+(?:[.,]\d+)?)\s*(?:điểm|đ|pts)(?=$|[\s).,;:\]])/i);
  const declaredMaxScore = headerMaxMatch ? Number(headerMaxMatch[1].replace(',', '.')) : null;

  // Split trailing sections: Dàn ý tham khảo, Gợi ý dẫn chứng tiêu biểu, Quy tắc trừ điểm bắt buộc, Lưu ý
  const sectionDefs = [
    {
      key: 'outline',
      regex: /(?:^|\n)\s*(?:Dàn ý tham khảo|Gợi ý triển khai|Hướng dẫn làm bài)\s*[:.]?\s*/i,
    },
    {
      key: 'evidence',
      regex: /(?:^|\n)\s*(?:Gợi ý dẫn chứng tiêu biểu|Gợi ý dẫn chứng|Dẫn chứng tiêu biểu)\s*[:.]?\s*/i,
    },
    {
      key: 'penalties',
      regex: /(?:^|\n)\s*(?:Quy tắc trừ điểm bắt buộc|Quy tắc trừ điểm)\s*[:.]?\s*/i,
    },
    {
      key: 'notes',
      regex: /(?:^|\n)\s*(?:Lưu ý(?:\s*chấm\s*điểm)?|Ghi chú)\s*[:.]?\s*/i,
    },
  ];

  const cutPoints = sectionDefs
    .map((def) => {
      const idx = rawBlock.search(def.regex);
      return idx >= 0 ? { ...def, idx } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.idx - b.idx);

  let topSection = rawBlock;
  const sections = { outline: '', evidence: '', penalties: '', notes: '' };

  if (cutPoints.length > 0) {
    topSection = rawBlock.slice(0, cutPoints[0].idx).trim();
    for (let i = 0; i < cutPoints.length; i += 1) {
      const curr = cutPoints[i];
      const next = cutPoints[i + 1];
      sections[curr.key] = rawBlock
        .slice(curr.idx, next ? next.idx : rawBlock.length)
        .replace(curr.regex, '')
        .trim();
    }
  }

  const topLines = topSection.split('\n').slice(1);
  const level1Re = /^(?:c\d+\s*[.):]|Tiêu chí\s*\d+\s*[:.)]|\d+\s*[.)])\s*/i;
  let firstCriterionIdx = topLines.findIndex((l) => level1Re.test(l.trim()));

  // Fallback to legacy bullet-only criteria if no numbered criteria exist
  const useBulletFallback = firstCriterionIdx === -1;
  if (useBulletFallback) {
    firstCriterionIdx = topLines.findIndex((l) => /^[-•*]\s+/.test(l.trim()));
  }

  const metaLines = firstCriterionIdx > 0 ? topLines.slice(0, firstCriterionIdx) : [];
  const criteriaRawLines = firstCriterionIdx >= 0 ? topLines.slice(firstCriterionIdx) : [];

  // Parse metadata lines (merge wrapped lines onto previous "- Key:" line)
  const mergedMetaLines = [];
  for (const rawLine of metaLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (/^[-•*]\s+/.test(trimmed)) {
      mergedMetaLines.push(trimmed.replace(/^[-•*]\s+/, '').trim());
    } else if (mergedMetaLines.length > 0) {
      mergedMetaLines[mergedMetaLines.length - 1] = `${mergedMetaLines[mergedMetaLines.length - 1]} ${trimmed}`.trim();
    }
  }

  let essayType = '';
  let focusRequirement = '';
  let counterArgumentPolicy = '';
  let counterArgumentRequired = null;
  let wordLimitNote = '';
  let maxWords = 200;

  for (const meta of mergedMetaLines) {
    if (/^Dạng\s*đề\s*:/i.test(meta)) {
      essayType = meta.replace(/^Dạng\s*đề\s*:\s*/i, '').trim();
    } else if (/^Trọng\s*tâm\s*bắt\s*buộc/i.test(meta)) {
      focusRequirement = meta.replace(/^Trọng\s*tâm\s*bắt\s*buộc[^:]*:\s*/i, '').trim();
    } else if (/^Phản\s*đề\s*:/i.test(meta)) {
      counterArgumentPolicy = meta.replace(/^Phản\s*đề\s*:\s*/i, '').trim();
      if (/không\s+bắt\s+buộc/i.test(counterArgumentPolicy)) {
        counterArgumentRequired = false;
      } else if (/bắt\s+buộc/i.test(counterArgumentPolicy)) {
        counterArgumentRequired = true;
      }
    } else if (/^Giới\s*hạn\s*dung\s*lượng\s*:/i.test(meta)) {
      wordLimitNote = meta.replace(/^Giới\s*hạn\s*dung\s*lượng\s*:\s*/i, '').trim();
      const wordNumMatch = wordLimitNote.match(/(\d{2,4})\s*(?:chữ|từ)/i);
      if (wordNumMatch) {
        maxWords = Number(wordNumMatch[1]);
      }
    }
  }

  // Group criteria blocks strictly by level-1 numbered headings (or bullet fallback)
  const criterionBlocks = [];
  for (const rawLine of criteriaRawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const isStart = useBulletFallback ? /^[-•*]\s+/.test(trimmed) : level1Re.test(trimmed);
    if (isStart) {
      criterionBlocks.push([trimmed]);
    } else if (criterionBlocks.length > 0) {
      criterionBlocks[criterionBlocks.length - 1].push(trimmed);
    }
  }

  const criteria = [];
  for (const blockLines of criterionBlocks) {
    const { name, maxPoints, inlineDescription } = parseCriterionHeader(blockLines[0]);
    if (!name || !Number.isFinite(maxPoints) || maxPoints <= 0) continue;

    const { requirements, requiredPoints, scoringBands, extraNotes } = parseCriterionBody(
      blockLines.slice(1)
    );

    const idx = criteria.length;
    const key = resolveCriterionKey(name, idx);

    let description = inlineDescription;
    if (!description && requirements.length > 0) {
      description = requirements.join(' ');
    } else if (!description && requiredPoints.length > 0) {
      description = requiredPoints
        .map((rp) => (rp.name ? `${rp.name}: ${rp.detail}` : rp.detail))
        .join(' ');
    } else if (!description && extraNotes.length > 0) {
      description = extraNotes.join(' ');
    } else if (!description) {
      description = name;
    }

    criteria.push({
      id: `c${idx + 1}`,
      key,
      name,
      maxPoints,
      description: normalizeWhitespace(description),
      ...(requirements.length > 0 ? { requirements } : {}),
      ...(requiredPoints.length > 0 ? { requiredPoints } : {}),
      ...(scoringBands.length > 0 ? { scoringBands } : {}),
    });
  }

  if (criteria.length === 0) {
    return null;
  }

  const sumPoints = Math.round(criteria.reduce((acc, c) => acc + c.maxPoints, 0) * 100) / 100;
  const maxScore = declaredMaxScore && declaredMaxScore > 0 ? declaredMaxScore : sumPoints;

  let sampleOutlineVi = parseBulletList(sections.outline);
  if (sampleOutlineVi.length === 0) {
    const preRubric = answerBody.slice(0, rubricMatch.index || 0);
    const preOutline = preRubric.match(
      /(?:Dàn ý tham khảo|Gợi ý triển khai|Câu\s*21[^\n]*(?:Gợi ý|Dàn ý))[^\n]*\n([\s\S]*)$/i
    );
    if (preOutline) {
      sampleOutlineVi = parseBulletList(preOutline[1]);
    }
  }

  const evidenceExamplesVi = parseBulletList(sections.evidence);
  const penaltiesVi = parseBulletList(sections.penalties);

  const keyNotesVi = sections.notes
    ? normalizeWhitespace(sections.notes)
    : penaltiesVi.length > 0
      ? penaltiesVi.join(' ')
      : `Tổng điểm tối đa ${maxScore}đ theo ${criteria.length} tiêu chí đánh giá.`;

  return {
    maxScore,
    maxWords,
    essayType,
    focusRequirement,
    counterArgumentPolicy,
    counterArgumentRequired,
    wordLimitNote,
    criteria,
    sampleOutlineVi,
    evidenceExamplesVi,
    penaltiesVi,
    keyNotesVi,
    rawRubricText: rawBlock,
  };
}
