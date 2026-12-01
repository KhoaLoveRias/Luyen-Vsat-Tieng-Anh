const MAX_ESSAY_SCORE = 30;

export function formatRubricToText(rubric) {
  if (!rubric) return '';
  if (typeof rubric === 'string') return rubric;
  if (typeof rubric !== 'object') return String(rubric);

  const lines = [];
  if (rubric.maxScore) {
    lines.push(`IV. RUBRIC CHẤM ĐIỂM TỰ LUẬN (CÂU 21 — Tối đa ${rubric.maxScore} điểm)`);
  }
  if (rubric.essayType) {
    lines.push(`- Dạng đề: ${rubric.essayType}`);
  }
  if (rubric.focusRequirement) {
    lines.push(`- Trọng tâm bắt buộc (chống lệch dạng): ${rubric.focusRequirement}`);
  }
  if (rubric.counterArgumentPolicy || typeof rubric.counterArgumentRequired === 'boolean') {
    const policy =
      rubric.counterArgumentPolicy ||
      (rubric.counterArgumentRequired ? 'Bắt buộc' : 'Không bắt buộc');
    lines.push(`- Phản đề: ${policy}`);
  }
  if (rubric.wordLimitNote || rubric.maxWords) {
    lines.push(
      `- Giới hạn dung lượng: ${
        rubric.wordLimitNote || `Tối đa ${rubric.maxWords} chữ (từ chữ thứ ${Number(rubric.maxWords) + 1} bắt đầu trừ điểm)`
      }`
    );
  }

  if (Array.isArray(rubric.criteria)) {
    rubric.criteria.forEach((c, idx) => {
      lines.push(`\n${idx + 1}. ${c.name} (${c.maxPoints}đ)`);
      if (Array.isArray(c.requirements) && c.requirements.length > 0) {
        lines.push(`- Yêu cầu: ${c.requirements[0]}`);
        c.requirements.slice(1).forEach((req) => lines.push(`  + ${req}`));
      } else if (c.description) {
        lines.push(`- Yêu cầu: ${c.description}`);
      }
      if (Array.isArray(c.requiredPoints) && c.requiredPoints.length > 0) {
        lines.push('- Các ý bắt buộc của riêng đề này:');
        c.requiredPoints.forEach((rp) => {
          const pts = Number.isFinite(Number(rp.maxPoints)) ? ` (${rp.maxPoints}đ)` : '';
          const prefix = rp.name ? `${rp.name}${pts}: ` : '';
          lines.push(`  * ${prefix}${rp.detail}`);
        });
      }
      if (Array.isArray(c.scoringBands) && c.scoringBands.length > 0) {
        lines.push('- Quy tắc chấm:');
        c.scoringBands.forEach((b) => {
          const head = b.label ? `${b.label}${b.range ? ` (${b.range})` : ''}: ` : '';
          lines.push(`  + ${head}${b.detail}`);
        });
      }
    });
  }

  if (Array.isArray(rubric.sampleOutlineVi) && rubric.sampleOutlineVi.length > 0) {
    lines.push('\nDàn ý tham khảo:');
    rubric.sampleOutlineVi.forEach((step) => lines.push(`- ${step}`));
  }
  if (Array.isArray(rubric.evidenceExamplesVi) && rubric.evidenceExamplesVi.length > 0) {
    lines.push('\nGợi ý dẫn chứng tiêu biểu:');
    rubric.evidenceExamplesVi.forEach((ev) => lines.push(`- ${ev}`));
  }
  if (Array.isArray(rubric.penaltiesVi) && rubric.penaltiesVi.length > 0) {
    lines.push('\nQuy tắc trừ điểm bắt buộc:');
    rubric.penaltiesVi.forEach((p) => lines.push(`- ${p}`));
  } else if (rubric.keyNotesVi) {
    lines.push(`\nLưu ý: ${rubric.keyNotesVi}`);
  }
  return lines.join('\n').trim();
}

const STOPWORDS_VI = new Set([
  'là', 'và', 'của', 'cho', 'trong', 'với', 'về', 'các', 'những', 'một', 'hai', 'ba',
  'được', 'bị', 'đã', 'đang', 'sẽ', 'không', 'có', 'này', 'đó', 'kia', 'nào', 'khi',
  'như', 'thì', 'mà', 'để', 'từ', 'tại', 'trên', 'dưới', 'cũng', 'rất', 'quá', 'hơn',
  'nhất', 'vì', 'nên', 'nếu', 'tuy', 'nhưng', 'hoặc', 'hay', 'bởi', 'theo', 'qua',
  'hãy', 'viết', 'đoạn', 'văn', 'nghị', 'luận', 'xã', 'hội', 'tối', 'đa', 'chữ',
  'trình', 'bày', 'suy', 'nghĩ', 'anh', 'chị', 'bàn', 'vai', 'trò', 'ý', 'nghĩa',
]);

export function countVietnameseWords(text) {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  const tokens = clean
    .replace(/[\u201C\u201D\u2018\u2019"'()[\]{}<>.,!?;:…—–\-/\\|@#$%^&*_+=~`]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((tok) => tok.length > 0 && /[\p{L}\p{N}]/u.test(tok));
  return tokens.length;
}

export function countParagraphs(text) {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  return clean
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean).length;
}

export function computeWordCountAnalysis(wordCount) {
  const count = Math.max(0, Number(wordCount) || 0);
  if (count === 0) {
    return {
      status: 'empty',
      penalty: 4.5,
      minPenalty: 4.5,
      message: 'Chưa nhập nội dung bài viết.',
    };
  }
  if (count < 150) {
    const deficit = 150 - count;
    const penalty =
      count < 100 ? 2.5 : count < 140 ? 1.5 : 0.5;
    return {
      status: 'under',
      penalty,
      minPenalty: penalty,
      message: `Chưa đạt vùng chuẩn 150–200 chữ (thiếu ${deficit} chữ).`,
    };
  }
  if (count <= 200) {
    return {
      status: 'optimal',
      penalty: 0,
      minPenalty: 0,
      message: 'Đạt vùng dung lượng chuẩn (150–200 chữ).',
    };
  }

  // Hard ceiling rule starting at word 201:
  // 201–220: -0.5 to -1.0 | 221–250: -1.5 to -2.0 | >250: -2.5 to -3.5
  let penalty = 0.5;
  let minPenalty = 0.5;
  if (count > 250) {
    penalty = count > 280 ? 3.5 : 2.5;
    minPenalty = 2.5;
  } else if (count >= 221) {
    penalty = count > 235 ? 2.0 : 1.5;
    minPenalty = 1.5;
  } else {
    penalty = count > 210 ? 1.0 : 0.5;
    minPenalty = 0.5;
  }

  return {
    status: 'over',
    penalty,
    minPenalty,
    message: `Vượt giới hạn 200 chữ (${count} chữ) — trừ ${penalty}đ dung lượng`,
  };
}

function tokenizeContentWords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS_VI.has(w));
}

function buildZeroResult({ reason, wordCount, paragraphCount }) {
  return {
    totalScore: 0,
    maxScore: MAX_ESSAY_SCORE,
    wordCount,
    paragraphCount,
    mode: 'tier1',
    tier1Blocked: true,
    tier1Reason: reason,
    offTypeDetected: false,
    offTypeReason: '',
    counterArgumentStatus: 'not_applicable',
    penaltiesApplied: [reason],
    criteria: [
      {
        key: 'form',
        name: 'Hình thức và diễn đạt',
        weightPct: 15,
        maxScore: 4.5,
        score: 0,
        level: 'Chưa đạt',
        comment: reason,
      },
      {
        key: 'topic',
        name: 'Xác định đúng vấn đề nghị luận & đúng dạng đề',
        weightPct: 15,
        maxScore: 4.5,
        score: 0,
        level: 'Chưa đạt',
        comment: 'Chưa đạt điều kiện tiền kiểm tra.',
      },
      {
        key: 'content',
        name: 'Triển khai vấn đề nghị luận',
        weightPct: 50,
        maxScore: 15.0,
        score: 0,
        level: 'Chưa đạt',
        comment: 'Chưa đạt điều kiện tiền kiểm tra.',
      },
      {
        key: 'creativity',
        name: 'Sáng tạo — điểm thưởng',
        weightPct: 20,
        maxScore: 6.0,
        score: 0,
        level: 'Chưa đạt',
        comment: 'Chưa đạt điều kiện tiền kiểm tra.',
      },
    ],
    strengths: [],
    improvements: [reason],
    sampleOutline: '',
  };
}

/**
 * Tầng 1: Tiền kiểm tra bằng Code (chặn bài rỗng, < 30 chữ, spam ký tự lặp, chép nguyên văn đề > 70%)
 */
export function runTier1EssayCheck(essayText, promptText = '') {
  const clean = String(essayText || '').trim();
  const wordCount = countVietnameseWords(clean);
  const paragraphCount = countParagraphs(clean);

  if (!clean) {
    const reason = 'Bài làm đang bỏ trống. Hãy viết đoạn văn nghị luận xã hội (150–200 chữ) trước khi nộp.';
    return { passed: false, reason, result: buildZeroResult({ reason, wordCount, paragraphCount }) };
  }

  if (wordCount < 30) {
    const reason = `Bài viết quá ngắn (${wordCount} chữ, yêu cầu tối thiểu 30 chữ để chấm điểm).`;
    return { passed: false, reason, result: buildZeroResult({ reason, wordCount, paragraphCount }) };
  }

  // Check spam repeated characters (e.g. "aaaaaaa", "hehehehe")
  if (/(.)\1{6,}/u.test(clean.replace(/\s+/g, ''))) {
    const reason = 'Phát hiện chuỗi ký tự lặp lại bất thường (spam). Bài viết nhận 0 điểm.';
    return { passed: false, reason, result: buildZeroResult({ reason, wordCount, paragraphCount }) };
  }

  // Check spam repeated words / low lexical diversity
  const rawTokens = clean.toLowerCase().split(/\s+/).filter(Boolean);
  const uniqueTokens = new Set(rawTokens);
  if (rawTokens.length >= 30 && uniqueTokens.size / rawTokens.length < 0.22) {
    const reason = 'Nội dung lặp từ quá nhiều (tỷ lệ từ vựng trùng lặp bất thường). Bài viết nhận 0 điểm.';
    return { passed: false, reason, result: buildZeroResult({ reason, wordCount, paragraphCount }) };
  }

  // Check prompt copying (> 70% overlap)
  const promptWords = tokenizeContentWords(promptText);
  const essayWords = tokenizeContentWords(clean);
  if (promptWords.length >= 4 && essayWords.length > 0) {
    const promptSet = new Set(promptWords);
    const matchingEssayTokens = essayWords.filter((w) => promptSet.has(w));
    const overlapRatio = matchingEssayTokens.length / essayWords.length;
    const normalizedEssay = clean.toLowerCase().replace(/\s+/g, ' ');
    const normalizedPrompt = String(promptText || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (
      overlapRatio > 0.7 ||
      (normalizedPrompt.length > 30 &&
        normalizedEssay.includes(normalizedPrompt) &&
        wordCount <= countVietnameseWords(promptText) * 1.35)
    ) {
      const reason = `Phát hiện chép lại đề bài (trùng từ khóa đề ${Math.round(overlapRatio * 100)}% > 70%). Bài viết nhận 0 điểm.`;
      return { passed: false, reason, result: buildZeroResult({ reason, wordCount, paragraphCount }) };
    }
  }

  return { passed: true, wordCount, paragraphCount };
}

function roundQuarter(num) {
  return Math.round(num * 4) / 4;
}

function extractKeywordsFromPromptAndRubric(prompt = '', rubric = '', customKeywords = []) {
  if (Array.isArray(customKeywords) && customKeywords.length > 0) {
    return customKeywords.map((k) => String(k).toLowerCase().trim()).filter(Boolean);
  }
  const combined = `${prompt} ${rubric}`;
  const tokens = tokenizeContentWords(combined);
  return Array.from(new Set(tokens)).slice(0, 18);
}

function resolveBandLabel(score, maxScore, offType = false) {
  if (offType) return 'Lệch dạng';
  const ratio = maxScore > 0 ? score / maxScore : 0;
  if (ratio >= 0.78) return 'Tốt';
  if (ratio >= 0.5) return 'Khá';
  if (ratio >= 0.25) return 'Trung bình';
  return 'Chưa đạt';
}

/**
 * Bộ chấm Offline Fallback (đồng bộ quy tắc dung lượng 150-200 / trừ từ 201+ chữ, >=2 đoạn <=1.5đ, khớp Rubric)
 */
export function gradeEssayOfflineFallback({
  prompt = '',
  rubric = '',
  keywords = [],
  outlineHint = '',
  essayText = '',
  wordCount: givenWordCount = null,
  paragraphCount: givenParagraphCount = null,
}) {
  const clean = String(essayText || '').trim();
  const wordCount = givenWordCount ?? countVietnameseWords(clean);
  const paragraphCount = givenParagraphCount ?? countParagraphs(clean);
  const lower = clean.toLowerCase();
  const rubricObj = typeof rubric === 'object' && rubric !== null ? rubric : null;
  const penaltiesApplied = [];

  // 1. Hình thức và diễn đạt (4.5đ)
  const wcInfo = computeWordCountAnalysis(wordCount);
  let formScore = 4.5 - wcInfo.penalty;
  const formNotes = [];
  if (wcInfo.status === 'optimal') {
    formNotes.push(`Dung lượng đạt chuẩn (${wordCount} chữ, trong vùng 150–200 chữ).`);
  } else {
    formNotes.push(`${wcInfo.message}.`);
    if (wcInfo.status === 'over') {
      penaltiesApplied.push(`Vượt 200 chữ (${wordCount} chữ): trừ ${wcInfo.penalty}đ ở tiêu chí Hình thức.`);
    }
  }

  if (paragraphCount >= 2) {
    formScore = Math.min(formScore, 1.5);
    formNotes.push(`Đang tách thành ${paragraphCount} đoạn (khống chế tối đa 1.5/4.5đ theo quy định).`);
    penaltiesApplied.push(`Tách ${paragraphCount} đoạn văn: khống chế điểm Hình thức tối đa 1.5/4.5đ.`);
  } else {
    formNotes.push('Đảm bảo hình thức 01 đoạn văn hoàn chỉnh.');
  }

  const sentenceCount = clean.split(/[.!?…]+/).filter((s) => s.trim().length > 4).length;
  if (sentenceCount < 3) {
    formScore -= 0.5;
    formNotes.push('Cần tách câu rõ ràng hơn bằng dấu chấm câu.');
  }
  formScore = roundQuarter(Math.max(0, Math.min(4.5, formScore)));

  // 2. Xác định đúng vấn đề nghị luận & đúng dạng đề (4.5đ)
  const rubricText = formatRubricToText(rubric);
  const rubricKeywords = extractKeywordsFromPromptAndRubric(prompt, rubricText, keywords);
  const matchedKeywords = rubricKeywords.filter((kw) => lower.includes(kw));
  const kwRatio = rubricKeywords.length > 0 ? matchedKeywords.length / Math.min(8, rubricKeywords.length) : 0.5;
  let topicScore = roundQuarter(Math.min(4.5, Math.max(1.0, kwRatio * 4.5)));
  const topicComment =
    matchedKeywords.length >= 3
      ? `Xác định đúng trọng tâm vấn đề nghị luận (bám sát các từ khóa: ${matchedKeywords.slice(0, 4).join(', ')}).`
      : 'Cần nêu trực tiếp và bám sát hơn nữa vấn đề trọng tâm và đúng dạng đề ngay ở câu mở đoạn.';

  // 3. Triển khai vấn đề nghị luận (15.0đ)
  const hasExplain = /(là|nghĩa là|có thể hiểu|chính là|biểu hiện)/i.test(lower);
  const hasAnalysis = /(bởi vì|do đó|vì vậy|giúp|tạo nên|mang lại|khiến|dẫn đến|tác động|giải pháp|hậu quả|nguyên nhân|ý nghĩa)/i.test(lower);
  const hasEvidence = /(ví dụ|minh chứng|chẳng hạn|thực tế|trong cuộc sống|như|tấm gương|câu chuyện|theo)/i.test(lower);
  const hasConclusion = /(tóm lại|vì thế|mỗi người|bản thân|chúng ta|hãy|cần phải|bài học)/i.test(lower);
  const hasCounter = /(tuy nhiên|ngược lại|trái lại|bên cạnh đó|mặt trái|phản đề|đáng tiếc|vẫn còn)/i.test(lower);

  const counterRequired = rubricObj?.counterArgumentRequired === true;
  let counterArgumentStatus = 'not_required_absent';
  if (counterRequired) {
    counterArgumentStatus = hasCounter ? 'required_present' : 'required_missing';
  } else if (hasCounter) {
    counterArgumentStatus = 'optional_present';
  }

  let contentScore = 4.0 + Math.min(5.0, matchedKeywords.length * 0.8);
  if (hasExplain) contentScore += 1.5;
  if (hasAnalysis) contentScore += 2.0;
  if (hasEvidence) contentScore += 1.5;
  if (hasConclusion) contentScore += 1.0;
  if (counterRequired && !hasCounter) {
    contentScore = Math.max(0, contentScore - 1.25);
    penaltiesApplied.push('Đề yêu cầu Phản đề bắt buộc nhưng bài viết chưa thể hiện rõ ý phản đề.');
  }
  if (wordCount < 100) contentScore = Math.min(contentScore, 7.5);
  contentScore = roundQuarter(Math.max(0, Math.min(15.0, contentScore)));

  const contentParts = [];
  if (hasExplain && hasAnalysis) contentParts.push('Có triển khai giải thích và phân tích lý lẽ.');
  else contentParts.push('Cần bổ sung lý lẽ phân tích sâu hơn bám sát dạng đề.');
  if (hasEvidence) contentParts.push('Có ý thức đưa dẫn chứng thực tế.');
  else contentParts.push('Nên bổ sung 1 dẫn chứng thực tế cụ thể, gắn trực tiếp luận điểm.');
  if (counterRequired && !hasCounter) {
    contentParts.push('Nên bổ sung thêm góc nhìn mở rộng hoặc phản biện nhẹ để lập luận chặt chẽ hơn.');
  }

  // 4. Sáng tạo — điểm thưởng (6.0đ)
  const depthMarkers = [
    /(giải pháp|hành động|rèn luyện|khắc phục)/i.test(lower),
    /(tác dụng|ý nghĩa|giá trị|lợi ích|hậu quả|hệ lụy|tác hại)/i.test(lower),
    hasCounter,
    /(ngọn lửa|hành trang|chìa khóa|nền tảng|ánh sáng|bước đệm|gốc rễ|dòng chảy|sợi dây)/i.test(lower),
  ].filter(Boolean).length;

  let creativityScore = roundQuarter(Math.min(6.0, 2.0 + depthMarkers * 1.25));
  if (wordCount < 100) creativityScore = Math.min(creativityScore, 2.5);
  const creativityComment =
    depthMarkers >= 2
      ? 'Bài viết có chiều sâu, thể hiện được yếu tố sáng tạo (diễn đạt giàu hình ảnh / mở rộng / giải pháp-hậu quả rõ ràng).'
      : 'Nên tăng cường câu văn giàu hình ảnh, hoặc 2–3 câu giải pháp/tác dụng/hậu quả thiết thực, hoặc ý mở rộng/phản đề hợp lý.';

  const criteria = [
    {
      key: 'form',
      name: 'Hình thức và diễn đạt',
      weightPct: 15,
      maxScore: 4.5,
      score: formScore,
      level: resolveBandLabel(formScore, 4.5),
      comment: formNotes.join(' '),
    },
    {
      key: 'topic',
      name: 'Xác định đúng vấn đề nghị luận & đúng dạng đề',
      weightPct: 15,
      maxScore: 4.5,
      score: topicScore,
      level: resolveBandLabel(topicScore, 4.5),
      comment: topicComment,
    },
    {
      key: 'content',
      name: 'Triển khai vấn đề nghị luận',
      weightPct: 50,
      maxScore: 15.0,
      score: contentScore,
      level: resolveBandLabel(contentScore, 15.0),
      comment: contentParts.join(' '),
    },
    {
      key: 'creativity',
      name: 'Sáng tạo — điểm thưởng',
      weightPct: 20,
      maxScore: 6.0,
      score: creativityScore,
      level: resolveBandLabel(creativityScore, 6.0),
      comment: creativityComment,
    },
  ];

  const totalScore = roundQuarter(criteria.reduce((sum, c) => sum + c.score, 0));

  const strengths = [];
  if (wcInfo.status === 'optimal' && paragraphCount === 1) {
    strengths.push(`Đảm bảo chuẩn hình thức 01 đoạn văn và dung lượng vàng (${wordCount} chữ).`);
  }
  if (matchedKeywords.length >= 3) {
    strengths.push('Bám sát từ khóa trọng tâm của vấn đề nghị luận.');
  }
  if (hasEvidence) {
    strengths.push('Có liên hệ dẫn chứng thực tế minh họa cho lập luận.');
  }
  if (strengths.length === 0) {
    strengths.push('Đã hoàn thành bài viết đúng cấu trúc cơ bản.');
  }

  const improvements = [];
  if (wcInfo.status === 'over') {
    improvements.push(`Đã vượt mốc 200 chữ (${wordCount} chữ) — cần cô đọng câu chữ để tránh bị trừ điểm dung lượng.`);
  } else if (wcInfo.status === 'under') {
    improvements.push(`Dung lượng còn hơi ngắn (${wordCount} chữ) — nên viết mở rộng lên khoảng 150–200 chữ.`);
  }
  if (paragraphCount >= 2) {
    improvements.push('Gộp toàn bộ bài viết thành duy nhất 01 đoạn văn (không bấm Enter xuống dòng).');
  }
  if (!hasEvidence) {
    improvements.push('Bổ sung 1 dẫn chứng thực tế cụ thể, ngắn gọn (1–2 câu).');
  }
  if (counterRequired && !hasCounter) {
    improvements.push('Bổ sung thêm góc nhìn mở rộng hoặc phản biện nhẹ để bài viết toàn diện hơn.');
  }
  if (depthMarkers < 2) {
    improvements.push('Bổ sung 2–3 câu giải pháp/tác dụng/hậu quả thiết thực hoặc câu văn giàu hình ảnh để tăng điểm sáng tạo.');
  }

  return {
    totalScore,
    maxScore: MAX_ESSAY_SCORE,
    wordCount,
    paragraphCount,
    mode: 'offline-fallback',
    tier1Blocked: false,
    offTypeDetected: false,
    offTypeReason: '',
    counterArgumentStatus,
    penaltiesApplied,
    criteria,
    strengths,
    improvements,
    sampleOutline: outlineHint || rubricText || '',
  };
}

/**
 * Chấm điểm 2 tầng:
 * - Tầng 1: Tiền kiểm tra bằng code
 * - Tầng 2: AI Rubric Grader (/api/grade-essay) + ép trần dung lượng >200 chữ / tách đoạn / lệch dạng + Offline Fallback
 */
export async function gradeEssay({
  prompt = '',
  rubric = '',
  keywords = [],
  outlineHint = '',
  essayText = '',
}) {
  const tier1 = runTier1EssayCheck(essayText, prompt);
  if (!tier1.passed) {
    return tier1.result;
  }

  const { wordCount, paragraphCount } = tier1;
  const wcInfo = computeWordCountAnalysis(wordCount);
  const rubricText = formatRubricToText(rubric);
  const rubricData = typeof rubric === 'object' && rubric !== null ? rubric : null;

  try {
    const res = await fetch('/api/grade-essay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(18000),
      body: JSON.stringify({
        prompt,
        rubric: rubricText,
        rubricData,
        essayText,
        wordCount,
        paragraphCount,
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    if (!data || !Array.isArray(data.criteria)) {
      throw new Error('Invalid AI response');
    }

    const offTypeDetected = Boolean(data.offTypeDetected);
    const offTypeReason = String(data.offTypeReason || '').trim();
    const penaltiesApplied = Array.isArray(data.penaltiesApplied)
      ? data.penaltiesApplied.map((p) => String(p).trim()).filter(Boolean)
      : [];

    // Enforce hard ceiling rules synchronized with server:
    // - wordCount >= 201: form <= 4.5 - wcInfo.minPenalty
    // - paragraphCount >= 2: form <= 1.5
    // - offTypeDetected: topic <= 1.5, content <= 7.5
    const criteria = data.criteria.map((c) => {
      let adjusted = Number(c.score) || 0;
      let comment = String(c.comment || '').trim();
      let level = String(c.level || '').trim();

      if (c.key === 'form') {
        let maxAllowedForm = 4.5;
        if (wcInfo.status === 'over') {
          maxAllowedForm = Math.min(maxAllowedForm, Math.max(0, 4.5 - wcInfo.minPenalty));
          if (!/200|vượt/i.test(comment)) {
            comment = `${wcInfo.message}. ${comment}`.trim();
          }
          if (!penaltiesApplied.some((p) => /200|vượt|chữ/i.test(p))) {
            penaltiesApplied.push(`Vượt 200 chữ (${wordCount} chữ): trừ từ ${wcInfo.minPenalty}đ ở tiêu chí Hình thức.`);
          }
        } else if (wcInfo.status === 'under') {
          maxAllowedForm = Math.min(maxAllowedForm, Math.max(0, 4.5 - wcInfo.minPenalty));
        }

        if (paragraphCount >= 2) {
          maxAllowedForm = Math.min(maxAllowedForm, 1.5);
          if (!/đoạn/i.test(comment)) {
            comment = `Tách thành ${paragraphCount} đoạn (khống chế tối đa 1.5/4.5đ). ${comment}`.trim();
          }
          if (!penaltiesApplied.some((p) => /đoạn/i.test(p))) {
            penaltiesApplied.push(`Tách ${paragraphCount} đoạn văn: khống chế điểm Hình thức tối đa 1.5/4.5đ.`);
          }
        }

        if (adjusted > maxAllowedForm) {
          adjusted = roundQuarter(maxAllowedForm);
        }
        level = level || resolveBandLabel(adjusted, 4.5);
      } else if (c.key === 'topic') {
        if (offTypeDetected && adjusted > 1.5) {
          adjusted = 1.5;
        }
        level = offTypeDetected ? 'Lệch dạng' : level || resolveBandLabel(adjusted, 4.5);
      } else if (c.key === 'content') {
        if (offTypeDetected && adjusted > 7.5) {
          adjusted = 7.5;
        }
        level = level || resolveBandLabel(adjusted, 15.0);
      } else {
        level = level || resolveBandLabel(adjusted, Number(c.maxScore) || 6.0);
      }

      return { ...c, score: adjusted, level, comment };
    });

    if (offTypeDetected && !penaltiesApplied.some((p) => /lệch dạng/i.test(p))) {
      penaltiesApplied.push(
        `Mắc lỗi lệch dạng: khống chế Xác định vấn đề tối đa 1.5/4.5đ và Triển khai vấn đề tối đa 7.5/15đ.`
      );
    }

    const totalScore = roundQuarter(criteria.reduce((sum, c) => sum + (Number(c.score) || 0), 0));
    const improvements = Array.isArray(data.improvements) ? [...data.improvements] : [];
    if (wcInfo.status === 'over' && !improvements.some((t) => /200|vượt/i.test(t))) {
      improvements.unshift(`Dung lượng ${wordCount} chữ đã vượt giới hạn 200 chữ, bị trừ điểm dung lượng.`);
    }

    return {
      totalScore,
      maxScore: MAX_ESSAY_SCORE,
      wordCount,
      paragraphCount,
      mode: 'ai',
      provider: data.provider || 'gemini',
      model: data.model || '',
      tier1Blocked: false,
      offTypeDetected,
      offTypeReason,
      counterArgumentStatus: String(data.counterArgumentStatus || 'not_applicable'),
      penaltiesApplied,
      criteria,
      strengths: Array.isArray(data.strengths) ? data.strengths : [],
      improvements,
      sampleOutline: data.sampleOutline || outlineHint || '',
    };
  } catch {
    return gradeEssayOfflineFallback({
      prompt,
      rubric,
      keywords,
      outlineHint,
      essayText,
      wordCount,
      paragraphCount,
    });
  }
}
