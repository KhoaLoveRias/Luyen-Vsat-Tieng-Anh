import dns from 'node:dns';

dns.setDefaultResultOrder('ipv4first');

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL_CACHE_TTL_MS = 15 * 60 * 1000;
const PER_MODEL_TIMEOUT_MS = 14000;
const MAX_MODEL_ATTEMPTS = 8;

const STATIC_FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-flash-latest',
];

const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
];

let cachedModels = null;
let cachedModelsExpiresAt = 0;
let lastWorkingModel = null;

function buildGeminiEndpoint(modelName) {
  return `${GEMINI_API_BASE}/${encodeURIComponent(modelName)}:generateContent`;
}

async function getCandidateModels(apiKey) {
  const now = Date.now();
  if (!cachedModels || now > cachedModelsExpiresAt) {
    try {
      const res = await fetch(
        `${GEMINI_API_BASE}?key=${encodeURIComponent(String(apiKey).trim())}`,
        { method: 'GET', signal: AbortSignal.timeout(6000) }
      );
      if (res.ok) {
        const data = await res.json().catch(() => null);
        const list = (data?.models || [])
          .filter((m) => {
            const name = String(m?.name || '');
            const methods = m?.supportedGenerationMethods || [];
            return (
              methods.includes('generateContent') &&
              /^models\/gemini-/i.test(name) &&
              !/embedding|imagen|image|veo|tts|aqa|audio/i.test(name)
            );
          })
          .map((m) => String(m.name).replace(/^models\//, ''))
          .filter(Boolean);
        if (list.length > 0) {
          list.sort((a, b) => {
            const aFlash = /flash/i.test(a) && !/lite/i.test(a) ? 0 : /flash/i.test(a) ? 1 : 2;
            const bFlash = /flash/i.test(b) && !/lite/i.test(b) ? 0 : /flash/i.test(b) ? 1 : 2;
            if (aFlash !== bFlash) return aFlash - bFlash;
            return b.localeCompare(a);
          });
          cachedModels = list;
          cachedModelsExpiresAt = now + MODEL_CACHE_TTL_MS;
        }
      }
    } catch {
      // Ignore discovery error and use static list
    }
  }

  const baseList = cachedModels && cachedModels.length > 0 ? cachedModels : STATIC_FALLBACK_MODELS;
  const prioritized = [
    process.env.GEMINI_MODEL,
    lastWorkingModel,
    ...baseList,
    ...STATIC_FALLBACK_MODELS,
  ].filter((name) => typeof name === 'string' && name.trim().length > 0);

  return Array.from(new Set(prioritized.map((m) => m.trim().replace(/^models\//, ''))));
}

const STOPWORDS_VI = new Set([
  'là', 'và', 'của', 'cho', 'trong', 'với', 'về', 'các', 'những', 'một', 'hai', 'ba',
  'được', 'bị', 'đã', 'đang', 'sẽ', 'không', 'có', 'này', 'đó', 'kia', 'nào', 'khi',
  'như', 'thì', 'mà', 'để', 'từ', 'tại', 'trên', 'dưới', 'cũng', 'rất', 'quá', 'hơn',
  'nhất', 'vì', 'nên', 'nếu', 'tuy', 'nhưng', 'hoặc', 'hay', 'bởi', 'theo', 'qua',
  'hãy', 'viết', 'đoạn', 'văn', 'nghị', 'luận', 'xã', 'hội', 'tối', 'đa', 'chữ',
  'trình', 'bày', 'suy', 'nghĩ', 'anh', 'chị', 'bàn', 'vai', 'trò', 'ý', 'nghĩa',
]);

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

function roundQuarter(num) {
  return Math.round(num * 4) / 4;
}

function countVietnameseWords(text) {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  return clean
    .replace(/[\u201C\u201D\u2018\u2019"'()[\]{}<>.,!?;:…—–\-/\\|@#$%^&*_+=~`]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((tok) => tok.length > 0 && /[\p{L}\p{N}]/u.test(tok)).length;
}

function countParagraphs(text) {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  return clean
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean).length;
}

function computeWordCountAnalysis(wordCount) {
  const count = Math.max(0, Number(wordCount) || 0);
  if (count === 0) return { status: 'empty', penalty: 4.5, minPenalty: 4.5, maxFormScore: 0 };
  if (count < 60) return { status: 'under', penalty: 4.0, minPenalty: 4.0, maxFormScore: 0.5 };
  if (count < 100) return { status: 'under', penalty: 3.0, minPenalty: 3.0, maxFormScore: 1.5 };
  if (count < 130) return { status: 'under', penalty: 2.0, minPenalty: 2.0, maxFormScore: 2.5 };
  if (count < 150) return { status: 'under', penalty: 0.5, minPenalty: 0.5, maxFormScore: 4.0 };
  if (count <= 200) return { status: 'optimal', penalty: 0, minPenalty: 0, maxFormScore: 4.5 };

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
  return { status: 'over', penalty, minPenalty, maxFormScore };
}

function tokenizeContentWords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS_VI.has(w));
}

function analyzeEvidenceQuality(essayText) {
  const clean = String(essayText || '').trim();
  if (!clean) return { quality: 'missing', hasSpecific: false, hasVagueCliché: false };

  const hasYearOrStat =
    /(?:\bnăm\s*(?:19|20)\d{2}\b|\b(?:19|20)\d{2}\b|\b\d+(?:[.,]\d+)?\s*(?:%|phần trăm|triệu|tỉ|tỷ|nghìn|ngàn)\b)/i.test(
      clean
    );
  const hasNamedOrgOrEvent =
    /(?:\bOpenAI\b|\bChatGPT\b|\bGoogle\b|\bMicrosoft\b|\bUNESCO\b|\bWHO\b|\bUNICEF\b|\bHarvard\b|\bMIT\b|\bOxford\b|\bStanford\b|\bCambridge\b|\bNASA\b|Đại học\s+\p{Lu}[\p{L}\s]{2,}|Nghiên cứu của\s+\p{Lu}[\p{L}\s]{2,}|Vụ việc\s+[\p{L}\s]{2,}|Báo cáo của\s+\p{Lu}[\p{L}\s]{2,}|nhà văn\s+\p{Lu}[\p{L}]+|bác sĩ\s+\p{Lu}[\p{L}]+|giáo sư\s+\p{Lu}[\p{L}]+|tác giả\s+\p{Lu}[\p{L}]+|luật sư\s+(?:tại\s+)?\p{Lu}[\p{L}]+)/u.test(
      clean
    );

  let hasMidSentenceProperNoun = false;
  const sentences = clean.split(/[.!?…]+/).map((s) => s.trim()).filter(Boolean);
  for (const sent of sentences) {
    const words = sent.split(/\s+/);
    if (words.length < 3) continue;
    const body = words.slice(1).join(' ');
    const matches = body.match(/\b\p{Lu}\p{Ll}+(?:\s+\p{Lu}\p{Ll}+)+\b/gu) || [];
    for (const m of matches) {
      if (!GENERIC_PROPER_NOUNS.has(m.toLowerCase())) {
        hasMidSentenceProperNoun = true;
        break;
      }
    }
    if (hasMidSentenceProperNoun) break;
  }

  const hasSpecific = hasYearOrStat || hasNamedOrgOrEvent || hasMidSentenceProperNoun;
  const hasVagueCliché = VAGUE_EVIDENCE_PATTERNS.some((re) => re.test(clean));
  const hasEvidenceCue =
    /(ví dụ|minh chứng|chẳng hạn|dẫn chứng|thực tế cho thấy|theo thống kê|sự cố|sự kiện|câu chuyện|tấm gương)/i.test(
      clean
    );

  if (hasSpecific) return { quality: 'specific', hasSpecific: true, hasVagueCliché };
  if (hasVagueCliché || hasEvidenceCue) return { quality: 'vague', hasSpecific: false, hasVagueCliché };
  return { quality: 'missing', hasSpecific: false, hasVagueCliché: false };
}

function hasCounterArgumentSignal(essayText) {
  const clean = String(essayText || '').trim();
  if (!clean) return false;
  if (
    /(tuy nhiên|tuy vậy|dẫu vậy|\bsong\b|ngược lại|trái lại|thế nhưng|mặt trái|ở chiều ngược lại|phản đề|không có nghĩa là|không đồng nghĩa|phê phán|đáng phê phán|cực đoan|bài xích|đáng tiếc|đáng buồn|chớ nên|đừng nhầm lẫn|tránh rơi vào|thay vì|một bộ phận)/i.test(
      clean
    )
  ) {
    return true;
  }
  return (
    /bên cạnh đó/i.test(clean) &&
    /(nhưng|cần tránh|không ít|lệ thuộc|thụ động|thiếu|mặt trái)/i.test(clean)
  );
}

const GENERIC_ESSAY_WORDS = new Set([
  'con', 'người', 'bản', 'thân', 'xã', 'hội', 'cuộc', 'sống', 'hiện', 'nay',
  'vấn', 'đề', 'trẻ', 'bạn', 'mỗi', 'chúng', 'ta', 'giá', 'trị',
  'hành', 'động', 'thực', 'tế', 'phát', 'triển',
]);

function detectOffTopicSignal(essayText, prompt = '', rubricText = '') {
  const essayTokens = tokenizeContentWords(essayText);
  if (essayTokens.length < 15) return { offTopicDetected: false, reason: '' };
  const essaySet = new Set(essayTokens);
  const promptTokens = Array.from(new Set(tokenizeContentWords(prompt))).filter(
    (t) => !GENERIC_ESSAY_WORDS.has(t)
  );
  const rubricTokens = Array.from(new Set(tokenizeContentWords(`${prompt} ${rubricText}`)))
    .filter((t) => !GENERIC_ESSAY_WORDS.has(t))
    .slice(0, 18);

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

function resolveBandLabel(score, maxScore, offType = false, offTopic = false) {
  if (offTopic) return 'Lạc đề';
  if (offType) return 'Lệch dạng';
  const ratio = maxScore > 0 ? score / maxScore : 0;
  if (ratio >= 0.78) return 'Tốt';
  if (ratio >= 0.5) return 'Khá';
  if (ratio >= 0.25) return 'Trung bình';
  return 'Chưa đạt';
}

export function buildEssayGraderPrompt({
  prompt,
  rubric,
  rubricData = null,
  essayText,
  wordCount,
  paragraphCount,
}) {
  const essayType = rubricData?.essayType ? String(rubricData.essayType).trim() : '';
  const focusRequirement = rubricData?.focusRequirement
    ? String(rubricData.focusRequirement).trim()
    : '';
  const counterPolicy =
    rubricData?.counterArgumentRequired === true
      ? 'Bắt buộc (phải có cả phản đề hai chiều và liên hệ bản thân)'
      : rubricData?.counterArgumentRequired === false
        ? 'Không bắt buộc (KHÔNG trừ điểm nếu bài viết không có phản đề; chỉ cần liên hệ thiết thực)'
        : rubricData?.counterArgumentPolicy || 'Theo Rubric của đề';

  const systemInstruction = `Bạn là giám khảo chấm thi môn Ngữ văn kỳ thi V-SAT NGHIÊM KHẮC (tuyệt đối chống lạm phát điểm, không chấm rộng tay).
Trước khi chấm nội dung, BẮT BUỘC đối chiếu thông số định lượng đã được hệ thống đo chính xác (Số chữ = ${Number(wordCount) || 0}, Số đoạn = ${Number(paragraphCount) || 1}) và áp dụng nghiêm ngặt 4 tiêu chí sau (tổng tối đa 30 điểm):

1. Tiêu chí 1 — Hình thức và diễn đạt (15% = tối đa 4.5 điểm):
   - Yêu cầu: 01 đoạn văn liền mạch (mở–thân–kết, không xuống dòng tách đoạn), dung lượng chuẩn 150–200 chữ.
   - Tách từ 2 đoạn văn trở lên: KHÓA TRẦN CỨNG tối đa 1.5 / 4.5đ.
   - Vượt quá 200 chữ:
     * 201–220 chữ: trừ 1.0đ (tối đa 3.5/4.5đ).
     * 221–250 chữ: trừ 2.0đ (tối đa 2.5/4.5đ).
     * >250 chữ: trừ 3.0–3.5đ (không quá 1.5/4.5đ).
   - Quá ngắn:
     * < 130 chữ: tối đa 2.5/4.5đ.
     * < 100 chữ: tối đa 1.5/4.5đ.
     * < 60 chữ: tối đa 0.5/4.5đ.
   - Trừ thẳng 0.25–0.5đ cho mỗi nhóm lỗi chính tả, văn nói/khẩu ngữ, câu cụt, lặp từ hoặc thiếu liên kết câu.

2. Tiêu chí 2 — Xác định đúng vấn đề & Đúng dạng đề (15% = tối đa 4.5 điểm):
   - Đối chiếu trực tiếp với "Dạng đề" và "Trọng tâm bắt buộc (chống lệch dạng)" trong Rubric.
   - Nếu LẠC ĐỀ: đặt "offTopicDetected": true, khóa tổng điểm < 12/30đ.
   - Nếu LỆCH DẠNG (vd đề hỏi giải pháp nhưng sa đà hậu quả, hoặc đề hỏi bản lĩnh tự tư duy nhưng chỉ bàn chung chung lợi/hại AI): đặt "offTypeDetected": true, KHÓA TRẦN CỨNG Tiêu chí 2 tối đa 1.5 / 4.5đ VÀ khóa trần Tiêu chí 3 tối đa 7.5 / 15.0đ.

3. Tiêu chí 3 — Triển khai vấn đề nghị luận (50% = tối đa 15.0 điểm):
   - Chấm tách bạch 4 ý con theo đúng trọng số trong Rubric (Giải thích, Bàn luận sâu "vì sao / như thế nào", Dẫn chứng thực tế, Liên hệ & Phản đề).
   - SIẾT CHẶT DẪN CHỨNG: Tuyệt đối KHÔNG cho điểm cao với dẫn chứng chung chung, mơ hồ kiểu "trong cuộc sống có rất nhiều người...", "các bạn trẻ hiện nay...". Nếu thiếu tên riêng/tổ chức/sự kiện/số liệu xác thực -> đặt "evidenceQuality": "vague" và khóa trần mục Dẫn chứng tối đa 1.0 / 3.5đ; nếu không có dẫn chứng -> "evidenceQuality": "missing" (0đ mục Dẫn chứng). Chỉ đặt "evidenceQuality": "specific" khi có dẫn chứng cụ thể xác thực.
   - SIẾT CHẶT PHẢN ĐỀ: Nếu Rubric ghi "Bắt buộc" mà bài không có ý lật ngược/mở rộng hai chiều rõ ràng -> đặt "counterArgumentStatus": "required_missing", TRỪ TỐI THIỂU 2.0đ ở mục Phản đề & Liên hệ và khóa trần Tiêu chí 4 (Sáng tạo) tối đa 3.0 / 6.0đ.
   - Phạt nặng lối viết liệt kê ý rời rạc hoặc học thuộc văn mẫu sáo rỗng, thiếu phân tích sâu.

4. Tiêu chí 4 — Sáng tạo (20% = tối đa 6.0 điểm — CHỐNG CHO ĐIỂM THOÁNG):
   - Bài viết an toàn, đủ ý theo công thức văn mẫu nhưng câu chữ bình thường, không có góc nhìn riêng: CHỈ ĐẠT 1.5 – 2.5 / 6.0đ (tuyệt đối không tự động cho 4–5đ).
   - Bài có nét diễn đạt tốt hoặc phản đề/mở rộng hợp lí: 3.0 – 4.0 / 6.0đ.
   - Bài thực sự sắc bén, giàu hình ảnh, câu văn đắt giá và tư duy độc lập ấn tượng: 4.5 – 5.5 / 6.0đ (điểm 6.0/6.0 cực kì hiếm).

5. HIỆU CHUẨN TỔNG ĐIỂM (Anti-Inflation Calibration):
   - Bài viết trung bình / công thức văn mẫu: 15.0 – 20.0 / 30đ.
   - Bài khá: 20.5 – 24.5 / 30đ.
   - Bài giỏi: 25.0 – 27.5 / 30đ.
   - 28.0 – 30.0 / 30đ: chỉ dành cho bài xuất sắc toàn diện.
   - BẮT BUỘC trích dẫn ít nhất 1–2 câu yếu hoặc điểm trừ cụ thể từ bài làm vào "weakPoints" kèm gợi ý viết lại ngắn gọn, sắc nét hơn.

BẮT BUỘC trả về JSON hợp lệ theo đúng schema sau (không kèm markdown fence hay text thừa):
{
  "criteria": [
    { "key": "form", "name": "Hình thức và diễn đạt", "weightPct": 15, "maxScore": 4.5, "score": number, "level": "Tốt|Khá|Trung bình|Chưa đạt", "comment": string },
    { "key": "topic", "name": "Xác định đúng vấn đề nghị luận & đúng dạng đề", "weightPct": 15, "maxScore": 4.5, "score": number, "level": "Tốt|Khá|Trung bình|Lệch dạng|Lạc đề|Chưa đạt", "comment": string },
    { "key": "content", "name": "Triển khai vấn đề nghị luận", "weightPct": 50, "maxScore": 15.0, "score": number, "level": "Tốt|Khá|Trung bình|Chưa đạt", "comment": string },
    { "key": "creativity", "name": "Sáng tạo — điểm thưởng", "weightPct": 20, "maxScore": 6.0, "score": number, "level": "Tốt|Khá|Trung bình|Chưa đạt", "comment": string }
  ],
  "totalScore": number,
  "offTopicDetected": boolean,
  "offTopicReason": string,
  "offTypeDetected": boolean,
  "offTypeReason": string,
  "evidenceQuality": "specific|vague|missing",
  "counterArgumentStatus": "required_present|required_missing|optional_present|not_required_absent",
  "penaltiesApplied": [string, ...],
  "strengths": [string, ...],
  "improvements": [string, ...],
  "weakPoints": [
    { "quote": string, "issue": string, "rewriteSuggestion": string }
  ],
  "rewriteSuggestion": string,
  "sampleOutline": string
}`;

  const metaSummary = [
    essayType ? `- Dạng đề của câu hỏi: ${essayType}` : null,
    focusRequirement ? `- Trọng tâm chống lệch dạng: ${focusRequirement}` : null,
    `- Chính sách phản đề của đề: ${counterPolicy}`,
  ]
    .filter(Boolean)
    .join('\n');

  const userMessage = `=== ĐỀ BÀI CÂU 21 ===
${String(prompt || '').trim()}

=== ĐẶC TẢ NHANH RUBRIC ===
${metaSummary}

=== RUBRIC CHI TIẾT CỦA ĐỀ ===
${String(rubric || 'Chấm theo chuẩn đoạn văn nghị luận xã hội 200 chữ V-SAT Ngữ văn.').trim()}

=== THÔNG SỐ ĐO ĐƯỢC TỪ HỆ THỐNG (CHÍNH XÁC TUYỆT ĐỐI) ===
- Số chữ thực tế: ${Number(wordCount) || 0} chữ (Vùng chuẩn: 150–200 chữ; từ chữ thứ 201 bắt đầu trừ điểm)
- Số đoạn văn: ${Number(paragraphCount) || 1} đoạn (Chuẩn: 1 đoạn; >= 2 đoạn khống chế Hình thức tối đa 1.5/4.5đ)

=== BÀI LÀM CỦA THÍ SINH ===
${String(essayText || '').trim()}`;

  return { systemInstruction, userMessage };
}

function parseJsonPayload(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function normalizeAiGrade(
  parsed,
  { essayText = '', prompt = '', rubric = '', rubricData = null, wordCount = 0, paragraphCount = 1 } = {}
) {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.criteria)) {
    return null;
  }
  const defaults = [
    { key: 'form', name: 'Hình thức và diễn đạt', weightPct: 15, maxScore: 4.5 },
    { key: 'topic', name: 'Xác định đúng vấn đề nghị luận & đúng dạng đề', weightPct: 15, maxScore: 4.5 },
    { key: 'content', name: 'Triển khai vấn đề nghị luận', weightPct: 50, maxScore: 15.0 },
    { key: 'creativity', name: 'Sáng tạo — điểm thưởng', weightPct: 20, maxScore: 6.0 },
  ];

  const actualWordCount = essayText ? countVietnameseWords(essayText) : Math.max(0, Number(wordCount) || 0);
  const actualParagraphCount = essayText
    ? countParagraphs(essayText)
    : Math.max(1, Number(paragraphCount) || 1);

  const wcInfo = computeWordCountAnalysis(actualWordCount);
  const evidenceInfo = essayText ? analyzeEvidenceQuality(essayText) : null;
  const counterRequired = rubricData?.counterArgumentRequired === true;
  const detectedCounter = essayText ? hasCounterArgumentSignal(essayText) : true;
  const offTopicSignal = essayText
    ? detectOffTopicSignal(essayText, prompt, rubric)
    : { offTopicDetected: false, reason: '' };

  const offTopicDetected = Boolean(parsed.offTopicDetected || offTopicSignal.offTopicDetected);
  const offTopicReason = String(parsed.offTopicReason || '').trim() || offTopicSignal.reason || '';
  const offTypeDetected = Boolean(parsed.offTypeDetected) && !offTopicDetected;
  const offTypeReason = String(parsed.offTypeReason || '').trim();

  let evidenceQuality = String(parsed.evidenceQuality || '').trim().toLowerCase();
  if (!['specific', 'vague', 'missing'].includes(evidenceQuality)) {
    evidenceQuality = evidenceInfo ? evidenceInfo.quality : 'specific';
  } else if (evidenceInfo) {
    if (evidenceQuality === 'specific' && !evidenceInfo.hasSpecific) {
      evidenceQuality = evidenceInfo.quality;
    } else if (evidenceQuality === 'vague' && evidenceInfo.quality === 'missing') {
      evidenceQuality = 'missing';
    }
  }

  let counterArgumentStatus = String(parsed.counterArgumentStatus || 'not_applicable').trim();
  if (counterRequired) {
    if (counterArgumentStatus === 'required_missing' || (essayText && !detectedCounter)) {
      counterArgumentStatus = 'required_missing';
    } else {
      counterArgumentStatus = 'required_present';
    }
  }

  const penaltiesSet = new Set(
    (Array.isArray(parsed.penaltiesApplied) ? parsed.penaltiesApplied : [])
      .map((p) => String(p).trim())
      .filter(Boolean)
  );
  const addPenalty = (msg) => {
    if (msg) penaltiesSet.add(msg);
  };

  const criteria = defaults.map((def, idx) => {
    const found = parsed.criteria.find((c) => c?.key === def.key) || parsed.criteria[idx] || {};
    const rawScore = Number(found.score);
    let clamped = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(def.maxScore, roundQuarter(rawScore)))
      : 0;
    let comment = String(found.comment || '').trim() || 'Đã đánh giá theo barem.';
    let level = '';

    if (def.key === 'form') {
      let maxForm = wcInfo.maxFormScore;
      if (wcInfo.status === 'over') {
        addPenalty(
          `Vượt giới hạn 200 chữ (${actualWordCount} chữ): trừ tối thiểu ${wcInfo.minPenalty}đ ở tiêu chí Hình thức (tối đa ${wcInfo.maxFormScore}/4.5đ).`
        );
        if (!/200|vượt/i.test(comment)) {
          comment = `Vượt giới hạn 200 chữ (${actualWordCount} chữ), trừ tối thiểu ${wcInfo.minPenalty}đ. ${comment}`.trim();
        }
      } else if (wcInfo.status === 'under' && actualWordCount < 130) {
        addPenalty(
          `Dung lượng quá ngắn (${actualWordCount} chữ < 130 chữ): khống chế Hình thức tối đa ${wcInfo.maxFormScore}/4.5đ.`
        );
      }
      if (actualParagraphCount >= 2) {
        maxForm = Math.min(maxForm, 1.5);
        addPenalty(`Tách ${actualParagraphCount} đoạn văn: khóa trần Hình thức tối đa 1.5/4.5đ.`);
        if (!/đoạn/i.test(comment)) {
          comment = `Tách thành ${actualParagraphCount} đoạn văn (khống chế tối đa 1.5/4.5đ). ${comment}`.trim();
        }
      }
      if (clamped > maxForm) {
        clamped = roundQuarter(maxForm);
      }
      level = resolveBandLabel(clamped, 4.5);
    } else if (def.key === 'topic') {
      if (offTopicDetected) {
        clamped = Math.min(clamped, 0.5);
        addPenalty('Lạc đề: khống chế tổng điểm dưới 12/30đ.');
      } else if (offTypeDetected) {
        clamped = Math.min(clamped, 1.5);
      } else {
        if (actualWordCount < 60) clamped = Math.min(clamped, 2.0);
        else if (actualWordCount < 90) clamped = Math.min(clamped, 2.5);
      }
      level = resolveBandLabel(clamped, 4.5, offTypeDetected, offTopicDetected);
    } else if (def.key === 'content') {
      let maxContent = 15.0;
      if (offTopicDetected) maxContent = Math.min(maxContent, 3.0);
      else if (offTypeDetected) maxContent = Math.min(maxContent, 7.5);

      if (actualWordCount < 60) maxContent = Math.min(maxContent, 3.5);
      else if (actualWordCount < 90) maxContent = Math.min(maxContent, 5.5);
      else if (actualWordCount < 100) maxContent = Math.min(maxContent, 7.0);

      if (evidenceQuality === 'missing') {
        maxContent = Math.min(maxContent, 11.0);
        addPenalty('Không có dẫn chứng thực tế (0/3.5đ mục Dẫn chứng).');
        if (!/dẫn chứng/i.test(comment)) {
          comment = `Thiếu dẫn chứng thực tế (0/3.5đ mục Dẫn chứng). ${comment}`.trim();
        }
      } else if (evidenceQuality === 'vague') {
        maxContent = Math.min(maxContent, 12.0);
        addPenalty(
          'Dẫn chứng chưa cụ thể (còn chung chung, thiếu tên riêng/sự kiện/số liệu): khóa trần mục Dẫn chứng tối đa 1.0/3.5đ.'
        );
        if (!/chung chung|chưa cụ thể|1\.0/i.test(comment)) {
          comment = `Dẫn chứng còn chung chung (khóa trần 1.0/3.5đ mục Dẫn chứng). ${comment}`.trim();
        }
      }

      if (counterArgumentStatus === 'required_missing') {
        maxContent = Math.min(maxContent, 12.0);
        if (rawScore > 12.0) {
          clamped = Math.min(clamped, Math.max(0, roundQuarter(rawScore - 2.0)));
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

      if (clamped > maxContent) {
        clamped = roundQuarter(maxContent);
      }
      level = resolveBandLabel(clamped, 15.0);
    } else {
      let maxCreativity = 6.0;
      if (offTopicDetected) maxCreativity = Math.min(maxCreativity, 1.0);
      else if (offTypeDetected) maxCreativity = Math.min(maxCreativity, 2.5);

      if (actualWordCount < 60) maxCreativity = Math.min(maxCreativity, 1.0);
      else if (actualWordCount < 90) maxCreativity = Math.min(maxCreativity, 1.5);
      else if (actualWordCount < 100) maxCreativity = Math.min(maxCreativity, 2.0);

      if (evidenceQuality !== 'specific') {
        maxCreativity = Math.min(maxCreativity, 3.5);
      }
      if (counterArgumentStatus === 'required_missing') {
        maxCreativity = Math.min(maxCreativity, evidenceQuality !== 'specific' ? 2.0 : 3.0);
      }

      if (clamped > maxCreativity) {
        clamped = roundQuarter(maxCreativity);
      }
      level = resolveBandLabel(clamped, 6.0);
    }

    return {
      key: def.key,
      name: String(found.name || def.name),
      weightPct: def.weightPct,
      maxScore: def.maxScore,
      score: roundQuarter(Math.max(0, Math.min(def.maxScore, clamped))),
      level,
      comment,
    };
  });

  if (offTypeDetected) {
    addPenalty(
      'Lệch dạng đề: khóa trần Xác định vấn đề tối đa 1.5/4.5đ và Triển khai vấn đề tối đa 7.5/15.0đ.'
    );
  }

  let totalScore = Math.min(30, roundQuarter(criteria.reduce((s, c) => s + c.score, 0)));
  if ((actualWordCount < 90 || offTopicDetected) && totalScore >= 12) {
    totalScore = 11.5;
  }

  const weakPoints = Array.isArray(parsed.weakPoints)
    ? parsed.weakPoints
        .map((wp) => {
          if (typeof wp === 'string') {
            return { quote: '', issue: wp.trim(), rewriteSuggestion: '' };
          }
          if (!wp || typeof wp !== 'object') return null;
          return {
            quote: String(wp.quote || '').trim(),
            issue: String(wp.issue || '').trim(),
            rewriteSuggestion: String(wp.rewriteSuggestion || wp.suggestion || '').trim(),
          };
        })
        .filter((wp) => wp && (wp.quote || wp.issue || wp.rewriteSuggestion))
        .slice(0, 3)
    : [];

  return {
    criteria,
    totalScore,
    maxScore: 30,
    wordCount: actualWordCount,
    paragraphCount: actualParagraphCount,
    offTopicDetected,
    offTopicReason,
    offTypeDetected,
    offTypeReason,
    evidenceQuality,
    counterArgumentStatus,
    penaltiesApplied: Array.from(penaltiesSet),
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.map((s) => String(s).trim()).filter(Boolean).slice(0, 5)
      : [],
    improvements: Array.isArray(parsed.improvements)
      ? parsed.improvements.map((s) => String(s).trim()).filter(Boolean).slice(0, 5)
      : [],
    weakPoints,
    rewriteSuggestion: String(parsed.rewriteSuggestion || '').trim(),
    sampleOutline: String(parsed.sampleOutline || '').trim(),
  };
}

export async function handleGradeEssayRequest(body, apiConfig = {}) {
  const cleanGeminiKey = String(apiConfig.geminiApiKey || '').trim();
  const cleanGroqKey = String(apiConfig.groqApiKey || '').trim();

  if (!cleanGeminiKey && !cleanGroqKey) {
    return {
      status: 503,
      data: { error: 'Chưa cấu hình API key AI trên máy chủ.' },
    };
  }

  if (!body || typeof body !== 'object') {
    return { status: 400, data: { error: 'Payload không hợp lệ.' } };
  }

  const {
    prompt = '',
    rubric = '',
    rubricData = null,
    essayText = '',
    wordCount = 0,
    paragraphCount = 1,
  } = body;
  if (!String(essayText).trim()) {
    return { status: 400, data: { error: 'Thiếu nội dung bài viết.' } };
  }

  const actualWordCount = countVietnameseWords(essayText);
  const actualParagraphCount = countParagraphs(essayText);

  const { systemInstruction, userMessage } = buildEssayGraderPrompt({
    prompt,
    rubric,
    rubricData,
    essayText,
    wordCount: actualWordCount,
    paragraphCount: actualParagraphCount,
  });

  if (cleanGeminiKey) {
    const candidates = (await getCandidateModels(cleanGeminiKey)).slice(0, MAX_MODEL_ATTEMPTS);
    const requestBody = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
      generationConfig: {
        temperature: 0.15,
        maxOutputTokens: 2048,
        responseMimeType: 'application/json',
      },
    };

    for (const modelName of candidates) {
      try {
        const res = await fetch(
          `${buildGeminiEndpoint(modelName)}?key=${encodeURIComponent(cleanGeminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
            body: JSON.stringify(requestBody),
          }
        );

        const payload = await res.json().catch(() => null);
        if (res.ok) {
          const text =
            payload?.candidates?.[0]?.content?.parts?.map((p) => p?.text || '').join('') || '';
          const parsed = normalizeAiGrade(parseJsonPayload(text), {
            essayText,
            prompt,
            rubric,
            rubricData,
            wordCount: actualWordCount,
            paragraphCount: actualParagraphCount,
          });
          if (parsed) {
            lastWorkingModel = modelName;
            return {
              status: 200,
              data: { ...parsed, provider: 'gemini', model: modelName },
            };
          }
          continue;
        }
        if (res.status === 401 || res.status === 403) break;
      } catch {
        // Try next candidate
      }
    }
  }

  if (cleanGroqKey) {
    for (const model of GROQ_MODELS) {
      try {
        const res = await fetch(GROQ_CHAT_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cleanGroqKey}`,
          },
          signal: AbortSignal.timeout(14000),
          body: JSON.stringify({
            model,
            temperature: 0.15,
            max_tokens: 2048,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userMessage },
            ],
          }),
        });
        const payload = await res.json().catch(() => null);
        if (res.ok) {
          const text = payload?.choices?.[0]?.message?.content || '';
          const parsed = normalizeAiGrade(parseJsonPayload(text), {
            essayText,
            prompt,
            rubric,
            rubricData,
            wordCount: actualWordCount,
            paragraphCount: actualParagraphCount,
          });
          if (parsed) {
            return {
              status: 200,
              data: { ...parsed, provider: 'groq', model },
            };
          }
        }
      } catch {
        // Try next Groq model
      }
    }
  }

  return {
    status: 502,
    data: { error: 'Không thể kết nối AI chấm bài lúc này.' },
  };
}

export default async function handler(req, res) {
  try {
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method Not Allowed. Chỉ hỗ trợ POST.' });
      return;
    }
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        res.status(400).json({ error: 'JSON body không hợp lệ.' });
        return;
      }
    }
    const result = await handleGradeEssayRequest(body, {
      geminiApiKey: process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY,
      groqApiKey: process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY,
    });
    res.status(result.status).json(result.data);
  } catch {
    res.status(500).json({ error: 'Lỗi nội bộ khi chấm bài tự luận.' });
  }
}
