import { gradePart1, gradePart2, gradePart3, gradePart4 } from './grading.js';

export const MOCK_DURATION_SECONDS = 55 * 60; // 3300s (55 phút)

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
  return arr[Math.floor(Math.random() * arr.length)];
}

function sampleUnique(arr, count) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export function generateMockExam(bank) {
  const part1Items = sampleUnique(bank.part1, 7);
  const part2Item = pickRandom(bank.part2);

  const part3Items = PART3_ORDER.map((category) => {
    const pool = bank.part3.filter((item) => item.category === category);
    return pickRandom(pool.length > 0 ? pool : bank.part3);
  });

  const part4Item = pickRandom(bank.part4);

  return {
    id: `mock-${Date.now()}`,
    part1Items,
    part2Item,
    part3Items,
    part4Item,
  };
}

export function createEmptyMockAnswers() {
  return {
    part1: {}, // { [itemIndex]: { 1: 'T', ... } }
    part2: { tf: {}, mcq: {} },
    part3: {}, // { [itemIndex]: { 1: 'A', ... } }
    part4: {}, // { 1: 'word', ... }
  };
}

/**
 * V-SAT True/False 4-statement scoring rule:
 * 0 -> 0, 1 -> 1, 2 -> 2, 3 -> 3, 4 -> 6
 */
export function scoreTf4(correctCount) {
  const table = [0, 1, 2, 3, 6];
  return table[correctCount] ?? 0;
}

export function formatScore(num) {
  if (Number.isInteger(num)) return String(num);
  return num.toFixed(1).replace(/\.0$/, '');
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

  // Q1–Q7: Part 1
  exam.part1Items.forEach((item, idx) => {
    const qNum = idx + 1;
    const ans = answers?.part1?.[idx] || {};
    const count = item.statements.filter((st) => Boolean(ans[st.id])).length;
    if (count === 4) {
      statuses[qNum] = 'done';
      answeredQuestions += 1;
    } else if (count > 0) {
      statuses[qNum] = 'partial';
    } else {
      statuses[qNum] = 'empty';
    }
  });

  // Q8–Q9: Part 2 T/F
  exam.part2Item.tfGroups.forEach((grp) => {
    const gAns = answers?.part2?.tf?.[grp.id] || {};
    const count = grp.statements.filter((st) => Boolean(gAns[st.id])).length;
    if (count === 4) {
      statuses[grp.number] = 'done';
      answeredQuestions += 1;
    } else if (count > 0) {
      statuses[grp.number] = 'partial';
    } else {
      statuses[grp.number] = 'empty';
    }
  });

  // Q10–Q15: Part 2 MCQ
  exam.part2Item.mcq.forEach((q) => {
    const chosen = answers?.part2?.mcq?.[q.id];
    if (chosen) {
      statuses[q.number] = 'done';
      answeredQuestions += 1;
    } else {
      statuses[q.number] = 'empty';
    }
  });

  // Q16–Q20: Part 3 Matching
  exam.part3Items.forEach((item, idx) => {
    const qNum = 16 + idx;
    const ans = answers?.part3?.[idx] || {};
    const count = item.prompts.filter((p) => Boolean(ans[p.id])).length;
    if (count === 4) {
      statuses[qNum] = 'done';
      answeredQuestions += 1;
    } else if (count > 0) {
      statuses[qNum] = 'partial';
    } else {
      statuses[qNum] = 'empty';
    }
  });

  // Q21–Q25: Part 4 Open Cloze
  exam.part4Item.blanks.forEach((b) => {
    const qNum = 20 + b.id;
    const val = answers?.part4?.[b.id];
    if (typeof val === 'string' && val.trim().length > 0) {
      statuses[qNum] = 'done';
      answeredQuestions += 1;
    } else {
      statuses[qNum] = 'empty';
    }
  });

  return { statuses, answeredQuestions };
}

export function gradeMockExam(exam, answers) {
  const questionScores = {};

  // Part 1 (Q1–Q7, max 42)
  let part1Score = 0;
  const part1WeakKinds = new Map();
  const part1Grades = exam.part1Items.map((item, idx) => {
    const res = gradePart1(item, answers?.part1?.[idx] || {});
    const pts = scoreTf4(res.correct);
    part1Score += pts;
    questionScores[idx + 1] = pts;
    if (pts < 6) {
      part1WeakKinds.set(item.kind, (part1WeakKinds.get(item.kind) || 0) + (6 - pts));
    }
    return res;
  });

  // Part 2 (Q8–Q15, max 48)
  const part2Grade = gradePart2(exam.part2Item, answers?.part2 || {});
  let part2Score = 0;
  let part2TfLost = 0;
  const part2WeakTypes = new Map();

  exam.part2Item.tfGroups.forEach((grp) => {
    const list = part2Grade.tfResults[grp.id] || [];
    const correctCount = list.filter((r) => r.isCorrect).length;
    const pts = scoreTf4(correctCount);
    part2Score += pts;
    questionScores[grp.number] = pts;
    if (pts < 6) part2TfLost += 6 - pts;
  });

  exam.part2Item.mcq.forEach((q, idx) => {
    const r = part2Grade.mcqResults[idx];
    const pts = r?.isCorrect ? 6 : 0;
    part2Score += pts;
    questionScores[q.number] = pts;
    if (!r?.isCorrect) {
      const label = MCQ_TYPE_NAMES[q.type] || q.type;
      part2WeakTypes.set(label, (part2WeakTypes.get(label) || 0) + 1);
    }
  });

  // Part 3 (Q16–Q20, max 30)
  let part3Score = 0;
  const part3WeakCategories = [];
  const part3Grades = exam.part3Items.map((item, idx) => {
    const res = gradePart3(item, answers?.part3?.[idx] || {});
    const pts = res.correct * 1.5;
    part3Score += pts;
    questionScores[16 + idx] = pts;
    if (pts < 6) {
      part3WeakCategories.push({
        name: PART3_CATEGORY_NAMES[item.category] || item.category,
        lost: 6 - pts,
      });
    }
    return res;
  });

  // Part 4 (Q21–Q25, max 30)
  const part4Grade = gradePart4(exam.part4Item, answers?.part4 || {});
  let part4Score = 0;
  const part4WeakFocuses = [];
  exam.part4Item.blanks.forEach((b, idx) => {
    const r = part4Grade.results[idx];
    const pts = r?.isCorrect ? 6 : 0;
    part4Score += pts;
    questionScores[21 + idx] = pts;
    if (!r?.isCorrect) {
      part4WeakFocuses.push(b.focus);
    }
  });

  const totalScore = part1Score + part2Score + part3Score + part4Score;

  const partBreakdown = [
    {
      key: 'part1',
      title: 'Part 1: Thông báo Đúng/Sai (Câu 1–7)',
      score: part1Score,
      maxScore: 42,
      ...ratePart(part1Score, 42),
    },
    {
      key: 'part2',
      title: 'Part 2: Đọc hiểu học thuật (Câu 8–15)',
      score: part2Score,
      maxScore: 48,
      ...ratePart(part2Score, 48),
    },
    {
      key: 'part3',
      title: 'Part 3: Nối câu Matching 4x6 (Câu 16–20)',
      score: part3Score,
      maxScore: 30,
      ...ratePart(part3Score, 30),
    },
    {
      key: 'part4',
      title: 'Part 4: Điền từ Open Cloze (Câu 21–25)',
      score: part4Score,
      maxScore: 30,
      ...ratePart(part4Score, 30),
    },
  ];

  // Generate personalized Vietnamese study recommendations
  const adviceList = [];
  const sortedByPct = [...partBreakdown].sort((a, b) => a.pct - b.pct);
  const weakOrFair = sortedByPct.filter((p) => p.tier !== 'good');

  if (weakOrFair.length === 0) {
    adviceList.push(
      'Phong độ rất ấn tượng! Cả 4 phần đều đạt mức Tốt (từ 80% trở lên). Hãy duy trì nhịp luyện đề bấm giờ 55 phút và rà soát kỹ những lỗi nhỏ (nếu có) để hướng tới điểm tuyệt đối 150/150.'
    );
  } else {
    const priorityNames = weakOrFair
      .filter((p) => p.tier === 'weak')
      .map((p) => p.title.split(':')[0]);

    if (priorityNames.length > 0) {
      adviceList.push(
        `Ưu tiên ôn tập ngay ${priorityNames.join(', ')} (đang ở mức Yếu dưới 50%) bằng cách chuyển sang từng tab luyện lẻ tương ứng và bật nút “💡 Gợi ý” khi gặp câu khó.`
      );
    } else {
      adviceList.push(
        `Bạn chưa có phần nào bị Yếu, nhưng cần bứt phá ở các phần mức Khá (${weakOrFair
          .map((p) => p.title.split(':')[0])
          .join(', ')}) để nâng tổng điểm lên nhóm xuất sắc.`
      );
    }
  }

  if (part1Score < 42 * 0.8) {
    adviceList.push(
      'Ở Part 1 (Thông báo T/F): Lưu ý quy tắc tính điểm V-SAT (đúng 4/4 ý được trọn 6 điểm, sai 1 ý chỉ còn 3 điểm). Hãy kiểm tra kỹ bẫy giờ a.m./p.m., ngày tháng, giá đã/chưa gồm hóa đơn và các từ tuyệt đối (every, only, always).'
    );
  }

  if (part2Score < 48 * 0.8) {
    const missedTypes = [...part2WeakTypes.keys()];
    const detailText = [
      part2TfLost > 0 ? 'câu Đúng/Sai theo đoạn (Câu 8–9)' : null,
      missedTypes.length > 0 ? missedTypes.join(', ') : null,
    ]
      .filter(Boolean)
      .join(' và ');

    adviceList.push(
      `Ở Part 2 (Đọc hiểu): Bạn mất nhiều điểm nhất ở dạng ${detailText || 'đọc hiểu'}. Hãy luyện kỹ năng đọc định vị từ khóa theo từng đoạn, kiểm tra từ nối cho câu chèn [I]–[IV] và loại trừ phương án cực đoan khi làm câu Suy luận.`
    );
  }

  if (part3WeakCategories.length > 0 && part3Score < 30 * 0.8) {
    const sortedCats = [...part3WeakCategories]
      .sort((a, b) => b.lost - a.lost)
      .map((c) => c.name);
    adviceList.push(
      `Ở Part 3 (Nối câu): Bạn cần củng cố thêm các chuyên đề ${sortedCats.join(', ')}. Nhớ nắm chắc công thức Đảo ngữ (No sooner…than, Hardly…when, Only when… + trợ động từ), Mệnh đề quan hệ (most of which/whom, không dùng “that” sau dấu phẩy) và Câu chẻ (It is/was…that/who).`
    );
  }

  if (part4WeakFocuses.length > 0 && part4Score < 30 * 0.8) {
    const uniqueFocuses = [...new Set(part4WeakFocuses)];
    adviceList.push(
      `Ở Part 4 (Điền từ ngắn): Các chỗ trống bị mất điểm thuộc nhóm ${uniqueFocuses.join(', ')}. Hãy ghi chép lại thành ngữ, cụm động từ (cut down on, bring about, fall behind…) và giới từ đi kèm vừa gặp trong bảng giải thích bên dưới.`
    );
  }

  return {
    totalScore,
    maxScore: 150,
    overallPct: Math.round((totalScore / 150) * 100),
    part1Grades,
    part2Grade,
    part3Grades,
    part4Grade,
    questionScores,
    partBreakdown,
    adviceList,
  };
}
