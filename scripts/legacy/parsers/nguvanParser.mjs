import {
  parseAnswerKey,
  parseLiteratureRubric,
  splitExamAndAnswerKey,
} from './answerKeyParser.mjs';
import {
  normalizeWhitespace,
  splitQuestionChunks,
  stripInlineAnswerKeyPipeJunk,
  stripTrailingSectionHeaders,
} from './textCleaner.mjs';

function collapseInlineWhitespace(str = '') {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function splitNguVanParts(examBody = '') {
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

function selectConsecutiveNumberedMatches(matches = []) {
  if (matches.length < 4) return [];
  for (let start = matches.length - 4; start >= 0; start -= 1) {
    const slice = matches.slice(start, start + 4);
    if (
      Number(slice[0][1]) === 1 &&
      Number(slice[1][1]) === 2 &&
      Number(slice[2][1]) === 3 &&
      Number(slice[3][1]) === 4
    ) {
      return slice;
    }
  }
  return [];
}

function parseStatementsFromChunk(chunkText, tfKeyEntry = {}) {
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

  const letterRegex =
    /(?:^|\n)\s*([a-dA-D])\s*[).]\s+([\s\S]*?)(?=(?:\n\s*[a-dA-D]\s*[).]\s+)|$)/g;
  const letterMatches = [...cleanedChunk.matchAll(letterRegex)];
  const distinctLetters = new Set(letterMatches.map((m) => m[1].toLowerCase()));

  let selectedMatches = [];
  if (distinctLetters.size === 4) {
    selectedMatches = letterMatches;
  } else {
    const numRegex =
      /(?:^|\n)\s*([1-4])\s*[).]\s+(?!\d)([\s\S]*?)(?=(?:\n\s*[1-4]\s*[).]\s+(?!\d))|$)/g;
    const numMatches = [...cleanedChunk.matchAll(numRegex)];
    selectedMatches = selectConsecutiveNumberedMatches(numMatches);
    if (selectedMatches.length === 0 && letterMatches.length > 0) {
      selectedMatches = letterMatches;
    }
  }

  let passageText = cleanedChunk;
  if (selectedMatches.length > 0) {
    passageText = cleanedChunk.slice(0, selectedMatches[0].index).trim();
  }
  passageText = stripInlineAnswerKeyPipeJunk(passageText.replace(/\s+Đúng\s+Sai\s*$/i, '').trim());

  const statements = [1, 2, 3, 4].map((idx) => {
    const found = selectedMatches.find((m) => letterToIdx[m[1].toLowerCase()] === idx);
    const stText = found
      ? stripInlineAnswerKeyPipeJunk(collapseInlineWhitespace(found[2]))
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
  const lineOptRegex =
    /(?:^|\n)\s*([A-D])\s*[.)]\s+([\s\S]*?)(?=(?:\n\s*[A-D]\s*[.)]\s+)|$)/g;
  let matches = [...cleaned.matchAll(lineOptRegex)];
  if (new Set(matches.map((m) => m[1].toUpperCase())).size < 4) {
    const inlineOptRegex =
      /(?:^|\n|\s)([A-D])\s*[.)]\s+([\s\S]*?)(?=(?:\s+[A-D]\s*[.)]\s+)|$)/g;
    matches = [...cleaned.matchAll(inlineOptRegex)];
  }
  const questionText =
    matches.length > 0
      ? collapseInlineWhitespace(cleaned.slice(0, matches[0].index))
      : collapseInlineWhitespace(cleaned);

  const options = { A: '', B: '', C: '', D: '' };
  for (const m of matches) {
    const key = m[1].toUpperCase();
    if (options[key] !== undefined) {
      options[key] = stripInlineAnswerKeyPipeJunk(collapseInlineWhitespace(m[2]));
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

const CLUSTER_LABEL_LINE_RE =
  /^\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?\d+|Ngữ\s*liệu\s*\d+)\s*(?:[.:–—-]\s*)?$/i;

const CLUSTER_LABEL_PREFIX_RE =
  /^\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?\d+|Ngữ\s*liệu\s*\d+)\b(?:\s*[•·–—:\-.]\s*|\s+(?=Đọc\b))?/i;

const PASSAGE_LEAD_IN_RE =
  /^\s*Đọc\s+(?:đoạn\s+trích|văn\s+bản|ngữ\s+liệu|bài\s+viết|bài\s+thơ|đoạn\s+thơ|đoạn\s+văn)(?:\s+sau)?(?:\s+và\s+trả\s+lời[^:]{0,220}:|\s*[:.])\s*/i;

function cleanPart2PassageText(rawPassage = '') {
  let text = String(rawPassage || '').trim();
  if (!text) return '';

  // Remove leading section headers, cluster labels ("Cụm ngữ liệu 1/2" standalone or inline before lead-in),
  // and leading instructions ("Đọc đoạn trích sau và trả lời các câu hỏi từ Câu ... đến Câu ...:")
  let prev = null;
  while (prev !== text) {
    prev = text;
    text = text
      .replace(/^\s*(?:PHẦN|PART)\s*(?:II|2)\b[^\n]*\n*/i, '')
      .replace(/^\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?\d+|Ngữ\s*liệu\s*\d+)\s*(?:[.:–—-]\s*)?(?:\n+|$)/i, '')
      .replace(CLUSTER_LABEL_PREFIX_RE, '')
      .replace(PASSAGE_LEAD_IN_RE, '')
      .trim();
  }

  return text;
}

function extractClusterPassageFromBlock(blockText, firstQ) {
  const cleanedBlock = String(blockText || '')
    .replace(/^\s*(?:PHẦN|PART)\s*(?:II|2)\b[^\n]*\n?/i, '')
    .trim();

  const qRegex = new RegExp(`(?:^|\\n)\\s*(?:Câu|Question)\\s*${firstQ}\\b`, 'i');
  const qMatch = cleanedBlock.match(qRegex);
  if (qMatch && qMatch.index !== undefined) {
    return cleanPart2PassageText(cleanedBlock.slice(0, qMatch.index));
  }
  return '';
}

function splitPart2Clusters(part2Text) {
  if (!part2Text) return [];
  const source = part2Text.trim();
  const c1Match = source.match(/(?:^|\n)\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?1|Ngữ\s*liệu\s*1)\b[^\n]*/im);
  const c2Match = source.match(/(?:^|\n)\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?2|Ngữ\s*liệu\s*2)\b[^\n]*/im);

  const clusterBlocks = [];
  if (c2Match && c2Match.index !== undefined) {
    const c1Start =
      c1Match && c1Match.index !== undefined && c1Match.index < c2Match.index ? c1Match.index : 0;
    clusterBlocks.push(source.slice(c1Start, c2Match.index).trim());
    clusterBlocks.push(source.slice(c2Match.index).trim());
  } else {
    const q13Match = source.match(/(?:^|\n)\s*(?:Câu|Question)\s*13\b/i);
    if (q13Match && q13Match.index !== undefined) {
      const between = source.slice(0, q13Match.index);
      const passageBreak = between.match(
        /(?:^|\n)\s*(?:Đọc\s+(?:văn bản|ngữ liệu|đoạn trích)[^\n]*)/im
      );
      const splitIdx =
        passageBreak && passageBreak.index !== undefined && passageBreak.index > 30
          ? passageBreak.index
          : q13Match.index;
      clusterBlocks.push(source.slice(0, splitIdx).trim());
      clusterBlocks.push(source.slice(splitIdx).trim());
    } else {
      clusterBlocks.push(source);
    }
  }

  return clusterBlocks
    .map((block) => {
      const { ordered, chunks } = splitQuestionChunks(block);
      const firstQ = ordered[0]?.number;
      const passage = firstQ ? extractClusterPassageFromBlock(block, firstQ) : '';
      return {
        passage,
        ordered,
        chunks,
      };
    })
    .filter((c) => c.ordered.length > 0);
}

function parseMatchingFromChunk(chunkText, matchingEntry = {}) {
  const prompts = [];
  const options = {};
  const ansMap = matchingEntry.answers || {};
  const pairExps = matchingEntry.pairExplanations || {};

  const rawLines = String(chunkText || '').split('\n');
  const firstTableIdx = rawLines.findIndex(
    (line) => line.includes('\t|\t') || /^\s*1\s*[.)]\s+(?!\d)/.test(line)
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
    if (/^(?:Hãy\s+)?(?:Ghép|Nối)\b/i.test(preTableText) && preTableText.length <= 280) {
      instruction = collapseInlineWhitespace(preTableText);
    } else {
      passage = preTableText;
    }
  }

  const leftLines = [];
  const rightLines = [];
  let lastColumn = null;
  for (const line of tableLines) {
    if (line.includes('\t|\t')) {
      const [leftPart, ...restParts] = line.split('\t|\t');
      const lTrim = leftPart.replace(/[ \t]+/g, ' ').trim();
      const rTrim = restParts.join(' ').replace(/[ \t]+/g, ' ').trim();
      if (lTrim) leftLines.push(lTrim);
      if (rTrim) rightLines.push(rTrim);
      if (rTrim && !lTrim) lastColumn = 'right';
      else if (lTrim && !rTrim) lastColumn = 'left';
      else lastColumn = 'both';
    } else {
      const trimmed = line.replace(/[ \t]+/g, ' ').trim();
      if (!trimmed) continue;
      if (/^[1-4]\s*[.)]\s+(?!\d)/.test(trimmed)) {
        leftLines.push(trimmed);
        lastColumn = 'left';
      } else if (/^[A-F]\s*[.)]\s+/.test(trimmed)) {
        rightLines.push(trimmed);
        lastColumn = 'right';
      } else if (lastColumn === 'right') {
        rightLines.push(trimmed);
      } else {
        leftLines.push(trimmed);
      }
    }
  }

  const leftMatches = [
    ...leftLines
      .join('\n')
      .matchAll(/(?:^|\n)\s*([1-4])\s*[.)]\s+(?!\d)([\s\S]*?)(?=(?:\n\s*[1-4]\s*[.)]\s+(?!\d))|$)/g),
  ];
  const rightMatches = [
    ...rightLines
      .join('\n')
      .matchAll(/(?:^|\n)\s*([A-F])\s*[.)]\s+([\s\S]*?)(?=(?:\n\s*[A-F]\s*[.)]\s+)|$)/g),
  ];

  const usedAnswers = new Set();
  for (let i = 1; i <= 4; i += 1) {
    const found = leftMatches.find((m) => Number(m[1]) === i);
    const ans = ansMap[i] || null;
    if (ans) usedAnswers.add(ans);
    prompts.push({
      id: i,
      index: i,
      text: found ? stripInlineAnswerKeyPipeJunk(collapseInlineWhitespace(found[2])) : '',
      correctAnswer: ans,
      explanationVi: pairExps[i] || '',
    });
  }

  const unusedLetters = [];
  for (const letter of ['A', 'B', 'C', 'D', 'E', 'F']) {
    const found = rightMatches.find((m) => m[1].toUpperCase() === letter);
    options[letter] = found ? stripInlineAnswerKeyPipeJunk(collapseInlineWhitespace(found[2])) : '';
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

export function parseNguVanExamText(
  rawText,
  { fileName = 'DE_VSAT_NGU_VAN.pdf', examNumber = 1, pdfUrl = null } = {}
) {
  const paddedNum = String(examNumber).padStart(3, '0');
  const examId = `ngu-van-${paddedNum}`;
  const examCode = `Đề ${paddedNum}`;
  const examTitle = `Đề thi V-SAT Ngữ văn ${paddedNum}`;

  const { examBody, answerBody } = splitExamAndAnswerKey(rawText);
  const { part1Text, part2Text, part3Text, part4Text } = splitNguVanParts(examBody);

  const p1Ordered = part1Text ? splitQuestionChunks(part1Text).ordered : [];
  const p2Clusters = splitPart2Clusters(part2Text);
  const p3Ordered = part3Text ? splitQuestionChunks(part3Text).ordered : [];
  const p4Ordered = part4Text ? splitQuestionChunks(part4Text).ordered : [];

  const p1Nums = new Set(p1Ordered.map((q) => q.number));
  const p2Nums = new Set(p2Clusters.flatMap((c) => c.ordered.map((q) => q.number)));
  const p3Nums = new Set(p3Ordered.map((q) => q.number));

  const inferType = (qNum) => {
    if (p1Nums.has(qNum)) return 'tf';
    if (p2Nums.has(qNum)) return 'mcq';
    if (p3Nums.has(qNum)) return 'matching';
    if (qNum >= 1 && qNum <= 9) return 'tf';
    if (qNum >= 10 && qNum <= 15) return 'mcq';
    if (qNum >= 16 && qNum <= 20) return 'matching';
    return null;
  };

  const { tf, mcq, matching } = parseAnswerKey(answerBody, inferType);
  const rubric = parseLiteratureRubric(answerBody);

  // Part 1
  const part1Items = p1Ordered.map(({ number: qNum, body }) => {
    const { passageText, statements } = parseStatementsFromChunk(body, tf[qNum]);
    return {
      code: `vtf_e${paddedNum}_${String(qNum).padStart(2, '0')}`,
      id: `${examId}-p1-q${qNum}`,
      examId,
      source: examTitle,
      kind: 'informational',
      number: qNum,
      title: `Câu ${String(qNum).padStart(2, '0')} (${examCode})`,
      text: passageText,
      statements,
    };
  });

  // Part 2
  const part2Items = p2Clusters.map((cluster, idx) => {
    const firstQ = cluster.ordered[0]?.number ?? 10;
    const lastQ = cluster.ordered[cluster.ordered.length - 1]?.number ?? firstQ;
    const paragraphs = cluster.passage
      .split(/\n{2,}/)
      .map((p) => cleanPart2PassageText(p))
      .filter((p) => p && !CLUSTER_LABEL_LINE_RE.test(p));
    return {
      code: `vrd_e${paddedNum}_${String(idx + 1).padStart(2, '0')}`,
      id: `${examId}-p2-c${idx + 1}`,
      examId,
      source: examTitle,
      title: `Cụm ngữ liệu ${idx + 1} • Câu ${firstQ}–${lastQ} (${examCode})`,
      paragraphs,
      tfGroups: [],
      mcq: cluster.ordered.map(({ number: qNum, body }) =>
        parseMcqFromChunk(body, qNum, mcq[qNum])
      ),
    };
  });

  // Part 3
  const part3Items = p3Ordered.map(({ number: qNum, body }) => {
    const { instruction, passage, prompts, options, distractors } = parseMatchingFromChunk(
      body,
      matching[qNum]
    );
    return {
      code: `vaf_e${paddedNum}_${qNum}`,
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

  // Part 4 (Essay + structured Rubric)
  const part4Items = [];
  if (part4Text) {
    const essayQ = p4Ordered[0];
    const qNum = essayQ?.number ?? 21;
    const rawPrompt = (
      essayQ
        ? essayQ.body
        : part4Text.replace(/^\s*(?:PHẦN|PART)\s*(?:IV|4)\b[^\n]*\n?/i, '').trim()
    ).replace(/(?:^|\n)\s*(?:ĐÁP\s+ÁN|ANSWER\s+KEY)\b[\s\S]*$/i, '');
    const qPrompt = collapseInlineWhitespace(stripTrailingSectionHeaders(rawPrompt));

    if (qPrompt) {
      part4Items.push({
        code: `vwrt_e${paddedNum}`,
        id: `${examId}-p4-q${qNum}`,
        examId,
        type: 'essay',
        source: examTitle,
        number: qNum,
        title: `Câu ${qNum} — Viết văn (${examCode})`,
        prompt: qPrompt,
        maxWords: rubric?.maxWords || 200,
        explanationVi:
          rubric?.keyNotesVi ||
          (Array.isArray(rubric?.penaltiesVi) ? rubric.penaltiesVi.join(' ') : '') ||
          '',
        rubric,
        keywords: [],
      });
    }
  }

  return {
    id: examId,
    subjectId: 'literature',
    subjectSlug: 'ngu-van',
    examNumber,
    code: examCode,
    title: examTitle,
    duration: '90 phút • 150 điểm',
    durationSeconds: 90 * 60,
    totalQuestions: part1Items.length + part2Items.reduce((s, c) => s + c.mcq.length, 0) + part3Items.length + part4Items.length,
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
