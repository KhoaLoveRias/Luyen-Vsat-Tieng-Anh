import { parseAnswerKey, splitExamAndAnswerKey } from './answerKeyParser.mjs';
import {
  normalizeWhitespace,
  splitQuestionChunks,
  stripInlineAnswerKeyPipeJunk,
} from './textCleaner.mjs';

function splitFourParts(examBody = '') {
  const text = String(examBody || '');
  const markers = [
    { key: 'part1Text', regex: /(?:^|\n)\s*(?:PHẦN|PART)\s*(?:I(?!I|V)|1)\b[^\n]*/im },
    { key: 'part2Text', regex: /(?:^|\n)\s*(?:PHẦN|PART)\s*(?:II(?!I)|2)\b[^\n]*/im },
    { key: 'part3Text', regex: /(?:^|\n)\s*(?:PHẦN|PART)\s*(?:III|3)\b[^\n]*/im },
    { key: 'part4Text', regex: /(?:^|\n)\s*(?:PHẦN|PART)\s*(?:IV|4)\b[^\n]*/im },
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

function parseTfStatementsFromChunk(chunkText, tfKeyEntry = {}) {
  const letterToIdx = { a: 1, b: 2, c: 3, d: 4, 1: 1, 2: 2, 3: 3, 4: 4 };
  const ansMap = tfKeyEntry.answers || {};
  const expMap = tfKeyEntry.explanations || {};
  const conflicts = Array.isArray(tfKeyEntry.conflicts) ? tfKeyEntry.conflicts : [];

  const cleanedChunk = String(chunkText || '')
    .replace(/\t\|\t(?:Đúng(?:\t\|\t|\s+)Sai|T(?:\t\|\t|\s+)F)\s*$/gim, '')
    .replace(/\t\|\t/g, ' ')
    .replace(/^(?:Thông tin|Đúng\s+Sai)\s*$/gim, '')
    .replace(/\s+Đúng\s+Sai\s*(?=\n|$)/gi, '')
    .trim();

  const stmtRegex =
    /(?:^|\n)\s*([a-dA-D1-4])\s*[).]\s*([\s\S]*?)(?=(?:\n\s*[a-dA-D1-4]\s*[).]\s*)|$)/g;
  const matches = [...cleanedChunk.matchAll(stmtRegex)];

  let passageText = cleanedChunk;
  if (matches.length > 0) {
    passageText = cleanedChunk.slice(0, matches[0].index).trim();
  }
  passageText = stripInlineAnswerKeyPipeJunk(passageText.replace(/\s+Đúng\s+Sai\s*$/i, '').trim());

  const statements = [1, 2, 3, 4].map((idx) => {
    const found = matches.find((m) => letterToIdx[m[1].toLowerCase()] === idx);
    const stText = found
      ? stripInlineAnswerKeyPipeJunk(normalizeWhitespace(found[2]))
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
    passageText,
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

function parseMatchingFromChunk(chunkText, matchingEntry = {}) {
  const prompts = [];
  const options = {};
  const ansMap = matchingEntry.answers || {};
  const pairExps = matchingEntry.pairExplanations || {};

  const rawLines = String(chunkText || '').split('\n');
  const firstTableIdx = rawLines.findIndex(
    (line) => line.includes('\t|\t') || /^\s*1\s*[.)]\s*/.test(line)
  );

  const preTableLines = firstTableIdx > 0 ? rawLines.slice(0, firstTableIdx) : [];
  const tableLines = firstTableIdx >= 0 ? rawLines.slice(firstTableIdx) : rawLines;
  const preTableText = preTableLines
    .map((l) => l.replace(/\t\|\t/g, ' ').replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');

  let instruction = '';
  let passage = '';
  if (preTableText) {
    if (/^Ghép\s+mỗi/i.test(preTableText) && preTableText.length <= 160) {
      instruction = normalizeWhitespace(preTableText);
    } else {
      passage = preTableText;
    }
  }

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
      ? `2 phương án nhiễu không phù hợp: ${unusedLetters.join(' và ')}.`
      : '';

  return { instruction, passage, prompts, options, distractors };
}

export function createGeneralVsatParser({
  subjectId,
  subjectSlug,
  subjectName,
  codePrefix,
  durationSeconds = 60 * 60,
}) {
  return function parseGeneralExamText(
    rawText,
    { fileName = `DE_VSAT_${subjectSlug}.pdf`, examNumber = 1, pdfUrl = null } = {}
  ) {
    const paddedNum = String(examNumber).padStart(3, '0');
    const examId = `${subjectSlug}-${paddedNum}`;
    const examCode = `Đề ${paddedNum}`;
    const examTitle = `Đề thi V-SAT ${subjectName} ${paddedNum}`;

    const { examBody, answerBody } = splitExamAndAnswerKey(rawText);
    const { part1Text, part2Text, part3Text, part4Text } = splitFourParts(examBody);

    const p1Ordered = part1Text ? splitQuestionChunks(part1Text).ordered : [];
    const p2Ordered = part2Text ? splitQuestionChunks(part2Text).ordered : [];
    const p3Ordered = part3Text ? splitQuestionChunks(part3Text).ordered : [];
    const p4Ordered = part4Text ? splitQuestionChunks(part4Text).ordered : [];

    const p1Nums = new Set(p1Ordered.map((q) => q.number));
    const p2Nums = new Set(p2Ordered.map((q) => q.number));
    const p3Nums = new Set(p3Ordered.map((q) => q.number));
    const p4Nums = new Set(p4Ordered.map((q) => q.number));

    const inferType = (qNum) => {
      if (p1Nums.has(qNum)) return 'tf';
      if (p2Nums.has(qNum)) return 'mcq';
      if (p3Nums.has(qNum)) return 'matching';
      if (p4Nums.has(qNum)) return 'short';
      return null;
    };

    const { tf, mcq, matching, short } = parseAnswerKey(answerBody, inferType);

    // Part 1: True/False 4 statements
    const part1Items = p1Ordered.map(({ number: qNum, body }) => {
      const { passageText, statements } = parseTfStatementsFromChunk(body, tf[qNum]);
      return {
        code: `${codePrefix}_tf_e${paddedNum}_${String(qNum).padStart(2, '0')}`,
        id: `${examId}-p1-q${qNum}`,
        examId,
        source: examTitle,
        kind: 'question',
        number: qNum,
        title: `Câu ${String(qNum).padStart(2, '0')} (${examCode})`,
        text: passageText,
        statements,
      };
    });

    // Part 2: MCQ A/B/C/D (with optional shared passage before first question)
    const part2Items = [];
    if (p2Ordered.length > 0) {
      const firstQ = p2Ordered[0].number;
      const cleanedP2 = part2Text
        .replace(/^\s*(?:PHẦN|PART)\s*(?:II|2)\b[^\n]*\n?/i, '')
        .trim();
      const qMatch = cleanedP2.match(new RegExp(`(?:^|\\n)\\s*(?:Câu|Question|Q)\\s*${firstQ}\\b`, 'i'));
      const passage = qMatch && qMatch.index !== undefined ? cleanedP2.slice(0, qMatch.index).trim() : '';

      part2Items.push({
        code: `${codePrefix}_rd_e${paddedNum}_01`,
        id: `${examId}-p2`,
        examId,
        source: examTitle,
        title: `Trắc nghiệm 4 lựa chọn (${examCode})`,
        paragraphs: passage ? passage.split(/\n{2,}/).filter(Boolean) : [],
        tfGroups: [],
        mcq: p2Ordered.map(({ number: qNum, body }) =>
          parseMcqFromChunk(body, qNum, mcq[qNum])
        ),
      });
    }

    // Part 3: Matching 4x6
    const part3Items = p3Ordered.map(({ number: qNum, body }) => {
      const { instruction, passage, prompts, options, distractors } = parseMatchingFromChunk(
        body,
        matching[qNum]
      );
      return {
        code: `${codePrefix}_af_e${paddedNum}_${qNum}`,
        id: `${examId}-p3-q${qNum}`,
        examId,
        source: examTitle,
        number: qNum,
        category: 'reading-match',
        title: `Câu ${qNum} (${examCode})`,
        instruction:
          instruction || 'Ghép mỗi nội dung ở cột trái (1–4) với lựa chọn phù hợp ở cột phải (A–F).',
        ...(passage ? { passage } : {}),
        prompts,
        options,
        distractors,
      };
    });

    // Part 4: Short answer questions
    const part4Items = [];
    if (p4Ordered.length > 0) {
      const blanks = p4Ordered.map(({ number: qNum, body }, idx) => {
        const entry = short[qNum] || {};
        const ans = entry.correctAnswer || '';
        const accept =
          Array.isArray(entry.accept) && entry.accept.length > 0
            ? entry.accept
            : ans
              ? [ans]
              : [];
        return {
          id: idx + 1,
          index: idx + 1,
          number: qNum,
          prompt: stripInlineAnswerKeyPipeJunk(normalizeWhitespace(body)),
          correctAnswer: ans,
          accept,
          focus: 'Trả lời ngắn',
          explanationVi: entry.explanationVi || '',
        };
      });

      part4Items.push({
        code: `${codePrefix}_wrt_e${paddedNum}_01`,
        id: `${examId}-p4`,
        examId,
        type: 'short-answer',
        source: examTitle,
        title: `Trả lời ngắn (${examCode})`,
        text: '',
        blanks,
      });
    }

    const durationMins = Math.round(durationSeconds / 60);
    const totalQuestions =
      part1Items.length +
      p2Ordered.length +
      part3Items.length +
      (part4Items[0]?.blanks?.length || 0);

    return {
      id: examId,
      subjectId,
      subjectSlug,
      examNumber,
      code: examCode,
      title: examTitle,
      duration: `${durationMins} phút • 150 điểm`,
      durationSeconds,
      totalQuestions,
      fileName,
      pdfUrl,
      parts: {
        part1: part1Items,
        part2: part2Items,
        part3: part3Items,
        part4: part4Items,
      },
    };
  };
}
