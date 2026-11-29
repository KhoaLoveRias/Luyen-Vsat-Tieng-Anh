export function gradePart1(item, answers = {}) {
  const results = item.statements.map((st) => {
    const userAnswer = answers[st.id] ?? null;
    const isCorrect = userAnswer === st.answer;
    return {
      id: st.id,
      userAnswer,
      correctAnswer: st.answer,
      isCorrect,
    };
  });
  const correct = results.filter((r) => r.isCorrect).length;
  return { correct, total: item.statements.length, results };
}

export function gradePart2(item, answers = {}) {
  const tfAns = answers.tf || {};
  const mcqAns = answers.mcq || {};

  const tfResults = {};
  let correct = 0;
  let total = 0;

  for (const group of item.tfGroups) {
    const gMap = tfAns[group.id] || {};
    tfResults[group.id] = group.statements.map((st) => {
      total += 1;
      const userAnswer = gMap[st.id] ?? null;
      const isCorrect = userAnswer === st.answer;
      if (isCorrect) correct += 1;
      return {
        id: st.id,
        userAnswer,
        correctAnswer: st.answer,
        isCorrect,
      };
    });
  }

  const mcqResults = item.mcq.map((q) => {
    total += 1;
    const userAnswer = mcqAns[q.id] ?? null;
    const isCorrect = userAnswer === q.answer;
    if (isCorrect) correct += 1;
    return {
      id: q.id,
      userAnswer,
      correctAnswer: q.answer,
      isCorrect,
    };
  });

  return { correct, total, tfResults, mcqResults };
}

export function gradePart3(item, answers = {}) {
  const results = item.prompts.map((p) => {
    const userAnswer = answers[p.id] ?? '';
    const isCorrect = userAnswer === p.answer;
    return {
      id: p.id,
      userAnswer,
      correctAnswer: p.answer,
      isCorrect,
    };
  });
  const correct = results.filter((r) => r.isCorrect).length;
  return { correct, total: item.prompts.length, results };
}

export function gradePart4(item, answers = {}) {
  const results = item.blanks.map((b) => {
    const raw = typeof answers[b.id] === 'string' ? answers[b.id] : '';
    const trimmed = raw.trim();
    const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');
    const acceptList = b.accept.map((a) => a.trim().toLowerCase().replace(/\s+/g, ' '));
    const requiresSingleWord = !acceptList.some((a) => /\s/.test(a));
    const isSingleWord = normalized.length > 0 && (!requiresSingleWord || !/\s/.test(normalized));
    const isCorrect = isSingleWord && acceptList.includes(normalized);
    return {
      id: b.id,
      userAnswer: trimmed,
      correctAnswer: b.answer,
      accept: b.accept,
      isSingleWord,
      isCorrect,
    };
  });
  const correct = results.filter((r) => r.isCorrect).length;
  return { correct, total: item.blanks.length, results };
}

export function countAnswered(partKey, item, answers = {}) {
  if (!item) return { answered: 0, total: 0 };

  if (partKey === 'part1') {
    const answered = item.statements.filter((st) => Boolean(answers[st.id])).length;
    return { answered, total: item.statements.length };
  }

  if (partKey === 'part2') {
    const tfAns = answers.tf || {};
    const mcqAns = answers.mcq || {};
    let answered = 0;
    let total = 0;
    for (const grp of item.tfGroups) {
      const gMap = tfAns[grp.id] || {};
      total += grp.statements.length;
      answered += grp.statements.filter((st) => Boolean(gMap[st.id])).length;
    }
    total += item.mcq.length;
    answered += item.mcq.filter((q) => Boolean(mcqAns[q.id])).length;
    return { answered, total };
  }

  if (partKey === 'part3') {
    const answered = item.prompts.filter((p) => Boolean(answers[p.id])).length;
    return { answered, total: item.prompts.length };
  }

  if (partKey === 'part4') {
    const answered = item.blanks.filter(
      (b) => typeof answers[b.id] === 'string' && answers[b.id].trim().length > 0
    ).length;
    return { answered, total: item.blanks.length };
  }

  return { answered: 0, total: 0 };
}
