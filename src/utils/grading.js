import { countVietnameseWords, formatRubricToText, gradeEssayOfflineFallback, runTier1EssayCheck } from './essayGrader.js';
import { getStatementAnswer } from './examStore.js';
import { gradeShortAnswer } from './shortAnswerGrader.js';

export function gradePart1(item, answers = {}) {
  const results = (item?.statements || []).map((st) => {
    const userAnswer = answers[st.id] ?? null;
    const correctAnswer = getStatementAnswer(st);
    const isCorrect = Boolean(correctAnswer) && userAnswer === correctAnswer;
    return {
      id: st.id,
      userAnswer,
      correctAnswer,
      isCorrect,
    };
  });
  const correct = results.filter((r) => r.isCorrect).length;
  return { correct, total: results.length, results };
}

export function gradePart2(item, answers = {}) {
  const tfAns = answers.tf || {};
  const mcqAns = answers.mcq || {};

  const tfResults = {};
  let correct = 0;
  let total = 0;

  for (const group of item?.tfGroups || []) {
    const gMap = tfAns[group.id] || {};
    tfResults[group.id] = (group.statements || []).map((st) => {
      total += 1;
      const userAnswer = gMap[st.id] ?? null;
      const correctAnswer = getStatementAnswer(st);
      const isCorrect = Boolean(correctAnswer) && userAnswer === correctAnswer;
      if (isCorrect) correct += 1;
      return {
        id: st.id,
        userAnswer,
        correctAnswer,
        isCorrect,
      };
    });
  }

  const mcqResults = (item?.mcq || []).map((q) => {
    total += 1;
    const userAnswer = mcqAns[q.id] ?? null;
    const correctAnswer = q.correctAnswer ?? q.answer ?? null;
    const isCorrect = Boolean(correctAnswer) && userAnswer === correctAnswer;
    if (isCorrect) correct += 1;
    return {
      id: q.id,
      userAnswer,
      correctAnswer,
      isCorrect,
    };
  });

  return { correct, total, tfResults, mcqResults };
}

export function gradePart3(item, answers = {}) {
  const results = (item?.prompts || []).map((p) => {
    const userAnswer = answers[p.id] ?? '';
    const correctAnswer = p.correctAnswer ?? p.answer ?? '';
    const isCorrect = Boolean(correctAnswer) && userAnswer === correctAnswer;
    return {
      id: p.id,
      userAnswer,
      correctAnswer,
      isCorrect,
    };
  });
  const correct = results.filter((r) => r.isCorrect).length;
  return { correct, total: results.length, results };
}

function normalizeShortValue(str) {
  return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function gradePart4(item, answers = {}) {
  if (item?.type === 'essay') {
    const text = typeof answers?.text === 'string' ? answers.text : '';
    const t1 = runTier1EssayCheck(text, item.prompt || '');
    if (!t1.passed) {
      return { ...t1.result, correct: 0, total: 30 };
    }
    const res = gradeEssayOfflineFallback({
      prompt: item.prompt || '',
      rubric: item.rubric,
      keywords: item.keywords || [],
      outlineHint: item.outlineHint || '',
      essayText: text,
      wordCount: t1.wordCount,
      paragraphCount: t1.paragraphCount,
    });
    return { ...res, correct: res.totalScore, total: res.maxScore || 30 };
  }

  const blanks = Array.isArray(item?.blanks) ? item.blanks : [];
  const isShortAnswer = item?.type === 'short-answer';

  if (isShortAnswer) {
    const results = blanks.map((b) => {
      const raw = answers[b.id] !== undefined && answers[b.id] !== null ? String(answers[b.id]) : '';
      const trimmed = raw.trim();
      const graded = gradeShortAnswer(raw, {
        correctAnswer: b.correctAnswer,
        answer: b.answer,
        tolerance: b.tolerance,
        acceptedAnswers: b.acceptedAnswers,
        accept: b.accept,
      });
      const rawAccept = [
        ...(graded.expectedAnswer !== '' ? [graded.expectedAnswer] : []),
        ...(Array.isArray(b.acceptedAnswers) ? b.acceptedAnswers : []),
        ...(Array.isArray(b.accept) ? b.accept : []),
      ];
      return {
        id: b.id,
        userAnswer: trimmed,
        normalizedInput: graded.normalizedInput,
        correctAnswer: graded.expectedAnswer,
        tolerance: graded.tolerance,
        accept: rawAccept,
        isSingleWord: true,
        isCorrect: graded.isCorrect,
      };
    });
    const correct = results.filter((r) => r.isCorrect).length;
    return { correct, total: blanks.length, results };
  }

  const results = blanks.map((b) => {
    const raw = typeof answers[b.id] === 'string' ? answers[b.id] : '';
    const trimmed = raw.trim();
    const rawNormalized = normalizeShortValue(trimmed);
    const normalized = rawNormalized.replace(/^[.,!?;:'"]+|[.,!?;:'"]+$/g, '');
    const stdAnswer = b.correctAnswer ?? b.answer ?? '';
    const rawAccept = [
      ...(stdAnswer ? [stdAnswer] : []),
      ...(Array.isArray(b.accept) ? b.accept : []),
    ];
    const acceptList = Array.from(new Set(rawAccept.map(normalizeShortValue).filter(Boolean)));
    const requiresSingleWord = !acceptList.some((a) => /\s/.test(a));
    const isSingleWord = normalized.length > 0 && (!requiresSingleWord || !/\s/.test(normalized));
    const isCorrect = isSingleWord && acceptList.includes(normalized);
    return {
      id: b.id,
      userAnswer: trimmed,
      correctAnswer: stdAnswer,
      accept: rawAccept,
      isSingleWord,
      isCorrect,
    };
  });
  const correct = results.filter((r) => r.isCorrect).length;
  return { correct, total: blanks.length, results };
}

export function countAnswered(partKey, item, answers = {}) {
  if (!item) return { answered: 0, total: 0 };

  if (partKey === 'part1') {
    const statements = item.statements || [];
    const answered = statements.filter((st) => Boolean(answers[st.id])).length;
    return { answered, total: statements.length };
  }

  if (partKey === 'part2') {
    const tfAns = answers.tf || {};
    const mcqAns = answers.mcq || {};
    let answered = 0;
    let total = 0;
    for (const grp of item.tfGroups || []) {
      const gMap = tfAns[grp.id] || {};
      total += (grp.statements || []).length;
      answered += (grp.statements || []).filter((st) => Boolean(gMap[st.id])).length;
    }
    total += (item.mcq || []).length;
    answered += (item.mcq || []).filter((q) => Boolean(mcqAns[q.id])).length;
    return { answered, total };
  }

  if (partKey === 'part3') {
    const prompts = item.prompts || [];
    const answered = prompts.filter((p) => Boolean(answers[p.id])).length;
    return { answered, total: prompts.length };
  }

  if (partKey === 'part4') {
    if (item?.type === 'essay') {
      const wc = countVietnameseWords(answers?.text || '');
      return { answered: wc > 0 ? 1 : 0, total: 1, wordCount: wc };
    }
    const blanks = Array.isArray(item?.blanks) ? item.blanks : [];
    const answered = blanks.filter(
      (b) => typeof answers[b.id] === 'string' && answers[b.id].trim().length > 0
    ).length;
    return { answered, total: blanks.length };
  }

  return { answered: 0, total: 0 };
}
