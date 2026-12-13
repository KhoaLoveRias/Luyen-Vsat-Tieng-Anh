import { AUTH_EXPIRED_MESSAGE_VI, fetchWithFirebaseAuth } from './apiAuth.js';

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
    .replace(/[—–…]/g, ' ')
    .split(/\s+/)
    .map((tok) => tok.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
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
      maxFormScore: 0,
      message: 'Chưa nhập nội dung bài viết.',
    };
  }
  if (count < 60) {
    return {
      status: 'under',
      penalty: 4.0,
      minPenalty: 4.0,
      maxFormScore: 0.5,
      message: `Quá ngắn (${count} chữ < 60 chữ) — khống chế Hình thức tối đa 0.5/4.5đ.`,
    };
  }
  if (count < 100) {
    return {
      status: 'under',
      penalty: 3.0,
      minPenalty: 3.0,
      maxFormScore: 1.5,
      message: `Quá ngắn (${count} chữ < 100 chữ) — khống chế Hình thức tối đa 1.5/4.5đ.`,
    };
  }
  if (count < 130) {
    return {
      status: 'under',
      penalty: 2.0,
      minPenalty: 2.0,
      maxFormScore: 2.5,
      message: `Chưa đạt dung lượng tối thiểu (${count} chữ < 130 chữ) — khống chế Hình thức tối đa 2.5/4.5đ.`,
    };
  }
  if (count < 150) {
    const deficit = 150 - count;
    return {
      status: 'under',
      penalty: 0.5,
      minPenalty: 0.5,
      maxFormScore: 4.0,
      message: `Hơi ngắn so với vùng chuẩn 150–200 chữ (thiếu ${deficit} chữ).`,
    };
  }
  if (count <= 200) {
    return {
      status: 'optimal',
      penalty: 0,
      minPenalty: 0,
      maxFormScore: 4.5,
      message: 'Đạt vùng dung lượng chuẩn (150–200 chữ).',
    };
  }

  // Hard ceiling rule starting at word 201:
  // 201–220: -1.0 (max 3.5) | 221–250: -2.0 (max 2.5) | >250: -3.0 to -3.5 (max 1.5 / 1.0)
  let penalty = 1.0;
  let minPenalty = 1.0;
  let maxFormScore = 3.5;
  if (count > 250) {
    penalty = count > 280 ? 3.5 : 3.0;
    minPenalty = 3.0;
    maxFormScore = count > 280 ? 1.0 : 1.5;
  } else if (count >= 221) {
    penalty = 2.0;
    minPenalty = 2.0;
    maxFormScore = 2.5;
  }

  return {
    status: 'over',
    penalty,
    minPenalty,
    maxFormScore,
    message: `Vượt giới hạn 200 chữ (${count} chữ) — trừ ${penalty}đ dung lượng (tối đa ${maxFormScore}/4.5đ)`,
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
    gradingSource: 'tier1',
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

  // Check spam repeated characters (e.g. "aaaaaaa", "hehehehe"), allowing large numbers with 0s like "10000000"
  if (/(?!0)(.)\1{6,}/u.test(clean.replace(/\s+/g, ''))) {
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

const GENERIC_PROPER_NOUNS = new Set([
  'việt nam',
  'trí tuệ nhân tạo',
  'mạng xã hội',
  'chuyển đổi số',
  'kỷ nguyên',
  'kỉ nguyên',
  'công nghệ',
  'tổ quốc',
  'đất nước',
  'nhân loại',
  'thế giới',
  'xã hội',
]);

const VAGUE_EVIDENCE_PATTERNS = [
  /trong cuộc sống(?: hiện nay)? có rất nhiều người/i,
  /có rất nhiều người(?: hiện nay)?/i,
  /(?:nhiều|các) bạn trẻ(?: hiện nay| ngày nay)?/i,
  /(?:nhiều|các) học sinh(?:,\s*sinh viên)?(?: hiện nay| ngày nay)?/i,
  /chúng ta dễ dàng bắt gặp (?:nhiều|rất nhiều) người/i,
  /không ít người(?: hiện nay| trong xã hội)?/i,
  /nhiều người xung quanh ta/i,
];

export function analyzeEvidenceQuality(essayText) {
  const clean = String(essayText || '').trim();
  if (!clean) {
    return {
      quality: 'missing',
      hasSpecific: false,
      hasVagueCliché: false,
      matchedVagueSnippet: '',
    };
  }

  const hasYearOrStat =
    /(?:\bnăm\s*(?:19|20)\d{2}\b|\b(?:19|20)\d{2}\b|\b\d+(?:[.,]\d+)?\s*(?:%|phần trăm|triệu|tỉ|tỷ|nghìn|ngàn)\b)/i.test(
      clean
    );

  const hasNamedOrgOrEvent =
    /(?:\bOpenAI\b|\bChatGPT\b|\bGoogle\b|\bMicrosoft\b|\bUNESCO\b|\bWHO\b|\bUNICEF\b|\bHarvard\b|\bMIT\b|\bOxford\b|\bStanford\b|\bCambridge\b|\bNASA\b|Đại học\s+\p{Lu}[\p{L}\s]{2,}|Nghiên cứu của\s+\p{Lu}[\p{L}\s]{2,}|Vụ việc\s+[\p{L}\s]{2,}|Báo cáo của\s+\p{Lu}[\p{L}\s]{2,}|nhà văn\s+\p{Lu}[\p{L}]+|bác sĩ\s+\p{Lu}[\p{L}]+|giáo sư\s+\p{Lu}[\p{L}]+|tác giả\s+\p{Lu}[\p{L}]+|luật sư\s+(?:tại\s+)?\p{Lu}[\p{L}]+)/u.test(
      clean
    );

  // Mid-sentence and sentence-initial multi-word proper nouns (excluding generic terms)
  let hasMidSentenceProperNoun = false;
  const properNounRe = /(?<![\p{L}\p{N}])\p{Lu}\p{Ll}+(?:\s+\p{Lu}\p{Ll}+)+(?![\p{L}\p{N}])/gu;
  const sentenceStartProperRe =
    /^[\u201C"'(]*(\p{Lu}\p{Ll}+(?:\s+\p{Lu}\p{Ll}+)+)(?![\p{L}\p{N}])/u;
  const sentences = clean.split(/[.!?…]+/).map((s) => s.trim()).filter(Boolean);
  for (const sent of sentences) {
    const words = sent.split(/\s+/);
    if (words.length < 3) continue;
    const body = words.slice(1).join(' ');
    const matches = body.match(properNounRe) || [];
    for (const m of matches) {
      if (!GENERIC_PROPER_NOUNS.has(m.toLowerCase())) {
        hasMidSentenceProperNoun = true;
        break;
      }
    }
    if (!hasMidSentenceProperNoun) {
      const startMatch = sent.match(sentenceStartProperRe);
      if (startMatch && !GENERIC_PROPER_NOUNS.has(startMatch[1].toLowerCase())) {
        hasMidSentenceProperNoun = true;
      }
    }
    if (hasMidSentenceProperNoun) break;
  }

  const hasSpecific = hasYearOrStat || hasNamedOrgOrEvent || hasMidSentenceProperNoun;

  let matchedVagueSnippet = '';
  for (const re of VAGUE_EVIDENCE_PATTERNS) {
    const m = clean.match(re);
    if (m) {
      matchedVagueSnippet = m[0];
      break;
    }
  }
  const hasVagueCliché = Boolean(matchedVagueSnippet);

  const hasEvidenceCue =
    /(ví dụ|minh chứng|chẳng hạn|dẫn chứng|thực tế cho thấy|theo thống kê|sự cố|sự kiện|câu chuyện|tấm gương)/i.test(
      clean
    );

  if (hasSpecific) {
    return { quality: 'specific', hasSpecific: true, hasVagueCliché, matchedVagueSnippet };
  }
  if (hasVagueCliché || hasEvidenceCue) {
    return { quality: 'vague', hasSpecific: false, hasVagueCliché, matchedVagueSnippet };
  }
  return { quality: 'missing', hasSpecific: false, hasVagueCliché: false, matchedVagueSnippet: '' };
}

export function hasCounterArgumentSignal(essayText) {
  const clean = String(essayText || '').trim();
  if (!clean) return false;
  const directMarkers =
    /(tuy nhiên|tuy vậy|dẫu vậy|(?:^|[.,;!?]\s*)song(?:\s|,)|ngược lại|trái lại|thế nhưng|mặt trái|ở chiều ngược lại|ở góc nhìn khác|nhìn từ chiều ngược lại|một mặt.{1,80}mặt khác|không thể phủ nhận|tránh thái độ|phản đề|không có nghĩa là|không đồng nghĩa|phê phán|đáng phê phán|cực đoan|bài xích|đáng tiếc|đáng buồn|chớ nên|đừng nhầm lẫn|tránh rơi vào|thay vì|một bộ phận)/i.test(
      clean
    );
  if (directMarkers) return true;
  if (/bên cạnh đó/i.test(clean) && /(nhưng|cần tránh|không ít|lệ thuộc|thụ động|thiếu|mặt trái)/i.test(clean)) {
    return true;
  }
  return false;
}

const GENERIC_ESSAY_WORDS = new Set([
  'con', 'người', 'bản', 'thân', 'xã', 'hội', 'cuộc', 'sống', 'hiện', 'nay',
  'vấn', 'đề', 'người', 'trẻ', 'bạn', 'trẻ', 'mỗi', 'chúng', 'ta', 'giá', 'trị',
  'hành', 'động', 'thực', 'tế', 'phát', 'triển',
]);

export function detectOffTopicSignal(essayText, prompt = '', rubricText = '', customKeywords = []) {
  const essayTokens = tokenizeContentWords(essayText);
  if (essayTokens.length < 15) {
    return { offTopicDetected: false, reason: '' };
  }
  const essaySet = new Set(essayTokens);
  const promptTokens = Array.from(new Set(tokenizeContentWords(prompt))).filter(
    (t) => !GENERIC_ESSAY_WORDS.has(t)
  );
  const rubricTokens = extractKeywordsFromPromptAndRubric(prompt, rubricText, customKeywords).filter(
    (t) => !GENERIC_ESSAY_WORDS.has(t)
  );

  const promptHits = promptTokens.filter((t) => essaySet.has(t)).length;
  const rubricHits = rubricTokens.filter((t) => essaySet.has(t)).length;
  const ratio = rubricTokens.length > 0 ? rubricHits / rubricTokens.length : 1;

  if ((promptTokens.length >= 3 && promptHits === 0) || (promptHits <= 1 && ratio < 0.08)) {
    return {
      offTopicDetected: true,
      reason: 'Nội dung bài viết hầu như không bám sát từ khóa và vấn đề trọng tâm của đề bài (dấu hiệu lạc đề).',
    };
  }
  return { offTopicDetected: false, reason: '' };
}

export function detectFormIssues(essayText) {
  const clean = String(essayText || '').trim();
  const issues = [];
  if (!clean) return issues;

  const sentenceCount = clean.split(/[.!?…]+/).filter((s) => s.trim().length > 4).length;
  if (sentenceCount < 3) {
    issues.push('Số câu quá ít hoặc thiếu ngắt câu bằng dấu chấm câu rõ ràng.');
  }

  if (/(kiểu như|rất là|cực kỳ|cực kì|nói chung là|đúng không|vân vân|\.\.\.)/i.test(clean)) {
    issues.push('Còn dùng từ ngữ khẩu ngữ/văn nói thiếu chuẩn mực nghị luận.');
  }

  const tokens = tokenizeContentWords(clean);
  if (tokens.length >= 25) {
    const freq = new Map();
    for (const t of tokens) {
      freq.set(t, (freq.get(t) || 0) + 1);
    }
    const repeated = Array.from(freq.entries()).filter(([, c]) => c >= Math.max(6, Math.floor(tokens.length * 0.14)));
    if (repeated.length > 0) {
      issues.push(`Lặp từ nhiều lần (“${repeated[0][0]}”).`);
    }
  }

  return issues;
}

export function extractFallbackWeakPoints({
  essayText = '',
  wordCount = 0,
  paragraphCount = 1,
  evidenceInfo = null,
  counterRequired = false,
  hasCounter = true,
  offTopicDetected = false,
  formIssues = [],
}) {
  const clean = String(essayText || '').trim();
  const sentences = clean
    .split(/(?<=[.!?…])\s+|\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8);

  const weakPoints = [];
  const pushPoint = (quote, issue, rewriteSuggestion) => {
    if (weakPoints.length >= 2) return;
    weakPoints.push({
      quote: String(quote || '').slice(0, 180),
      issue,
      rewriteSuggestion,
    });
  };

  if (offTopicDetected && sentences[0]) {
    pushPoint(
      sentences[0],
      'Câu mở đoạn chưa đi thẳng vào vấn đề nghị luận của đề bài, dẫn đến lạc đề.',
      'Viết lại câu mở đoạn nêu trực diện từ khóa và yêu cầu trọng tâm của đề ngay trong 1 câu ngắn gọn.'
    );
  }

  if (evidenceInfo && evidenceInfo.quality !== 'specific') {
    const evSent =
      sentences.find((s) =>
        /(ví dụ|minh chứng|chẳng hạn|bạn trẻ|học sinh|nhiều người|cuộc sống|thực tế)/i.test(s)
      ) || sentences[Math.min(2, Math.max(0, sentences.length - 1))];
    if (evSent) {
      pushPoint(
        evSent,
        evidenceInfo.quality === 'missing'
          ? 'Bài viết thiếu hẳn dẫn chứng thực tế xác thực (0/3.5đ mục Dẫn chứng).'
          : 'Dẫn chứng còn chung chung, mơ hồ (chưa có tên riêng, tổ chức, sự kiện hoặc số liệu kiểm chứng) nên bị khóa trần tối đa 1.0/3.5đ.',
        'Thay bằng 1 dẫn chứng có tên/sự kiện/số liệu cụ thể (VD: sự cố luật sư tại Mỹ năm 2023 nộp hồ sơ chứa án lệ do AI bịa đặt) và chỉ ra bài học gắn với luận điểm.'
      );
    }
  }

  if (counterRequired && !hasCounter) {
    const lastSent = sentences[sentences.length - 1] || sentences[0] || clean.slice(0, 140);
    pushPoint(
      lastSent,
      'Đề bắt buộc có phản đề/mở rộng hai chiều nhưng phần cuối mới nêu một chiều, chưa lật ngược vấn đề.',
      'Thêm 1 câu phản đề trước câu kết: "Tuy nhiên, giữ tự tư duy không đồng nghĩa với việc bài xích công nghệ cực đoan, mà là làm chủ công cụ để kiểm chứng và phản biện."'
    );
  }

  if (weakPoints.length < 2 && (paragraphCount >= 2 || wordCount > 200 || wordCount < 130 || formIssues.length > 0)) {
    const targetSent = sentences.find((s) => /(kiểu như|rất là|cực kỳ|vân vân|\.\.\.)/i.test(s)) || sentences[0];
    if (targetSent) {
      pushPoint(
        targetSent,
        paragraphCount >= 2
          ? `Tách thành ${paragraphCount} đoạn làm mất điểm hình thức nghiêm trọng (tối đa 1.5/4.5đ).`
          : wordCount > 200
            ? `Dung lượng ${wordCount} chữ vượt mốc 200 chữ, cần cắt gọn câu chữ.`
            : wordCount < 130
              ? `Dung lượng ${wordCount} chữ quá ngắn, chưa đủ triển khai sâu các tầng ý.`
              : formIssues[0],
        'Gộp thành 01 đoạn văn liền mạch 150–200 chữ, gọt bỏ từ thừa/khẩu ngữ và dùng câu đơn–ghép chặt chẽ.'
      );
    }
  }

  return weakPoints;
}

export function sanitizeEssayFeedbackText(text) {
  const raw = String(text ?? '');
  if (!raw.trim()) return '';
  return raw
    .replace(
      /\(\s*(?:phạt(?:\s+nặng)?|bị\s+phạt)\s+theo\s+(?:yêu\s+cầu(?:\s+khắt\s+khe)?\s+của\s+)?rubric(?:\s+(?:của\s+đề|chấm\s+điểm|v-sat))?\s*\)/gi,
      ''
    )
    .replace(
      /\btheo\s+yêu\s+cầu(?:\s+khắt\s+khe)?\s+của\s+rubric(?:\s+của\s+đề)?\b/gi,
      'theo yêu cầu đề bài'
    )
    .replace(
      /\b(?:dựa\s+trên|căn\s+cứ|chiếu\s+theo|theo)\s+(?:chuẩn\s+|quy\s+định\s+|tiêu\s+chí\s+)?rubric(?:\s+(?:của\s+đề|chấm\s+điểm|v-sat))?\b/gi,
      ''
    )
    .replace(
      /\b(?:trong|của|ở)\s+rubric(?:\s+(?:của\s+đề|chấm\s+điểm|v-sat))?\b/gi,
      ''
    )
    .replace(/\brubric(?:\s+(?:của\s+đề|chấm\s+điểm|v-sat))?\b/gi, '')
    .replace(/\(\s*[,;:\-–—]?\s*\)/g, '')
    .replace(/\(\s*[,;:\-–—]+\s*/g, '(')
    .replace(/\s*[,;:\-–—]+\s*\)/g, ')')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])\s*([,.;:!?])/g, '$2')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/[\s,;:\-–—]+$/g, '')
    .trim();
}

export function applyEssayScoringGuardrails(rawGrade, context = {}) {
  if (!rawGrade || typeof rawGrade !== 'object' || !Array.isArray(rawGrade.criteria)) {
    return null;
  }

  const essayText = String(context.essayText || '').trim();
  const prompt = String(context.prompt || '');
  const rubricText =
    typeof context.rubric === 'string' ? context.rubric : formatRubricToText(context.rubric);
  const rubricData =
    context.rubricData && typeof context.rubricData === 'object'
      ? context.rubricData
      : typeof context.rubric === 'object' && context.rubric !== null
        ? context.rubric
        : null;
  const keywords = Array.isArray(context.keywords) ? context.keywords : [];

  const wordCount = essayText ? countVietnameseWords(essayText) : Math.max(0, Number(context.wordCount) || 0);
  const paragraphCount = essayText
    ? countParagraphs(essayText)
    : Math.max(1, Number(context.paragraphCount) || 1);

  const wcInfo = computeWordCountAnalysis(wordCount);
  const evidenceInfo = essayText ? analyzeEvidenceQuality(essayText) : null;
  const counterRequired = rubricData?.counterArgumentRequired === true;
  const detectedCounter = essayText ? hasCounterArgumentSignal(essayText) : true;
  const offTopicSignal = essayText
    ? detectOffTopicSignal(essayText, prompt, rubricText, keywords)
    : { offTopicDetected: false, reason: '' };
  const formIssues = essayText ? detectFormIssues(essayText) : [];

  const offTopicDetected = Boolean(rawGrade.offTopicDetected || offTopicSignal.offTopicDetected);
  const offTopicReason = sanitizeEssayFeedbackText(
    String(rawGrade.offTopicReason || '').trim() || offTopicSignal.reason || ''
  );
  const offTypeDetected = Boolean(rawGrade.offTypeDetected) && !offTopicDetected;
  const offTypeReason = sanitizeEssayFeedbackText(String(rawGrade.offTypeReason || '').trim());

  // Resolve evidenceQuality strictly
  let evidenceQuality = String(rawGrade.evidenceQuality || '').trim().toLowerCase();
  if (!['specific', 'vague', 'missing'].includes(evidenceQuality)) {
    evidenceQuality = evidenceInfo ? evidenceInfo.quality : 'specific';
  } else if (evidenceInfo) {
    if (evidenceQuality === 'specific' && !evidenceInfo.hasSpecific && evidenceInfo.hasVagueCliché) {
      evidenceQuality = evidenceInfo.quality;
    } else if (evidenceQuality === 'vague' && evidenceInfo.quality === 'missing') {
      evidenceQuality = 'missing';
    }
  }

  // Resolve counterArgumentStatus strictly
  let counterArgumentStatus = String(rawGrade.counterArgumentStatus || 'not_applicable').trim();
  if (counterRequired) {
    if (counterArgumentStatus === 'required_missing' || (essayText && !detectedCounter)) {
      counterArgumentStatus = 'required_missing';
    } else {
      counterArgumentStatus = 'required_present';
    }
  }

  const penaltiesSet = new Set(
    (Array.isArray(rawGrade.penaltiesApplied) ? rawGrade.penaltiesApplied : [])
      .map((p) => sanitizeEssayFeedbackText(p))
      .filter(Boolean)
  );
  const addPenalty = (msg) => {
    const clean = sanitizeEssayFeedbackText(msg);
    if (clean) penaltiesSet.add(clean);
  };

  const defaults = [
    { key: 'form', name: 'Hình thức và diễn đạt', weightPct: 15, maxScore: 4.5 },
    { key: 'topic', name: 'Xác định đúng vấn đề nghị luận & đúng dạng đề', weightPct: 15, maxScore: 4.5 },
    { key: 'content', name: 'Triển khai vấn đề nghị luận', weightPct: 50, maxScore: 15.0 },
    { key: 'creativity', name: 'Sáng tạo — điểm thưởng', weightPct: 20, maxScore: 6.0 },
  ];

  const criteria = defaults.map((def, idx) => {
    const found = rawGrade.criteria.find((c) => c?.key === def.key) || rawGrade.criteria[idx] || {};
    const rawScore = Number(found.score);
    let score = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(def.maxScore, roundQuarter(rawScore)))
      : 0;
    let comment = String(found.comment || '').trim() || 'Đã đánh giá theo barem V-SAT.';
    let level = String(found.level || '').trim();

    if (def.key === 'form') {
      let maxForm = wcInfo.maxFormScore;
      if (wcInfo.status === 'over') {
        addPenalty(
          `Vượt giới hạn 200 chữ (${wordCount} chữ): trừ tối thiểu ${wcInfo.minPenalty}đ ở tiêu chí Hình thức (tối đa ${wcInfo.maxFormScore}/4.5đ).`
        );
        if (!/200|vượt/i.test(comment)) {
          comment = `${wcInfo.message}. ${comment}`.trim();
        }
      } else if (wcInfo.status === 'under' && wordCount < 130) {
        addPenalty(
          `Dung lượng quá ngắn (${wordCount} chữ < 130 chữ): khống chế Hình thức tối đa ${wcInfo.maxFormScore}/4.5đ.`
        );
        if (!/ngắn|chữ/i.test(comment)) {
          comment = `${wcInfo.message} ${comment}`.trim();
        }
      }

      if (paragraphCount >= 2) {
        maxForm = Math.min(maxForm, 1.5);
        addPenalty(`Tách ${paragraphCount} đoạn văn: khóa trần Hình thức tối đa 1.5/4.5đ.`);
        if (!/đoạn/i.test(comment)) {
          comment = `Tách thành ${paragraphCount} đoạn (khống chế tối đa 1.5/4.5đ). ${comment}`.trim();
        }
      }

      if (score > maxForm) {
        score = roundQuarter(maxForm);
      }
      level = resolveBandLabel(score, 4.5);
    } else if (def.key === 'topic') {
      if (offTopicDetected) {
        score = Math.min(score, 0.5);
        level = 'Lạc đề';
        addPenalty('Lạc đề: khống chế tổng điểm dưới 12/30đ.');
      } else if (offTypeDetected) {
        score = Math.min(score, 1.5);
        level = 'Lệch dạng';
      } else {
        if (wordCount < 60) score = Math.min(score, 2.0);
        else if (wordCount < 90) score = Math.min(score, 2.5);
        level = resolveBandLabel(score, 4.5);
      }
    } else if (def.key === 'content') {
      let maxContent = 15.0;
      if (offTopicDetected) {
        maxContent = Math.min(maxContent, 3.0);
      } else if (offTypeDetected) {
        maxContent = Math.min(maxContent, 7.5);
      }

      if (wordCount < 60) {
        maxContent = Math.min(maxContent, 3.5);
      } else if (wordCount < 90) {
        maxContent = Math.min(maxContent, 5.5);
      } else if (wordCount < 100) {
        maxContent = Math.min(maxContent, 7.0);
      }

      if (evidenceQuality === 'missing') {
        maxContent = Math.min(maxContent, 11.0);
        addPenalty('Không có dẫn chứng thực tế (0/3.5đ mục Dẫn chứng).');
        if (!/dẫn chứng/i.test(comment)) {
          comment = `Thiếu dẫn chứng thực tế (0/3.5đ mục Dẫn chứng). ${comment}`.trim();
        }
      } else if (evidenceQuality === 'vague') {
        maxContent = Math.min(maxContent, 12.0);
        addPenalty('Dẫn chứng chưa cụ thể (còn chung chung, thiếu tên riêng/sự kiện/số liệu): khóa trần mục Dẫn chứng tối đa 1.0/3.5đ.');
        if (!/chung chung|chưa cụ thể|1\.0/i.test(comment)) {
          comment = `Dẫn chứng còn chung chung (khóa trần 1.0/3.5đ mục Dẫn chứng). ${comment}`.trim();
        }
      }

      if (counterArgumentStatus === 'required_missing') {
        maxContent = Math.min(maxContent, 12.0);
        if (rawScore > 0) {
          score = Math.min(score, Math.max(0, roundQuarter(rawScore - 2.0)));
        }
        if (evidenceQuality !== 'specific') {
          maxContent = Math.min(maxContent, evidenceQuality === 'missing' ? 7.5 : 8.5);
        }
        addPenalty(
          'Thiếu phản đề bắt buộc: trừ tối thiểu 2.0đ ở Triển khai vấn đề và khóa trần Sáng tạo tối đa 3.0/6.0đ.'
        );
        if (!/phản đề/i.test(comment)) {
          comment = `Thiếu phản đề bắt buộc theo yêu cầu đề (trừ tối thiểu 2.0đ). ${comment}`.trim();
        }
      }

      if (score > maxContent) {
        score = roundQuarter(maxContent);
      }
      level = resolveBandLabel(score, 15.0);
    } else if (def.key === 'creativity') {
      let maxCreativity = 6.0;
      if (offTopicDetected) maxCreativity = Math.min(maxCreativity, 1.0);
      else if (offTypeDetected) maxCreativity = Math.min(maxCreativity, 2.5);

      if (wordCount < 60) maxCreativity = Math.min(maxCreativity, 1.0);
      else if (wordCount < 90) maxCreativity = Math.min(maxCreativity, 1.5);
      else if (wordCount < 100) maxCreativity = Math.min(maxCreativity, 2.0);

      if (evidenceQuality !== 'specific') {
        maxCreativity = Math.min(maxCreativity, 3.5);
      }
      if (counterArgumentStatus === 'required_missing') {
        maxCreativity = Math.min(maxCreativity, evidenceQuality !== 'specific' ? 2.0 : 3.0);
      }

      if (score > maxCreativity) {
        score = roundQuarter(maxCreativity);
      }
      level = resolveBandLabel(score, 6.0);
    }

    return {
      key: def.key,
      name: String(found.name || def.name),
      weightPct: def.weightPct,
      maxScore: def.maxScore,
      score: roundQuarter(Math.max(0, Math.min(def.maxScore, score))),
      level,
      comment,
    };
  });

  if (offTypeDetected) {
    addPenalty(
      'Lệch dạng đề: khóa trần Xác định vấn đề tối đa 1.5/4.5đ và Triển khai vấn đề tối đa 7.5/15.0đ.'
    );
  }

  let totalScore = Math.min(
    MAX_ESSAY_SCORE,
    roundQuarter(criteria.reduce((sum, c) => sum + (Number(c.score) || 0), 0))
  );

  // Enforce strict < 12/30 ceiling for <90 words or off-topic
  if ((wordCount < 90 || offTopicDetected) && totalScore >= 12) {
    totalScore = 11.5;
  }

  const rawWeakPoints = Array.isArray(rawGrade.weakPoints)
    ? rawGrade.weakPoints
        .map((wp) => {
          if (typeof wp === 'string') {
            return { quote: '', issue: sanitizeEssayFeedbackText(wp), rewriteSuggestion: '' };
          }
          if (!wp || typeof wp !== 'object') return null;
          return {
            quote: String(wp.quote || '').trim(),
            issue: sanitizeEssayFeedbackText(wp.issue || ''),
            rewriteSuggestion: sanitizeEssayFeedbackText(wp.rewriteSuggestion || wp.suggestion || ''),
          };
        })
        .filter((wp) => wp && (wp.quote || wp.issue || wp.rewriteSuggestion))
        .slice(0, 3)
    : [];

  const weakPoints =
    rawWeakPoints.length > 0
      ? rawWeakPoints
      : essayText
        ? extractFallbackWeakPoints({
            essayText,
            wordCount,
            paragraphCount,
            evidenceInfo,
            counterRequired,
            hasCounter: counterArgumentStatus !== 'required_missing',
            offTopicDetected,
            formIssues,
          })
        : [];

  const rewriteSuggestion = sanitizeEssayFeedbackText(
    String(rawGrade.rewriteSuggestion || '').trim() ||
      weakPoints.find((wp) => wp.rewriteSuggestion)?.rewriteSuggestion ||
      ''
  );

  const improvements = Array.isArray(rawGrade.improvements)
    ? rawGrade.improvements.map((t) => sanitizeEssayFeedbackText(t)).filter(Boolean)
    : [];
  if (wcInfo.status === 'over' && !improvements.some((t) => /200|vượt/i.test(t))) {
    improvements.unshift(`Dung lượng ${wordCount} chữ đã vượt giới hạn 200 chữ, bị trừ điểm dung lượng.`);
  }
  if (paragraphCount >= 2 && !improvements.some((t) => /đoạn/i.test(t))) {
    improvements.unshift(`Gộp ${paragraphCount} đoạn thành duy nhất 01 đoạn văn liền mạch.`);
  }

  const dedupedPenalties = Array.from(penaltiesSet).reduce((acc, item) => {
    const patterns = [
      /lệch dạng/i,
      /lạc đề/i,
      /(?:vượt|quá).{0,20}200\s*chữ/i,
      /(?:quá ngắn|chưa đạt dung lượng|<\s*(?:60|100|130)\s*chữ)/i,
      /tách.*đoạn/i,
      /thiếu phản đề/i,
      /dẫn chứng/i,
    ];
    const catIdx = patterns.findIndex((re) => re.test(item));
    if (catIdx !== -1) {
      const existingIdx = acc.findIndex((x) => patterns[catIdx].test(x));
      if (existingIdx !== -1) {
        if (item.length > acc[existingIdx].length) acc[existingIdx] = item;
        return acc;
      }
    }
    acc.push(item);
    return acc;
  }, []);

  return {
    ...rawGrade,
    totalScore,
    maxScore: MAX_ESSAY_SCORE,
    wordCount,
    paragraphCount,
    offTypeDetected,
    offTypeReason,
    offTopicDetected,
    offTopicReason,
    evidenceQuality,
    counterArgumentStatus,
    penaltiesApplied: dedupedPenalties,
    criteria,
    strengths: Array.isArray(rawGrade.strengths)
      ? rawGrade.strengths.map((s) => sanitizeEssayFeedbackText(s)).filter(Boolean).slice(0, 5)
      : [],
    improvements: improvements.slice(0, 6),
    weakPoints,
    rewriteSuggestion,
  };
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
 * Bộ chấm Offline Fallback (siết chặt theo chuẩn giám khảo V-SAT, không cộng điểm dễ dãi, có guardrails)
 */
export function gradeEssayOfflineFallback({
  prompt = '',
  rubric = '',
  keywords = [],
  outlineHint = '',
  essayText = '',
  wordCount: givenWordCount = null,
  paragraphCount: givenParagraphCount = null,
  fallbackReasonCode = 'OFFLINE_FALLBACK',
  fallbackReasonVi = '',
}) {
  const clean = String(essayText || '').trim();
  const wordCount = givenWordCount ?? countVietnameseWords(clean);
  const paragraphCount = givenParagraphCount ?? countParagraphs(clean);
  const lower = clean.toLowerCase();
  const rubricObj = typeof rubric === 'object' && rubric !== null ? rubric : null;
  const rubricText = formatRubricToText(rubric);

  // 1. Hình thức và diễn đạt (4.5đ)
  const wcInfo = computeWordCountAnalysis(wordCount);
  const formIssues = detectFormIssues(clean);
  let formScore = 4.5 - wcInfo.penalty - Math.min(1.5, formIssues.length * 0.5);
  const formNotes = [];
  if (wcInfo.status === 'optimal') {
    formNotes.push(`Dung lượng đạt chuẩn (${wordCount} chữ, trong vùng 150–200 chữ).`);
  } else {
    formNotes.push(`${wcInfo.message}.`);
  }
  if (paragraphCount >= 2) {
    formScore = Math.min(formScore, 1.5);
    formNotes.push(`Đang tách thành ${paragraphCount} đoạn (khống chế tối đa 1.5/4.5đ theo quy định).`);
  } else {
    formNotes.push('Đảm bảo hình thức 01 đoạn văn hoàn chỉnh.');
  }
  if (formIssues.length > 0) {
    formNotes.push(...formIssues);
  }
  formScore = roundQuarter(Math.max(0, Math.min(4.5, formScore)));

  // 2. Xác định đúng vấn đề nghị luận & đúng dạng đề (4.5đ)
  const offTopic = detectOffTopicSignal(clean, prompt, rubricText, keywords);
  const promptKeywords = Array.from(new Set(tokenizeContentWords(prompt)));
  const rubricKeywords = extractKeywordsFromPromptAndRubric(prompt, rubricText, keywords);
  const matchedKeywords = rubricKeywords.filter((kw) => lower.includes(kw));
  const matchedPromptKeywords = promptKeywords.filter((kw) => lower.includes(kw));
  const firstSentence = clean.split(/[.!?…]+/)[0]?.toLowerCase() || '';
  const openingHits = promptKeywords.filter((kw) => firstSentence.includes(kw)).length;

  const kwRatio =
    rubricKeywords.length > 0 ? matchedKeywords.length / Math.min(10, rubricKeywords.length) : 0.4;
  let topicScore = offTopic.offTopicDetected
    ? 0.5
    : roundQuarter(Math.min(4.25, Math.max(1.25, 1.25 + kwRatio * 2.5 + (openingHits >= 2 ? 0.5 : 0))));
  const topicComment = offTopic.offTopicDetected
    ? offTopic.reason
    : matchedPromptKeywords.length >= 3 && openingHits >= 1
      ? `Xác định đúng vấn đề nghị luận (bám sát từ khóa đề: ${matchedPromptKeywords.slice(0, 4).join(', ')}).`
      : 'Cần nêu trực diện và bám sát hơn nữa trọng tâm và đúng dạng đề ngay từ câu mở đoạn.';

  // 3. Triển khai vấn đề nghị luận (15.0đ) — chấm tách bạch 4 ý con
  const hasExplain = /(là|nghĩa là|có thể hiểu|chính là|tức là|được hiểu)/i.test(lower);
  const causalMatches =
    lower.match(/(bởi vì|vì sao|như thế nào|do đó|vì vậy|từ đó|dẫn đến|hệ quả|tác động|bản chất|nguyên nhân|giải pháp)/gi) ||
    [];
  const hasConclusion = /(tóm lại|vì thế|mỗi người|bản thân|chúng ta|cần phải|bài học|hãy|chủ động)/i.test(lower);
  const evidenceInfo = analyzeEvidenceQuality(clean);
  const counterRequired = rubricObj?.counterArgumentRequired === true;
  const hasCounter = hasCounterArgumentSignal(clean);

  // 3a. Giải thích (2.0đ)
  const explainScore = hasExplain ? 1.5 : 0.5;
  // 3b. Bàn luận & phân tích sâu (5.5đ)
  const rawTokens = clean.toLowerCase().split(/\s+/).filter(Boolean);
  const lexicalDiversity = rawTokens.length > 0 ? new Set(rawTokens).size / rawTokens.length : 0;
  let analysisScore = 1.5;
  if (causalMatches.length >= 3) analysisScore += 2.25;
  else if (causalMatches.length >= 1) analysisScore += 1.25;
  if (lexicalDiversity >= 0.55 && wordCount >= 140) analysisScore += 1.0;
  analysisScore = Math.min(5.5, analysisScore);
  // 3c. Dẫn chứng thực tế (3.5đ)
  const evidenceScore =
    evidenceInfo.quality === 'specific'
      ? 3.0
      : evidenceInfo.quality === 'vague'
        ? 1.0
        : 0;
  // 3d. Phản đề & Liên hệ (4.0đ)
  let reflectionScore = hasConclusion ? 1.75 : 0.75;
  if (counterRequired) {
    reflectionScore += hasCounter ? 1.75 : -0.75;
  } else if (hasCounter) {
    reflectionScore += 1.0;
  }
  reflectionScore = Math.max(0, Math.min(4.0, reflectionScore));

  let contentScore = roundQuarter(
    Math.max(0, Math.min(15.0, explainScore + analysisScore + evidenceScore + reflectionScore))
  );

  const contentParts = [];
  if (hasExplain && causalMatches.length >= 2) {
    contentParts.push('Có giải thích và phân tích lí lẽ nhân–quả tương đối rõ.');
  } else {
    contentParts.push('Phân tích lí lẽ còn mỏng, cần đào sâu "vì sao / như thế nào" thay vì nêu ý liệt kê.');
  }
  if (evidenceInfo.quality === 'specific') {
    contentParts.push('Có dẫn chứng thực tế cụ thể gắn với luận điểm.');
  } else if (evidenceInfo.quality === 'vague') {
    contentParts.push('Dẫn chứng còn chung chung, chưa nêu tên riêng/sự kiện/số liệu xác thực (tối đa 1.0/3.5đ).');
  } else {
    contentParts.push('Chưa có dẫn chứng thực tế minh họa (0/3.5đ mục Dẫn chứng).');
  }
  if (counterRequired && !hasCounter) {
    contentParts.push('Thiếu phản đề bắt buộc theo yêu cầu đề (bị trừ tối thiểu 2.0đ).');
  }

  // 4. Sáng tạo — điểm thưởng (6.0đ) — không cho điểm thoáng
  const hasImagery =
    /(ngọn lửa|hành trang|chìa khóa|nền tảng|ánh sáng|bước đệm|gốc rễ|dòng chảy|sợi dây|kim chỉ nam|la bàn|mái chèo|con dao hai lưỡi)/i.test(
      lower
    );
  const hasSolutionOrDepth = /(giải pháp|kiểm chứng|phản biện|tự chủ|làm chủ|bản sắc|trách nhiệm)/i.test(lower);
  let creativityScore = 1.5;
  if (hasImagery) creativityScore += 0.75;
  if (hasSolutionOrDepth && causalMatches.length >= 2) creativityScore += 0.75;
  if (hasCounter && evidenceInfo.quality === 'specific') creativityScore += 1.0;
  creativityScore = roundQuarter(Math.min(4.5, creativityScore));

  const creativityComment =
    creativityScore >= 3.25
      ? 'Có điểm nhấn diễn đạt hoặc góc nhìn mở rộng hợp lí (chấm sơ bộ offline).'
      : 'Bài viết còn an toàn theo công thức, thiếu câu văn đắt giá hoặc góc nhìn phản biện sắc nét.';

  const weakPoints = extractFallbackWeakPoints({
    essayText: clean,
    wordCount,
    paragraphCount,
    evidenceInfo,
    counterRequired,
    hasCounter,
    offTopicDetected: offTopic.offTopicDetected,
    formIssues,
  });

  const strengths = [];
  if (wcInfo.status === 'optimal' && paragraphCount === 1) {
    strengths.push(`Đảm bảo đúng 01 đoạn văn và dung lượng chuẩn (${wordCount} chữ).`);
  }
  if (matchedPromptKeywords.length >= 3) {
    strengths.push('Bám sát các từ khóa trọng tâm của đề bài.');
  }
  if (evidenceInfo.quality === 'specific') {
    strengths.push('Có dẫn chứng thực tế cụ thể.');
  }
  if (hasCounter) {
    strengths.push('Có ý thức mở rộng hoặc phản biện hai chiều.');
  }
  if (strengths.length === 0) {
    strengths.push('Đã hoàn thành bài viết theo cấu trúc cơ bản.');
  }

  const improvements = [];
  if (evidenceInfo.quality !== 'specific') {
    improvements.push('Thay dẫn chứng chung chung bằng 1 sự kiện/tên riêng/số liệu xác thực và phân tích ngắn.');
  }
  if (counterRequired && !hasCounter) {
    improvements.push('Bổ sung 1–2 câu phản đề hai chiều (tránh cực đoan, phê phán thái độ lệch lạc) trước câu kết.');
  }
  if (causalMatches.length < 2) {
    improvements.push('Đào sâu phân tích "vì sao" và "như thế nào" thay cho lối liệt kê ý.');
  }

  const resolvedReasonVi =
    String(fallbackReasonVi || '').trim() ||
    'Không thể kết nối tới giám khảo AI lúc này nên hệ thống tạm chấm sơ bộ bằng bộ chấm dự phòng.';

  const rawResult = {
    mode: 'offline-fallback',
    gradingSource: 'fallback',
    fallbackReasonCode: String(fallbackReasonCode || 'OFFLINE_FALLBACK').trim(),
    fallbackReasonVi: resolvedReasonVi,
    fallbackNotice: `${resolvedReasonVi} Điểm số đã áp dụng đầy đủ các mức phạt cứng và chỉ mang tính tham khảo.`,
    tier1Blocked: false,
    offTypeDetected: false,
    offTypeReason: '',
    offTopicDetected: offTopic.offTopicDetected,
    offTopicReason: offTopic.reason,
    evidenceQuality: evidenceInfo.quality,
    counterArgumentStatus: counterRequired
      ? hasCounter
        ? 'required_present'
        : 'required_missing'
      : hasCounter
        ? 'optional_present'
        : 'not_required_absent',
    penaltiesApplied: [],
    criteria: [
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
    ],
    strengths,
    improvements,
    weakPoints,
    sampleOutline: outlineHint || rubricText || '',
  };

  return applyEssayScoringGuardrails(rawResult, {
    essayText: clean,
    prompt,
    rubric,
    rubricData: rubricObj,
    keywords,
    wordCount,
    paragraphCount,
  });
}

const CLIENT_AI_TIMEOUT_MS = 45000;
const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 413]);
const NON_RETRYABLE_CODES = new Set([
  'MISSING_API_KEY',
  'INVALID_PAYLOAD',
  'PAYLOAD_TOO_LARGE',
  'AI_AUTH_ERROR',
  'AI_BAD_REQUEST',
  'AI_MODEL_UNAVAILABLE',
  'GEMINI_400',
  'GEMINI_401',
  'GEMINI_403',
]);
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

export function buildCompactRubricPayload(rubric) {
  if (!rubric) return { rubric: '', rubricData: null };
  if (typeof rubric === 'string') {
    const trimmed = rubric.trim();
    return {
      rubric: trimmed.length > 1800 ? `${trimmed.slice(0, 1797)}...` : trimmed,
      rubricData: null,
    };
  }
  if (typeof rubric !== 'object') {
    return { rubric: String(rubric).slice(0, 1800), rubricData: null };
  }

  const topicCriterion = Array.isArray(rubric.criteria)
    ? rubric.criteria.find((c) => c?.key === 'topic')
    : null;
  const contentCriterion = Array.isArray(rubric.criteria)
    ? rubric.criteria.find((c) => c?.key === 'content')
    : null;

  const requiredPoints = Array.isArray(contentCriterion?.requiredPoints)
    ? contentCriterion.requiredPoints.map((rp) => ({
        name: rp?.name || '',
        maxPoints: rp?.maxPoints,
        detail: rp?.detail || '',
      }))
    : [];

  return {
    rubric: '',
    rubricData: {
      maxScore: rubric.maxScore || 30,
      maxWords: rubric.maxWords || 200,
      essayType: rubric.essayType || '',
      focusRequirement: rubric.focusRequirement || '',
      counterArgumentRequired:
        typeof rubric.counterArgumentRequired === 'boolean'
          ? rubric.counterArgumentRequired
          : undefined,
      counterArgumentPolicy: rubric.counterArgumentPolicy || '',
      topicFocus: topicCriterion?.description || '',
      requiredPoints,
      evidenceExamplesVi: Array.isArray(rubric.evidenceExamplesVi)
        ? rubric.evidenceExamplesVi.slice(0, 2)
        : [],
      keyNotesVi: rubric.keyNotesVi || '',
    },
  };
}

function defaultReasonForStatus(status) {
  if (status === 400) return 'Dữ liệu hoặc cấu hình gửi tới AI không hợp lệ (400).';
  if (status === 401) return AUTH_EXPIRED_MESSAGE_VI;
  if (status === 403) return `API key AI không hợp lệ hoặc bị từ chối (${status}).`;
  if (status === 429) return 'Hệ thống AI tạm hết hạn mức lượt chấm (429).';
  if (status === 502) return 'Máy chủ trung gian AI gặp sự cố kết nối (502).';
  if (status === 503) return 'Dịch vụ AI tạm thời quá tải hoặc chưa cấu hình (503).';
  if (status === 504) return 'Máy chủ AI phản hồi quá thời gian chờ (504).';
  return `Máy chủ AI trả về lỗi HTTP ${status}.`;
}

/**
 * Chấm điểm 2 tầng:
 * - Tầng 1: Tiền kiểm tra bằng code
 * - Tầng 2: AI Rubric Grader (/api/grade-essay) + Hậu kiểm guardrails cứng + Offline Fallback
 */
export async function gradeEssay({
  prompt = '',
  rubric = '',
  keywords = [],
  outlineHint = '',
  essayText = '',
  onStatusChange = null,
  retryDelayMs = 1200,
}) {
  const tier1 = runTier1EssayCheck(essayText, prompt);
  if (!tier1.passed) {
    return tier1.result;
  }

  const { wordCount, paragraphCount } = tier1;
  const rubricText = formatRubricToText(rubric);
  const rubricData = typeof rubric === 'object' && rubric !== null ? rubric : null;
  const compactPayload = buildCompactRubricPayload(rubric);

  let fallbackReasonCode = 'AI_UNAVAILABLE';
  let fallbackReasonVi = 'Không thể kết nối tới giám khảo AI lúc này.';

  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt === 0) {
      onStatusChange?.('grading');
    } else {
      onStatusChange?.('retrying');
      if (retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }

    try {
      const authRes = await fetchWithFirebaseAuth('/api/grade-essay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(CLIENT_AI_TIMEOUT_MS),
        body: JSON.stringify({
          prompt,
          rubric: compactPayload.rubric,
          rubricData: compactPayload.rubricData,
          essayText,
          wordCount,
          paragraphCount,
        }),
      });

      if (authRes.authFailed || !authRes.response) {
        fallbackReasonCode = 'UNAUTHORIZED';
        fallbackReasonVi = authRes.errorMessageVi || AUTH_EXPIRED_MESSAGE_VI;
        break;
      }

      const res = authRes.response;

      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (!data || !Array.isArray(data.criteria)) {
          fallbackReasonCode = 'INVALID_AI_RESPONSE';
          fallbackReasonVi = 'Dữ liệu trả về từ giám khảo AI không đúng định dạng.';
          if (attempt === 0) continue;
          break;
        }

        const guarded = applyEssayScoringGuardrails(
          {
            ...data,
            mode: 'ai',
            gradingSource: 'ai',
            provider: 'ai',
            model: '',
            tier1Blocked: false,
            fallbackReasonCode: null,
            fallbackReasonVi: '',
            sampleOutline: data.sampleOutline || outlineHint || '',
          },
          {
            essayText,
            prompt,
            rubric: rubricText,
            rubricData,
            keywords,
            wordCount,
            paragraphCount,
          }
        );

        if (!guarded) {
          fallbackReasonCode = 'INVALID_AI_RESPONSE';
          fallbackReasonVi = 'Không thể chuẩn hóa kết quả chấm từ AI.';
          if (attempt === 0) continue;
          break;
        }
        return guarded;
      }

      const errBody = await res.json().catch(() => null);
      const rawCode = String(errBody?.errorCode || '').trim();
      const reasonCode = rawCode
        ? rawCode.replace(/^GEMINI_/i, 'AI_')
        : errBody?.upstreamStatus
          ? `AI_HTTP_${errBody.upstreamStatus}`
          : `HTTP_${res.status}`;
      const rawReasonVi = String(errBody?.messageVi || errBody?.error || '').trim();
      const reasonVi = rawReasonVi
        ? rawReasonVi.replace(/\b(?:Gemini|Groq)\b/gi, 'hệ thống AI').replace(/GEMINI_/g, 'AI_')
        : defaultReasonForStatus(res.status);

      fallbackReasonCode = reasonCode;
      fallbackReasonVi = reasonVi;

      const isNonRetryable =
        NON_RETRYABLE_STATUSES.has(res.status) || NON_RETRYABLE_CODES.has(reasonCode);
      const canRetry = !isNonRetryable && RETRYABLE_STATUSES.has(res.status);

      if (attempt === 0 && canRetry) {
        continue;
      }
      break;
    } catch (err) {
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (isOffline) {
        fallbackReasonCode = 'NETWORK_OFFLINE';
        fallbackReasonVi = 'Thiết bị đang ngoại tuyến (không có kết nối mạng).';
        break;
      }
      const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      if (isTimeout) {
        fallbackReasonCode = 'CLIENT_TIMEOUT';
        fallbackReasonVi = 'Hết thời gian chờ phản hồi từ máy chủ AI (45 giây).';
      } else {
        fallbackReasonCode = 'NETWORK_ERROR';
        fallbackReasonVi = 'Lỗi kết nối mạng tới máy chủ chấm bài AI.';
      }
      if (attempt === 0) {
        continue;
      }
      break;
    }
  }

  return gradeEssayOfflineFallback({
    prompt,
    rubric,
    keywords,
    outlineHint,
    essayText,
    wordCount,
    paragraphCount,
    fallbackReasonCode,
    fallbackReasonVi,
  });
}
