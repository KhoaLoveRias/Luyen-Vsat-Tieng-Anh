import { countVietnameseWords } from './essayGrader.js';
import { gradePart1, gradePart2, gradePart3, gradePart4 } from './grading.js';

export const MOCK_DURATION_SECONDS = 60 * 60; // 3600s (60 phút)
export const LITERATURE_MOCK_DURATION_SECONDS = 90 * 60; // 5400s (90 phút)

const PART3_ORDER = [
  'social',
  'cause-effect',
  'inversion-conditional',
  'relative-clause',
  'cleft',
];

const PART3_CATEGORY_NAMES = {
  social: 'Giao tiếp xã hội',
  'cause-effect': 'Nguyên nhân – Kết quả',
  'inversion-conditional': 'Đảo ngữ & Câu điều kiện nâng cao',
  'relative-clause': 'Mệnh đề quan hệ',
  cleft: 'Câu chẻ & Mệnh đề cách thức',
};

const MCQ_TYPE_NAMES = {
  vocabulary: 'Từ vựng (Đồng / Trái nghĩa)',
  reference: 'Từ quy chiếu',
  insertion: 'Điền câu vào vị trí [I]–[IV]',
  detail: 'Đọc tìm thông tin chi tiết',
  'not-mentioned': 'Thông tin KHÔNG đề cập',
  'paragraph-summary': 'Tóm tắt đoạn văn',
  inference: 'Đọc hiểu suy luận',
  'passage-summary': 'Tóm tắt ý chính toàn bài',
};

function pickRandom(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildMockFromExamRecord(chosen, subjectConfig = null) {
  if (!chosen) return null;
  if (chosen.mockExam) {
    return JSON.parse(JSON.stringify(chosen.mockExam));
  }
  const parts = chosen.parts;
  if (!parts) return null;

  const subjectId = chosen.subjectId || subjectConfig?.id || 'english';
  const part1Items = JSON.parse(JSON.stringify(parts.part1 || []));
  const part2List = JSON.parse(JSON.stringify(parts.part2 || []));
  const part3Items = JSON.parse(JSON.stringify(parts.part3 || []));
  const part4Item = parts.part4?.[0] ? JSON.parse(JSON.stringify(parts.part4[0])) : null;

  const useClusters = part2List.length > 1 || subjectId === 'literature';
  return {
    id: chosen.id,
    subjectId,
    sourceExamCode: chosen.code,
    sourceExamTitle: chosen.title,
    totalQuestions: chosen.totalQuestions || subjectConfig?.mockQuestionCount || 25,
    durationSeconds: chosen.durationSeconds || subjectConfig?.mockDurationSeconds || MOCK_DURATION_SECONDS,
    part1Items,
    ...(useClusters
      ? { part2Clusters: part2List, part2Item: null }
      : { part2Item: part2List[0] || null, part2Clusters: [] }),
    part3Items,
    part4Item,
  };
}

export function pickFullMockExam(
  exams = [],
  preferredExamId = null,
  prevExam = null,
  subjectConfig = null
) {
  const validExams = (Array.isArray(exams) ? exams : []).filter(
    (e) => Boolean(e?.parts || e?.mockExam)
  );
  if (validExams.length === 0) {
    return null;
  }

  let chosen = null;
  if (preferredExamId) {
    chosen = validExams.find((e) => e.id === preferredExamId) || null;
  }
  if (!chosen) {
    if (validExams.length > 1 && prevExam?.sourceExamId) {
      const pool = validExams.filter((e) => e.id !== prevExam.sourceExamId);
      chosen = pickRandom(pool.length > 0 ? pool : validExams);
    } else {
      chosen = pickRandom(validExams);
    }
  }

  const snapshot = buildMockFromExamRecord(chosen, subjectConfig);
  if (!snapshot) return null;

  const subjectId = snapshot.subjectId || subjectConfig?.id || 'english';
  const defaultDuration =
    subjectConfig?.mockDurationSeconds ||
    (subjectId === 'literature' || subjectId === 'math'
      ? LITERATURE_MOCK_DURATION_SECONDS
      : MOCK_DURATION_SECONDS);
  const defaultQuestions =
    subjectConfig?.mockQuestionCount || (subjectId === 'literature' ? 21 : 25);

  return {
    ...snapshot,
    id: `mock-${subjectId}-${Date.now()}`,
    subjectId,
    sourceExamId: chosen.id,
    sourceExamCode: chosen.code || snapshot.sourceExamCode,
    sourceExamTitle: chosen.title || snapshot.sourceExamTitle,
    totalQuestions: chosen.totalQuestions || snapshot.totalQuestions || defaultQuestions,
    durationSeconds: chosen.durationSeconds || snapshot.durationSeconds || defaultDuration,
  };
}

export function createEmptyMockAnswers(subjectId = 'english', exam = null) {
  const hasClusters =
    Array.isArray(exam?.part2Clusters) && exam.part2Clusters.length > 0;
  const isEssay = exam?.part4Item?.type === 'essay' || subjectId === 'literature';

  if (hasClusters || subjectId === 'literature') {
    const clusterCount = hasClusters ? exam.part2Clusters.length : 2;
    return {
      part1: {},
      part2Clusters: Array.from({ length: clusterCount }, () => ({ tf: {}, mcq: {} })),
      part3: {},
      part4: isEssay ? { text: '' } : {},
    };
  }
  return {
    part1: {},
    part2: { tf: {}, mcq: {} },
    part3: {},
    part4: isEssay ? { text: '' } : {},
  };
}

export function scoreTf4(correctCount) {
  const table = [0, 1, 2, 3, 6];
  return table[correctCount] ?? 0;
}

export function formatScore(num) {
  const safeNum = Number.isFinite(Number(num)) ? Number(num) : 0;
  if (Number.isInteger(safeNum)) return String(safeNum);
  return safeNum.toFixed(1).replace(/\.0$/, '');
}

export function ratePart(score, maxScore) {
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  if (pct < 50) return { label: 'Yếu', tier: 'weak', pct: Math.round(pct) };
  if (pct < 80) return { label: 'Khá', tier: 'fair', pct: Math.round(pct) };
  return { label: 'Tốt', tier: 'good', pct: Math.round(pct) };
}

export function getMockQuestionAnswerStatus(exam, answers) {
  if (!exam) return { statuses: {}, answeredQuestions: 0 };

  const statuses = {};
  let answeredQuestions = 0;

  // Part 1
  const p1Items = exam?.part1Items || [];
  p1Items.forEach((item, idx) => {
    const qNum = item.number ?? idx + 1;
    const ans = answers?.part1?.[idx] || {};
    const statements = item?.statements || [];
    const count = statements.filter((st) => Boolean(ans[st.id])).length;
    if (statements.length > 0 && count === statements.length) {
      statuses[qNum] = 'done';
      answeredQuestions += 1;
    } else if (count > 0) {
      statuses[qNum] = 'partial';
    } else {
      statuses[qNum] = 'empty';
    }
  });

  // Part 2 (either multi-cluster or single passage)
  const p2Clusters = Array.isArray(exam?.part2Clusters) && exam.part2Clusters.length > 0
    ? exam.part2Clusters
    : null;

  if (p2Clusters) {
    p2Clusters.forEach((cluster, cIdx) => {
      const cAns = answers?.part2Clusters?.[cIdx] || { tf: {}, mcq: {} };
      (cluster?.tfGroups || []).forEach((grp) => {
        const gAns = cAns.tf?.[grp.id] || {};
        const statements = grp?.statements || [];
        const count = statements.filter((st) => Boolean(gAns[st.id])).length;
        if (statements.length > 0 && count === statements.length) {
          statuses[grp.number] = 'done';
          answeredQuestions += 1;
        } else if (count > 0) {
          statuses[grp.number] = 'partial';
        } else {
          statuses[grp.number] = 'empty';
        }
      });
      (cluster?.mcq || []).forEach((q) => {
        if (cAns.mcq?.[q.id]) {
          statuses[q.number] = 'done';
          answeredQuestions += 1;
        } else {
          statuses[q.number] = 'empty';
        }
      });
    });
  } else if (exam?.part2Item) {
    (exam.part2Item.tfGroups || []).forEach((grp) => {
      const gAns = answers?.part2?.tf?.[grp.id] || {};
      const statements = grp?.statements || [];
      const count = statements.filter((st) => Boolean(gAns[st.id])).length;
      if (statements.length > 0 && count === statements.length) {
        statuses[grp.number] = 'done';
        answeredQuestions += 1;
      } else if (count > 0) {
        statuses[grp.number] = 'partial';
      } else {
        statuses[grp.number] = 'empty';
      }
    });
    (exam.part2Item.mcq || []).forEach((q) => {
      if (answers?.part2?.mcq?.[q.id]) {
        statuses[q.number] = 'done';
        answeredQuestions += 1;
      } else {
        statuses[q.number] = 'empty';
      }
    });
  }

  // Part 3
  const p3Items = exam?.part3Items || [];
  const p3Base = p1Items.length +
    (p2Clusters
      ? p2Clusters.reduce((s, c) => s + (c.tfGroups?.length || 0) + (c.mcq?.length || 0), 0)
      : (exam?.part2Item?.tfGroups?.length || 0) + (exam?.part2Item?.mcq?.length || 0)) + 1;

  p3Items.forEach((item, idx) => {
    const qNum = item.number ?? p3Base + idx;
    const ans = answers?.part3?.[idx] || {};
    const prompts = item?.prompts || [];
    const count = prompts.filter((p) => Boolean(ans[p.id])).length;
    if (prompts.length > 0 && count === prompts.length) {
      statuses[qNum] = 'done';
      answeredQuestions += 1;
    } else if (count > 0) {
      statuses[qNum] = 'partial';
    } else {
      statuses[qNum] = 'empty';
    }
  });

  // Part 4
  if (exam?.part4Item?.type === 'essay') {
    const qNum = exam.part4Item.number ?? 21;
    const wc = countVietnameseWords(answers?.part4?.text || '');
    if (wc >= 30) {
      statuses[qNum] = 'done';
      answeredQuestions += 1;
    } else if (wc > 0) {
      statuses[qNum] = 'partial';
    } else {
      statuses[qNum] = 'empty';
    }
  } else {
    const blanks = exam?.part4Item?.blanks || [];
    blanks.forEach((b, idx) => {
      const qNum = b.number ?? p3Base + p3Items.length + idx;
      const val = answers?.part4?.[b.id];
      if (typeof val === 'string' && val.trim().length > 0) {
        statuses[qNum] = 'done';
        answeredQuestions += 1;
      } else {
        statuses[qNum] = 'empty';
      }
    });
  }

  return { statuses, answeredQuestions };
}

export function gradeMockExam(exam, answers, options = {}) {
  const isLiterature = exam?.subjectId === 'literature';
  const questionScores = {};

  // Part 1
  let part1Score = 0;
  const part1Max = (exam?.part1Items || []).length * 6;
  const part1WeakKinds = new Map();
  const part1Grades = (exam?.part1Items || []).map((item, idx) => {
    const qNum = item.number ?? idx + 1;
    const res = gradePart1(item, answers?.part1?.[idx] || {});
    const pts = scoreTf4(res.correct);
    part1Score += pts;
    questionScores[qNum] = pts;
    if (pts < 6 && item.kind) {
      part1WeakKinds.set(item.kind, (part1WeakKinds.get(item.kind) || 0) + (6 - pts));
    }
    return res;
  });

  // Part 2
  const hasClusters =
    Array.isArray(exam?.part2Clusters) && exam.part2Clusters.length > 0;
  let part2Score = 0;
  let part2Max = 0;
  let part2TfLost = 0;
  const part2WeakTypes = new Map();
  let part2Grade = null;
  let part2ClusterGrades = null;

  if (hasClusters) {
    part2ClusterGrades = exam.part2Clusters.map((cluster, cIdx) => {
      const cGrade = gradePart2(cluster, answers?.part2Clusters?.[cIdx] || { tf: {}, mcq: {} });
      (cluster?.tfGroups || []).forEach((grp) => {
        part2Max += 6;
        const list = cGrade?.tfResults?.[grp.id] || [];
        const correctCount = list.filter((r) => r.isCorrect).length;
        const pts = scoreTf4(correctCount);
        part2Score += pts;
        questionScores[grp.number] = pts;
        if (pts < 6) part2TfLost += 6 - pts;
      });
      (cluster?.mcq || []).forEach((q, mIdx) => {
        part2Max += 6;
        const r = cGrade?.mcqResults?.[mIdx];
        const pts = r?.isCorrect ? 6 : 0;
        part2Score += pts;
        questionScores[q.number] = pts;
      });
      return cGrade;
    });
  } else if (exam?.part2Item) {
    part2Grade = gradePart2(exam.part2Item, answers?.part2 || {});
    (exam.part2Item.tfGroups || []).forEach((grp) => {
      part2Max += 6;
      const list = part2Grade?.tfResults?.[grp.id] || [];
      const correctCount = list.filter((r) => r.isCorrect).length;
      const pts = scoreTf4(correctCount);
      part2Score += pts;
      questionScores[grp.number] = pts;
      if (pts < 6) part2TfLost += 6 - pts;
    });
    (exam.part2Item.mcq || []).forEach((q, idx) => {
      part2Max += 6;
      const r = part2Grade?.mcqResults?.[idx];
      const pts = r?.isCorrect ? 6 : 0;
      part2Score += pts;
      questionScores[q.number] = pts;
      if (!r?.isCorrect) {
        const label = MCQ_TYPE_NAMES[q.type] || q.type;
        part2WeakTypes.set(label, (part2WeakTypes.get(label) || 0) + 1);
      }
    });
  }

  // Part 3
  let part3Score = 0;
  const part3Items = exam?.part3Items || [];
  const part3Max = part3Items.length * 6;
  const part3WeakCategories = [];
  const p3FallbackBase = (exam?.part1Items?.length || 0) + Math.round(part2Max / 6) + 1;
  const part3Grades = part3Items.map((item, idx) => {
    const qNum = item.number ?? p3FallbackBase + idx;
    const res = gradePart3(item, answers?.part3?.[idx] || {});
    const pts = res.correct * 1.5;
    part3Score += pts;
    questionScores[qNum] = pts;
    if (pts < 6 && item.category) {
      part3WeakCategories.push({
        name: PART3_CATEGORY_NAMES[item.category] || item.category,
        lost: 6 - pts,
      });
    }
    return res;
  });

  // Part 4
  let part4Grade = null;
  let part4Score = 0;
  let part4Max = 30;
  const part4WeakFocuses = [];

  if (exam?.part4Item?.type === 'essay') {
    part4Grade = options.essayGradeResult || gradePart4(exam.part4Item, answers?.part4 || {});
    part4Score = Math.max(0, Math.min(30, Number(part4Grade?.totalScore) || 0));
    questionScores[exam.part4Item.number ?? 21] = part4Score;
    part4Max = 30;
  } else if (exam?.part4Item) {
    part4Grade = gradePart4(exam.part4Item, answers?.part4 || {});
    const blanks = exam.part4Item.blanks || [];
    part4Max = blanks.length * 6;
    blanks.forEach((b, idx) => {
      const qNum = b.number ?? p3FallbackBase + part3Items.length + idx;
      const r = part4Grade?.results?.[idx];
      const pts = r?.isCorrect ? 6 : 0;
      part4Score += pts;
      questionScores[qNum] = pts;
      if (!r?.isCorrect && b.focus) {
        part4WeakFocuses.push(b.focus);
      }
    });
  }

  const maxScore = part1Max + part2Max + part3Max + part4Max || 150;
  const totalScore = Math.round((part1Score + part2Score + part3Score + part4Score) * 4) / 4;

  const partBreakdown = [
    {
      key: 'part1',
      title: isLiterature
        ? 'Part 1: Đọc hiểu Đúng/Sai'
        : exam?.subjectId === 'english'
          ? 'Part 1: Thông báo Đúng/Sai'
          : 'Part 1: Câu hỏi Đúng/Sai',
      score: part1Score,
      maxScore: part1Max,
      ...ratePart(part1Score, part1Max),
    },
    {
      key: 'part2',
      title:
        exam?.subjectId === 'english'
          ? 'Part 2: Đọc hiểu học thuật'
          : 'Part 2: Trắc nghiệm 4 lựa chọn',
      score: part2Score,
      maxScore: part2Max,
      ...ratePart(part2Score, part2Max),
    },
    {
      key: 'part3',
      title: 'Part 3: Ghép nối cột 4×6',
      score: part3Score,
      maxScore: part3Max,
      ...ratePart(part3Score, part3Max),
    },
    {
      key: 'part4',
      title:
        exam?.part4Item?.type === 'essay'
          ? 'Part 4: Tự luận Viết văn'
          : exam?.part4Item?.type === 'short-answer'
            ? 'Part 4: Trả lời ngắn'
            : 'Part 4: Điền từ Open Cloze',
      score: part4Score,
      maxScore: part4Max,
      ...ratePart(part4Score, part4Max),
    },
  ];

  const adviceList = [];
  const sortedByPct = [...partBreakdown].sort((a, b) => a.pct - b.pct);
  const weakOrFair = sortedByPct.filter((p) => p.tier !== 'good');

  if (weakOrFair.length === 0) {
    adviceList.push(
      'Phong độ rất ấn tượng! Cả 4 phần đều đạt mức Tốt (≥ 80%). Hãy tiếp tục duy trì nhịp luyện đề bấm giờ nhé.'
    );
  } else {
    const priorityNames = weakOrFair
      .filter((p) => p.tier === 'weak')
      .map((p) => p.title.split(':')[0]);
    if (priorityNames.length > 0) {
      adviceList.push(
        `Ưu tiên ôn tập ngay ${priorityNames.join(', ')} (đang ở mức Yếu dưới 50%) bằng cách chuyển sang từng tab luyện lẻ tương ứng.`
      );
    } else {
      adviceList.push(
        `Bạn chưa có phần nào bị Yếu, nhưng cần bứt phá ở các phần mức Khá (${weakOrFair
          .map((p) => p.title.split(':')[0])
          .join(', ')}) để nâng tổng điểm.`
      );
    }
  }

  if (part1Score < part1Max * 0.8) {
    adviceList.push(
      'Ở Part 1 (Đúng/Sai 4 ý): Lưu ý thang điểm 1/2/3/6đ — sai 1 ý sẽ mất ngay 3 điểm. Hãy kiểm tra thật kỹ từng nhận định.'
    );
  }
  if (part3Score < part3Max * 0.8) {
    adviceList.push(
      'Ở Part 3 (Ghép nối 4×6): Đọc kỹ cả 6 phương án A–F để loại trừ 2 phương án nhiễu trước khi chốt cặp nối.'
    );
  }
  if (exam?.part4Item?.type === 'essay' && part4Score < part4Max * 0.8) {
    adviceList.push(
      'Ở Part 4 (Viết văn): Đảm bảo viết đúng hình thức 01 đoạn văn, bám sát đúng dạng đề và giữ dung lượng trong vùng 150–200 chữ.'
    );
  }

  return {
    totalScore,
    maxScore,
    overallPct: Math.round((totalScore / maxScore) * 100),
    part1Grades,
    part2Grade,
    part2ClusterGrades,
    part3Grades,
    part4Grade,
    questionScores,
    partBreakdown,
    adviceList,
  };
}

export const VSAT_CONVERSION_TIERS = [
  { rank: 'Top 0.5%', vsatMin: 142, vsatMax: 150, thptMin: 9.25, thptMax: 10 },
  { rank: 'Top 1%', vsatMin: 138, vsatMax: 142, thptMin: 8.75, thptMax: 9.25 },
  { rank: 'Top 2%', vsatMin: 135, vsatMax: 138, thptMin: 8.5, thptMax: 8.75 },
  { rank: 'Top 5%', vsatMin: 129, vsatMax: 135, thptMin: 7.75, thptMax: 8.5 },
  { rank: 'Top 10%', vsatMin: 121.5, vsatMax: 129, thptMin: 7.25, thptMax: 7.75 },
  { rank: 'Top 20%', vsatMin: 112.9, vsatMax: 121.5, thptMin: 6.5, thptMax: 7.25 },
  { rank: 'Top 30%', vsatMin: 105.5, vsatMax: 112.9, thptMin: 5.75, thptMax: 6.5 },
  { rank: 'Top 40%', vsatMin: 99, vsatMax: 105.5, thptMin: 5.5, thptMax: 5.75 },
  { rank: 'Top 50%', vsatMin: 92.5, vsatMax: 99, thptMin: 5, thptMax: 5.5 },
  { rank: 'Top 60%', vsatMin: 86, vsatMax: 92.5, thptMin: 4.75, thptMax: 5 },
  { rank: 'Top 70%', vsatMin: 78.5, vsatMax: 86, thptMin: 4.25, thptMax: 4.75 },
  { rank: 'Top 80%', vsatMin: 70, vsatMax: 78.5, thptMin: 3.75, thptMax: 4.25 },
  { rank: 'Top 90%', vsatMin: 59.5, vsatMax: 70, thptMin: 3.25, thptMax: 3.75 },
  { rank: 'Top >90%', vsatMin: 0, vsatMax: 59.5, thptMin: 0, thptMax: 3.25 },
];

export function convertVsatToScale30(rawScore) {
  const numericScore = Number.isFinite(Number(rawScore)) ? Number(rawScore) : 0;

  if (numericScore <= 0) {
    return {
      vsatScore: 0,
      rank: 'Top >90%',
      thpt10: 0,
      score30: '0.00',
    };
  }

  if (numericScore >= 150) {
    return {
      vsatScore: 150,
      rank: 'Top 0.5%',
      thpt10: 10,
      score30: '30.00',
    };
  }

  const tier =
    VSAT_CONVERSION_TIERS.find(
      (item) => numericScore >= item.vsatMin && numericScore <= item.vsatMax
    ) || VSAT_CONVERSION_TIERS[VSAT_CONVERSION_TIERS.length - 1];

  const thpt10 =
    tier.thptMin +
    ((numericScore - tier.vsatMin) / (tier.vsatMax - tier.vsatMin)) *
      (tier.thptMax - tier.thptMin);

  return {
    vsatScore: numericScore,
    rank: tier.rank,
    thpt10,
    score30: (thpt10 * 3).toFixed(2),
  };
}
