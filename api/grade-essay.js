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

function computeOverLengthMinPenalty(wordCount) {
  const count = Number(wordCount) || 0;
  if (count <= 200) return 0;
  if (count > 250) return 2.5;
  if (count >= 221) return 1.5;
  return 0.5;
}

function resolveBandLabel(score, maxScore, offType = false) {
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
      ? 'Bắt buộc (phải có cả phản đề và liên hệ bản thân)'
      : rubricData?.counterArgumentRequired === false
        ? 'Không bắt buộc (KHÔNG trừ điểm nếu bài viết không có phản đề; chỉ cần liên hệ thiết thực)'
        : rubricData?.counterArgumentPolicy || 'Theo Rubric của đề';

  const systemInstruction = `Bạn là giám khảo chấm thi môn Ngữ văn kỳ thi V-SAT (Đánh giá đầu vào đại học trên máy tính).
Hãy chấm bài viết đoạn văn Nghị luận xã hội (Câu 21, thang điểm tối đa 30 điểm) một cách công tâm, chính xác theo đúng Rubric riêng của đề và 4 tiêu chí bắt buộc sau:

1. Tiêu chí 1 — Hình thức và diễn đạt (15% = tối đa 4.5 điểm):
   - Yêu cầu bắt buộc: Đảm bảo cấu trúc 01 đoạn văn hoàn chỉnh (mở–thân–kết liền mạch, không tách xuống dòng thành nhiều đoạn).
   - Dung lượng tối đa 200 chữ (vùng tối ưu 150–200 chữ). Từ chữ thứ 201 trở lên BẮT BUỘC trừ điểm ở tiêu chí Hình thức:
     * 201–220 chữ: trừ 0.5–1.0đ
     * 221–250 chữ: trừ 1.5–2.0đ
     * >250 chữ: trừ 2.5–3.5đ
     * Nếu <140 chữ: trừ điểm theo mức độ thiếu hụt (Khá 2.0–3.0đ nếu hơi ngắn; Chưa đạt 0–1.5đ nếu <100 chữ).
   - Nếu tách từ 2 đoạn văn trở lên: KHỐNG CHẾ điểm Hình thức tối đa 1.5/4.5đ.
   - Sai chính tả, lỗi dùng từ, câu thiếu liên kết: trừ 0.25–0.5đ theo mức độ vào tiêu chí Hình thức.

2. Tiêu chí 2 — Xác định đúng vấn đề nghị luận & đúng dạng đề (15% = tối đa 4.5 điểm):
   - Đối chiếu chặt chẽ với "Dạng đề" và "Trọng tâm bắt buộc (chống lệch dạng)" trong Rubric của đề.
   - Nêu trúng trọng tâm yêu cầu của đề ngay từ câu mở đoạn; xác định đúng dạng đề, tuyệt đối không lệch dạng.
   - Nếu mắc lỗi lệch dạng (ví dụ đề hỏi giải pháp/hậu quả nhưng bài viết lại thiên về giải thích chung chung/ý nghĩa hoặc kể chuyện lan man): đặt "offTypeDetected": true, ghi rõ lý do vào "offTypeReason", và KHỐNG CHẾ điểm tiêu chí này tối đa 1.5/4.5đ.

3. Tiêu chí 3 — Triển khai vấn đề nghị luận (50% = tối đa 15.0 điểm):
   - Bám sát các ý bắt buộc của riêng đề này (Giải thích, Bàn luận & phân tích sâu đúng dạng đề, Dẫn chứng thực tế xác thực gắn trực tiếp luận điểm, Liên hệ bản thân & Phản đề).
   - QUY ĐỊNH PHẢN ĐỀ:
     * Nếu Rubric ghi "Phản đề: Bắt buộc": phải có cả phản đề + liên hệ mới cho trọn điểm phần Liên hệ & Phản đề.
     * Nếu Rubric ghi "Phản đề: Không bắt buộc": TUYỆT ĐỐI KHÔNG trừ điểm khi thí sinh không viết phản đề; chỉ cần liên hệ bản thân thiết thực.
   - Nếu mắc lỗi lệch dạng ("offTypeDetected": true): KHỐNG CHẾ điểm tiêu chí này tối đa 7.5/15.0đ.

4. Tiêu chí 4 — Sáng tạo — điểm thưởng (20% = tối đa 6.0 điểm):
   - Chấm theo cơ chế LINH HOẠT (đạt 1 hoặc kết hợp các biểu hiện sau vẫn được cộng điểm tương xứng, KHÔNG bắt buộc gộp tất cả):
     * Diễn đạt giàu hình ảnh, có câu văn đắt giá, tư duy sắc sảo.
     * Có phản đề hoặc mở rộng vấn đề sâu sắc (chỉ cần 1 trong 2, không nhất thiết phải có cả hai).
     * Nêu được tác dụng, giải pháp hoặc hậu quả thiết thực dài từ 2–3 câu trở lên, gắn chặt với vấn đề nghị luận.
   - Tốt (4.5–6.0đ): Có ít nhất 2 yếu tố nổi bật hoặc 1 yếu tố thật sự ấn tượng, tự nhiên.
   - Khá (2.5–4.0đ): Có nét diễn đạt sáng hoặc nêu được 2–3 câu giải pháp/tác dụng/hậu quả rõ ràng, hoặc có ý mở rộng/phản đề hợp lý.
   - Chưa đạt (0–2.0đ): Văn viết công thức, rập khuôn, không có điểm nhấn sáng tạo.

BẮT BUỘC trả về JSON hợp lệ theo đúng schema sau (không kèm markdown fence hay text thừa):
{
  "criteria": [
    { "key": "form", "name": "Hình thức và diễn đạt", "weightPct": 15, "maxScore": 4.5, "score": number, "level": "Tốt|Khá|Chưa đạt", "comment": string },
    { "key": "topic", "name": "Xác định đúng vấn đề nghị luận & đúng dạng đề", "weightPct": 15, "maxScore": 4.5, "score": number, "level": "Tốt|Khá|Lệch dạng / Chưa đạt", "comment": string },
    { "key": "content", "name": "Triển khai vấn đề nghị luận", "weightPct": 50, "maxScore": 15.0, "score": number, "level": "Tốt|Khá|Trung bình|Chưa đạt", "comment": string },
    { "key": "creativity", "name": "Sáng tạo — điểm thưởng", "weightPct": 20, "maxScore": 6.0, "score": number, "level": "Tốt|Khá|Chưa đạt", "comment": string }
  ],
  "totalScore": number,
  "offTypeDetected": boolean,
  "offTypeReason": string,
  "counterArgumentStatus": "required_present|required_missing|optional_present|not_required_absent",
  "penaltiesApplied": [string, ...],
  "strengths": [string, ...],
  "improvements": [string, ...],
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

=== THÔNG SỐ ĐO ĐƯỢC TỪ HỆ THỐNG ===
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

export function normalizeAiGrade(parsed, { wordCount = 0, paragraphCount = 1 } = {}) {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.criteria)) {
    return null;
  }
  const defaults = [
    { key: 'form', name: 'Hình thức và diễn đạt', weightPct: 15, maxScore: 4.5 },
    { key: 'topic', name: 'Xác định đúng vấn đề nghị luận & đúng dạng đề', weightPct: 15, maxScore: 4.5 },
    { key: 'content', name: 'Triển khai vấn đề nghị luận', weightPct: 50, maxScore: 15.0 },
    { key: 'creativity', name: 'Sáng tạo — điểm thưởng', weightPct: 20, maxScore: 6.0 },
  ];

  const offTypeDetected = Boolean(parsed.offTypeDetected);
  const offTypeReason = String(parsed.offTypeReason || '').trim();
  const overPenalty = computeOverLengthMinPenalty(wordCount);
  const penaltiesApplied = Array.isArray(parsed.penaltiesApplied)
    ? parsed.penaltiesApplied.map((p) => String(p).trim()).filter(Boolean)
    : [];

  const criteria = defaults.map((def, idx) => {
    const found = parsed.criteria.find((c) => c?.key === def.key) || parsed.criteria[idx] || {};
    const rawScore = Number(found.score);
    let clamped = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(def.maxScore, Math.round(rawScore * 4) / 4))
      : 0;
    let comment = String(found.comment || '').trim() || 'Đã đánh giá theo barem.';
    let level = String(found.level || '').trim();

    if (def.key === 'form') {
      let maxForm = 4.5;
      if (overPenalty > 0) {
        maxForm = Math.min(maxForm, Math.max(0, 4.5 - overPenalty));
        if (!/200|vượt/i.test(comment)) {
          comment = `Vượt giới hạn 200 chữ (${wordCount} chữ), bắt đầu trừ từ ${overPenalty}đ. ${comment}`.trim();
        }
        if (!penaltiesApplied.some((p) => /200|vượt|chữ/i.test(p))) {
          penaltiesApplied.push(`Vượt 200 chữ (${wordCount} chữ): trừ từ ${overPenalty}đ ở tiêu chí Hình thức.`);
        }
      }
      if (Number(paragraphCount) >= 2) {
        maxForm = Math.min(maxForm, 1.5);
        if (!/đoạn/i.test(comment)) {
          comment = `Tách thành ${paragraphCount} đoạn văn (khống chế tối đa 1.5/4.5đ). ${comment}`.trim();
        }
        if (!penaltiesApplied.some((p) => /đoạn/i.test(p))) {
          penaltiesApplied.push(`Tách ${paragraphCount} đoạn văn: khống chế điểm Hình thức tối đa 1.5/4.5đ.`);
        }
      }
      if (clamped > maxForm) {
        clamped = Math.round(maxForm * 4) / 4;
      }
      level = level || resolveBandLabel(clamped, 4.5);
    } else if (def.key === 'topic') {
      if (offTypeDetected && clamped > 1.5) {
        clamped = 1.5;
      }
      level = offTypeDetected ? 'Lệch dạng' : level || resolveBandLabel(clamped, 4.5);
    } else if (def.key === 'content') {
      if (offTypeDetected && clamped > 7.5) {
        clamped = 7.5;
      }
      level = level || resolveBandLabel(clamped, 15.0);
    } else {
      level = level || resolveBandLabel(clamped, 6.0);
    }

    return {
      key: def.key,
      name: String(found.name || def.name),
      weightPct: def.weightPct,
      maxScore: def.maxScore,
      score: clamped,
      level,
      comment,
    };
  });

  if (offTypeDetected && !penaltiesApplied.some((p) => /lệch dạng/i.test(p))) {
    penaltiesApplied.push(
      'Mắc lỗi lệch dạng: khống chế Xác định vấn đề tối đa 1.5/4.5đ và Triển khai vấn đề tối đa 7.5/15đ.'
    );
  }

  const totalScore = Math.round(criteria.reduce((s, c) => s + c.score, 0) * 4) / 4;
  return {
    criteria,
    totalScore,
    maxScore: 30,
    offTypeDetected,
    offTypeReason,
    counterArgumentStatus: String(parsed.counterArgumentStatus || 'not_applicable'),
    penaltiesApplied,
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.map((s) => String(s).trim()).filter(Boolean).slice(0, 5)
      : [],
    improvements: Array.isArray(parsed.improvements)
      ? parsed.improvements.map((s) => String(s).trim()).filter(Boolean).slice(0, 5)
      : [],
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

  const { systemInstruction, userMessage } = buildEssayGraderPrompt({
    prompt,
    rubric,
    rubricData,
    essayText,
    wordCount,
    paragraphCount,
  });

  if (cleanGeminiKey) {
    const candidates = (await getCandidateModels(cleanGeminiKey)).slice(0, MAX_MODEL_ATTEMPTS);
    const requestBody = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
      generationConfig: {
        temperature: 0.25,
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
          const parsed = normalizeAiGrade(parseJsonPayload(text), { wordCount, paragraphCount });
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
            temperature: 0.25,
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
          const parsed = normalizeAiGrade(parseJsonPayload(text), { wordCount, paragraphCount });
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
