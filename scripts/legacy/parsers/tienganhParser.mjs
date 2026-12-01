import { parseAnswerKey, splitExamAndAnswerKey } from './answerKeyParser.mjs';
import {
  normalizeMultilineText,
  normalizeWhitespace,
  splitQuestionChunks,
  stripInlineAnswerKeyPipeJunk,
} from './textCleaner.mjs';

function splitTiengAnhParts(examBody = '') {
  const text = String(examBody || '');
  const markers = [
    { key: 'part1Text', regex: /(?:^|\n)\s*PART\s*(?:1|I(?!I|V))\b[^\n]*/im },
    { key: 'part2Text', regex: /(?:^|\n)\s*PART\s*(?:2|II(?!I))\b[^\n]*/im },
    { key: 'part3Text', regex: /(?:^|\n)\s*PART\s*(?:3|III)\b[^\n]*/im },
    { key: 'part4Text', regex: /(?:^|\n)\s*PART\s*(?:4|IV)\b[^\n]*/im },
  ];

  const found = [];
  for (const m of markers) {
    const match = text.match(m.regex);
    if (match && match.index !== undefined) {
      found.push({ key: m.key, index: match.index });
    }
  }
  found.sort((a, b) => a.index - b.index);

  const result = {
    part1Text: '',
    part2Text: '',
    part3Text: '',
    part4Text: '',
  };

  for (let i = 0; i < found.length; i += 1) {
    const curr = found[i];
    const next = found[i + 1];
    result[curr.key] = text.slice(curr.index, next ? next.index : text.length).trim();
  }
  return result;
}

function formatNoticeLines(lines = []) {
  const cleaned = lines.map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
  if (cleaned.length === 0) return '';
  if (cleaned.length === 1) return cleaned[0];

  const out = [];
  for (let i = 0; i < cleaned.length; i += 1) {
    const line = cleaned[i];
    const isHeading =
      i === 0 &&
      line.length <= 70 &&
      (line === line.toUpperCase() || /^(?:From|To|Subject|Date)\s*:/i.test(line));
    const isEmailHeader = /^(?:From|To|Subject|Date)\s*:/i.test(line);

    if (out.length === 0) {
      out.push(line);
    } else if (
      isHeading ||
      isEmailHeader ||
      /^(?:From|To|Subject|Date)\s*:/i.test(cleaned[i - 1]) ||
      (i === 1 && cleaned[0] === cleaned[0].toUpperCase() && cleaned[0].length <= 70)
    ) {
      out.push(`\n${line}`);
    } else {
      out[out.length - 1] = `${out[out.length - 1]} ${line}`;
    }
  }
  return out.join('').trim();
}

function parseTfStatementsFromChunk(chunkText, qNum, tfKeyEntry = {}) {
  const letterToIdx = { a: 1, b: 2, c: 3, d: 4, 1: 1, 2: 2, 3: 3, 4: 4 };
  const ansMap = tfKeyEntry.answers || {};
  const expMap = tfKeyEntry.explanations || {};
  const conflicts = Array.isArray(tfKeyEntry.conflicts) ? tfKeyEntry.conflicts : [];

  const cleanedRaw = String(chunkText || '')
    .replace(
      /(?:^|\n)\s*Messages\s*\/\s*Notices\s*\/\s*Advertisements?(?:\s*(?:\t\|\t|\|)\s*Statements(?:\s*(?:\t\|\t|\|)\s*T\s*(?:\t\|\t|\s+)\s*F)?)?\s*(?=\n|$)/gim,
      '\n'
    )
    .replace(/(?:\t\|\t|\s+)(?:Messages\s*\/\s*Notices\s*\/\s*Advertisements?|Statements)\s*(?=\n|$)/gim, '')
    .replace(/(?:^|\n)\s*For questions?\s*\d+[\s\S]*?(?:choose the correct answer[^\n]*|TRUE or FALSE[^\n]*)\.?/gim, '')
    .replace(/(?:^|\n)\s*Question\s*[89]\s*is\s*based\s*on[^\n]*/gim, '')
    .trim();

  let passageText = '';
  let rightSource = '';

  const hasTwoColumnTable =
    cleanedRaw.includes('\t|\t') ||
    cleanedRaw.split('\n').some((line) => /^\s*\|\s*/.test(line));

  if (hasTwoColumnTable) {
    const leftLines = [];
    const rightLines = [];
    for (const rawLine of cleanedRaw.split('\n')) {
      if (/^\s*\|\s*/.test(rawLine)) {
        const rightOnly = rawLine
          .replace(/^\s*\|\s*/, '')
          .replace(/\t\|\t/g, ' ')
          .replace(/[ \t]+/g, ' ')
          .trim();
        if (rightOnly) rightLines.push(rightOnly);
      } else if (rawLine.includes('\t|\t')) {
        const [leftPart, ...restParts] = rawLine.split('\t|\t');
        const leftTrimmed = leftPart.replace(/[ \t]+/g, ' ').trim();
        const rightTrimmed = restParts.join(' ').replace(/[ \t]+/g, ' ').trim();
        if (leftTrimmed) leftLines.push(leftTrimmed);
        if (rightTrimmed) rightLines.push(rightTrimmed);
      } else {
        const trimmed = rawLine.replace(/[ \t]+/g, ' ').trim();
        if (trimmed) leftLines.push(trimmed);
      }
    }
    passageText = formatNoticeLines(leftLines);
    rightSource = rightLines.join('\n');
  } else {
    const cleaned = cleanedRaw.replace(/\t\|\t/g, ' ').trim();
    const firstStmt = cleaned.match(/(?:^|\n)\s*[a-dA-D1-4]\s*[).]\s*/);
    if (firstStmt && firstStmt.index !== undefined) {
      passageText = normalizeWhitespace(cleaned.slice(0, firstStmt.index));
      rightSource = cleaned.slice(firstStmt.index).trim();
    } else {
      passageText = normalizeWhitespace(cleaned);
      rightSource = '';
    }
  }

  const stmtRegex =
    /(?:^|\n)\s*([a-dA-D1-4])\s*[).]\s*([\s\S]*?)(?=(?:\n\s*[a-dA-D1-4]\s*[).]\s*)|$)/g;
  const matches = [...rightSource.matchAll(stmtRegex)];

  const statements = [1, 2, 3, 4].map((idx) => {
    const found = matches.find((m) => letterToIdx[m[1].toLowerCase()] === idx);
    const stText = found
      ? stripInlineAnswerKeyPipeJunk(
          normalizeWhitespace(found[2])
            .replace(/\s+/g, ' ')
            .replace(/\s*For questions?\s*\d+[\s\S]*$/i, '')
            .trim()
        )
      : '';
    const conflict = conflicts.find((c) => c.index === idx) || null;
    return {
      id: idx,
      index: idx,
      label: String.fromCharCode(96 + idx),
      text: stText,
      correctAnswer: ansMap[idx] || null,
      explanationVi: expMap[idx] || '',
      ...(conflict ? { _answerConflict: conflict } : {}),
    };
  });

  return {
    passageText: stripInlineAnswerKeyPipeJunk(passageText),
    statements,
  };
}

function parseMcqFromChunk(chunkText, qNum, mcqEntry = {}) {
  const cleaned = String(chunkText || '').replace(/\t\|\t/g, ' ');
  const optRegex = /(?:^|\n|\s)([A-D])\s*[.)]\s*([\s\S]*?)(?=(?:\s+[A-D]\s*[.)]\s*)|$)/g;
  const matches = [...cleaned.matchAll(optRegex)];
  const questionText =
    matches.length > 0
      ? normalizeWhitespace(cleaned.slice(0, matches[0].index))
      : normalizeWhitespace(cleaned);

  const options = { A: '', B: '', C: '', D: '' };
  for (const m of matches) {
    const key = m[1].toUpperCase();
    if (options[key] !== undefined) {
      options[key] = stripInlineAnswerKeyPipeJunk(normalizeWhitespace(m[2]));
    }
  }

  return {
    id: `q${qNum}`,
    number: qNum,
    type: 'detail',
    question: stripInlineAnswerKeyPipeJunk(questionText),
    options,
    correctAnswer: mcqEntry.correctAnswer || null,
    explanationVi: mcqEntry.explanationVi || '',
  };
}

function extractPart2Passage(part2Text) {
  if (!part2Text) return '';
  const withoutHeader = part2Text.replace(/^\s*PART\s*(?:2|II)\b[^\n]*\n?/i, '').trim();
  const q8Match = withoutHeader.match(/(?:^|\n)\s*(?:Question|Câu)\s*8\b/i);
  if (q8Match && q8Match.index !== undefined) {
    return withoutHeader.slice(0, q8Match.index).trim();
  }
  return '';
}

function parseMatchingFromChunk(chunkText, matchingEntry = {}) {
  const prompts = [];
  const options = {};
  const ansMap = matchingEntry.answers || {};
  const pairExps = matchingEntry.pairExplanations || {};

  const rawLines = String(chunkText || '').split('\n');
  const firstTableIdx = rawLines.findIndex(
    (line) => line.includes('\t|\t') || /^\s*1\s*[.)]\s*/.test(line)
  );

  const instructionLines = firstTableIdx > 0 ? rawLines.slice(0, firstTableIdx) : [];
  const tableLines = firstTableIdx >= 0 ? rawLines.slice(firstTableIdx) : rawLines;
  const instruction = normalizeWhitespace(instructionLines.join(' ').replace(/\t\|\t/g, ' '));

  const leftLines = [];
  const rightLines = [];
  for (const line of tableLines) {
    if (line.includes('\t|\t')) {
      const [leftPart, ...restParts] = line.split('\t|\t');
      const lTrim = leftPart.replace(/[ \t]+/g, ' ').trim();
      const rTrim = restParts.join(' ').replace(/[ \t]+/g, ' ').trim();
      if (lTrim) leftLines.push(lTrim);
      if (rTrim) rightLines.push(rTrim);
    } else {
      const trimmed = line.replace(/[ \t]+/g, ' ').trim();
      if (!trimmed) continue;
      if (/^[1-4]\s*[.)]\s*/.test(trimmed)) {
        leftLines.push(trimmed);
      } else if (/^[A-F]\s*[.)]\s*/.test(trimmed)) {
        rightLines.push(trimmed);
      } else if (rightLines.length > 0 && leftLines.length === 0) {
        rightLines.push(trimmed);
      } else {
        leftLines.push(trimmed);
      }
    }
  }

  const leftMatches = [
    ...leftLines
      .join('\n')
      .matchAll(/(?:^|\n)\s*([1-4])\s*[.)]\s*([\s\S]*?)(?=(?:\n\s*[1-4]\s*[.)]\s*)|$)/g),
  ];
  const rightMatches = [
    ...rightLines
      .join('\n')
      .matchAll(/(?:^|\n)\s*([A-F])\s*[.)]\s*([\s\S]*?)(?=(?:\n\s*[A-F]\s*[.)]\s*)|$)/g),
  ];

  const usedAnswers = new Set();
  for (let i = 1; i <= 4; i += 1) {
    const found = leftMatches.find((m) => Number(m[1]) === i);
    const ans = ansMap[i] || null;
    if (ans) usedAnswers.add(ans);
    prompts.push({
      id: i,
      index: i,
      text: found ? stripInlineAnswerKeyPipeJunk(normalizeWhitespace(found[2])) : '',
      correctAnswer: ans,
      explanationVi: pairExps[i] || '',
    });
  }

  const unusedLetters = [];
  for (const letter of ['A', 'B', 'C', 'D', 'E', 'F']) {
    const found = rightMatches.find((m) => m[1].toUpperCase() === letter);
    options[letter] = found ? stripInlineAnswerKeyPipeJunk(normalizeWhitespace(found[2])) : '';
    if (!usedAnswers.has(letter) && options[letter]) {
      unusedLetters.push(`${letter} ("${options[letter]}")`);
    }
  }

  const distractors =
    unusedLetters.length > 0
      ? `Các phương án dư không phù hợp về ngữ pháp hoặc ngữ cảnh: ${unusedLetters.join(' và ')}.`
      : '';

  return { instruction, prompts, options, distractors };
}

function extractPart4Cloze(part4Text, shortKeyMap = {}) {
  let rawText = String(part4Text || '')
    .replace(/^\s*PART\s*(?:4|IV)\b[^\n]*\n?/i, '')
    .replace(/^\s*(?:Read the text|Questions?\s*21)[^\n]*\n?/i, '')
    .trim();

  let blankIdx = 0;
  let normalizedText = rawText
    .replace(/\t\|\t/g, ' ')
    .replace(
      /(?:\(\s*(?:2[1-5]|[1-5])\s*\)\s*_{2,}|_{2,}\s*\(\s*(?:2[1-5]|[1-5])\s*\)|\[\s*(?:2[1-5]|[1-5])\s*\]|\(\s*(?:2[1-5])\s*\))/g,
      () => {
        blankIdx += 1;
        return `{{${Math.min(5, blankIdx)}}}`;
      }
    );

  normalizedText = normalizedText
    .split(/\n{2,}/)
    .map((para) => normalizeMultilineText(para).replace(/\n/g, ' '))
    .filter(Boolean)
    .join('\n\n');

  const blanks = [1, 2, 3, 4, 5].map((id) => {
    const qNum = 20 + id;
    const entry = shortKeyMap[qNum] || {};
    const ans = entry.correctAnswer || '';
    const accept =
      Array.isArray(entry.accept) && entry.accept.length > 0
        ? entry.accept
        : ans
          ? [ans]
          : [];
    return {
      id,
      index: id,
      number: qNum,
      correctAnswer: ans,
      accept,
      focus: 'Collocation / Grammar',
      explanationVi: entry.explanationVi || '',
    };
  });

  return {
    text: normalizedText,
    blanks,
  };
}

export function parseTiengAnhExamText(
  rawText,
  { fileName = 'DE_VSAT_TIENG_ANH.pdf', examNumber = 1, pdfUrl = null } = {}
) {
  const paddedNum = String(examNumber).padStart(3, '0');
  const examId = `tieng-anh-${paddedNum}`;
  const examCode = `Đề ${paddedNum}`;
  const examTitle = `Đề thi V-SAT Tiếng Anh ${paddedNum}`;

  const { examBody, answerBody } = splitExamAndAnswerKey(rawText);
  const inferType = (qNum) => {
    if ((qNum >= 1 && qNum <= 7) || qNum === 8 || qNum === 9) return 'tf';
    if (qNum >= 10 && qNum <= 15) return 'mcq';
    if (qNum >= 16 && qNum <= 20) return 'matching';
    if (qNum >= 21 && qNum <= 25) return 'short';
    return null;
  };
  const { tf, mcq, matching, short } = parseAnswerKey(answerBody, inferType);

  const { part1Text, part2Text, part3Text, part4Text } = splitTiengAnhParts(examBody);
  const part1Chunks = part1Text ? splitQuestionChunks(part1Text).chunks : {};
  const part2Chunks = part2Text ? splitQuestionChunks(part2Text).chunks : {};
  const part3Chunks = part3Text ? splitQuestionChunks(part3Text).chunks : {};

  // Part 1: Questions 1–7 (Short notices/messages T/F)
  const part1Items = [];
  if (part1Text) {
    for (let qNum = 1; qNum <= 7; qNum += 1) {
      if (!part1Chunks[qNum]) continue;
      const { passageText, statements } = parseTfStatementsFromChunk(
        part1Chunks[qNum],
        qNum,
        tf[qNum]
      );
      part1Items.push({
        code: `tf_e${paddedNum}_${String(qNum).padStart(2, '0')}`,
        id: `${examId}-p1-q${qNum}`,
        examId,
        source: examTitle,
        kind: 'notice',
        number: qNum,
        title: `Question ${qNum} (${examCode})`,
        text: passageText,
        statements,
      });
    }
  }

  // Part 2: Academic reading passage (Q8–Q9 T/F + Q10–Q15 MCQ)
  const part2Items = [];
  if (part2Text) {
    const passageText = extractPart2Passage(part2Text).replace(/\t\|\t/g, ' ').trim();
    const tfGroups = [8, 9]
      .filter((qNum) => Boolean(part2Chunks[qNum]))
      .map((qNum) => {
        const parsed = parseTfStatementsFromChunk(part2Chunks[qNum], qNum, tf[qNum]);
        return {
          id: `q${qNum}`,
          number: qNum,
          paragraph: qNum - 7,
          statements: parsed.statements,
        };
      });

    const mcqList = [10, 11, 12, 13, 14, 15]
      .filter((qNum) => Boolean(part2Chunks[qNum]))
      .map((qNum) => parseMcqFromChunk(part2Chunks[qNum], qNum, mcq[qNum]));

    if (passageText && (tfGroups.length > 0 || mcqList.length > 0)) {
      part2Items.push({
        code: `rd_e${paddedNum}_01`,
        id: `${examId}-p2`,
        examId,
        source: examTitle,
        title: `Reading Passage (${examCode})`,
        paragraphs: passageText.split(/\n{2,}/).filter(Boolean),
        tfGroups,
        mcq: mcqList,
      });
    }
  }

  // Part 3: Questions 16–20 (5 matching 4x6 items)
  const categories = [
    'social',
    'cause-effect',
    'inversion-conditional',
    'relative-clause',
    'cleft',
  ];
  const part3Items = [];
  if (part3Text) {
    for (let idx = 0; idx < 5; idx += 1) {
      const qNum = 16 + idx;
      if (!part3Chunks[qNum]) continue;
      const { instruction, prompts, options, distractors } = parseMatchingFromChunk(
        part3Chunks[qNum],
        matching[qNum]
      );
      part3Items.push({
        code: `af_e${paddedNum}_${qNum}`,
        id: `${examId}-p3-q${qNum}`,
        examId,
        source: examTitle,
        number: qNum,
        category: categories[idx],
        title: `Question ${qNum} (${examCode})`,
        instruction: instruction || 'Match each number (1–4) with a suitable letter (A–F).',
        prompts,
        options,
        distractors,
      });
    }
  }

  // Part 4: Questions 21–25 (Open Cloze 5 blanks)
  const part4Items = [];
  if (part4Text) {
    const cloze = extractPart4Cloze(part4Text, short);
    if (cloze.text) {
      part4Items.push({
        code: `wrt_e${paddedNum}_01`,
        id: `${examId}-p4`,
        examId,
        type: 'cloze',
        source: examTitle,
        title: `Open Cloze (${examCode})`,
        text: cloze.text,
        blanks: cloze.blanks,
      });
    }
  }

  return {
    id: examId,
    subjectId: 'english',
    subjectSlug: 'tieng-anh',
    examNumber,
    code: examCode,
    title: examTitle,
    duration: '60 phút • 150 điểm',
    durationSeconds: 60 * 60,
    totalQuestions: 25,
    fileName,
    pdfUrl,
    parts: {
      part1: part1Items,
      part2: part2Items,
      part3: part3Items,
      part4: part4Items,
    },
  };
}
