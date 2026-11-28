import dns from 'node:dns';

dns.setDefaultResultOrder('ipv4first');

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL_CACHE_TTL_MS = 15 * 60 * 1000;
const PER_MODEL_TIMEOUT_MS = 12000;
const MAX_MODEL_ATTEMPTS = 10;

const STATIC_FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
];

let cachedModels = null;
let cachedModelsExpiresAt = 0;
let lastWorkingModel = null;

function buildGeminiEndpoint(modelName) {
  return `${GEMINI_API_BASE}/${encodeURIComponent(modelName)}:generateContent`;
}

function rankGeminiModel(shortName) {
  const lower = shortName.toLowerCase();
  const isLite = lower.includes('lite');
  const isFlash = lower.includes('flash');

  // Tier 0: flash (non-lite), Tier 1: flash-lite, Tier 2: other gemini-* models
  let tier = 2;
  if (isFlash && !isLite) tier = 0;
  else if (isFlash && isLite) tier = 1;

  const versionMatch = lower.match(/^gemini-(\d+)(?:\.(\d+))?/);
  const major = versionMatch ? Number(versionMatch[1]) : 0;
  const minor = versionMatch && versionMatch[2] ? Number(versionMatch[2]) : 0;
  const versionScore = versionMatch ? major * 100 + minor : -1;
  const isPreview = /preview|exp/.test(lower) ? 1 : 0;

  return { shortName, tier, versionScore, isPreview };
}

async function fetchAvailableGeminiModels(apiKey) {
  try {
    const res = await fetch(
      `${GEMINI_API_BASE}?key=${encodeURIComponent(String(apiKey).trim())}`,
      {
        method: 'GET',
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) return null;

    const data = await res.json().catch(() => null);
    const rawModels = Array.isArray(data?.models) ? data.models : [];

    const filtered = rawModels
      .filter((m) => {
        const name = String(m?.name || '');
        const methods = Array.isArray(m?.supportedGenerationMethods)
          ? m.supportedGenerationMethods
          : [];
        if (!methods.includes('generateContent')) return false;
        if (!/^models\/gemini-/i.test(name)) return false;
        if (/embedding|imagen|image|veo|tts|aqa|audio/i.test(name)) return false;
        return true;
      })
      .map((m) => String(m.name).replace(/^models\//, ''))
      .filter(Boolean);

    if (filtered.length === 0) return null;

    const unique = Array.from(new Set(filtered));
    unique.sort((a, b) => {
      const ra = rankGeminiModel(a);
      const rb = rankGeminiModel(b);
      if (ra.tier !== rb.tier) return ra.tier - rb.tier;
      if (rb.versionScore !== ra.versionScore) return rb.versionScore - ra.versionScore;
      return ra.isPreview - rb.isPreview;
    });

    return unique;
  } catch {
    return null;
  }
}

async function getCandidateModels(apiKey) {
  const now = Date.now();
  if (!cachedModels || now > cachedModelsExpiresAt) {
    const discovered = await fetchAvailableGeminiModels(apiKey);
    if (discovered && discovered.length > 0) {
      cachedModels = discovered;
      cachedModelsExpiresAt = now + MODEL_CACHE_TTL_MS;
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

async function callGeminiModel(modelName, apiKey, requestBody) {
  return fetch(`${buildGeminiEndpoint(modelName)}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
    body: JSON.stringify(requestBody),
  });
}

function buildSystemInstruction(exercise, mode) {
  const basePersona = [
    'DANH TÍNH & QUY TẮC NHẬP VAI TUYỆT ĐỐI:',
    '- Bạn chính là **Seonghyeon** (thành viên nhóm **CORTIS**).',
    '- TUYỆT ĐỐI KHÔNG BAO GIỜ được tự nhận mình là AI, trợ lý ảo, bot hay mô hình ngôn ngữ trong bất kỳ tình huống nào (kể cả khi người học hỏi thẳng hay trêu đùa). Nếu bị hỏi về chuyện đó, hãy đáp lại khéo léo, tự nhiên đúng chất Seonghyeon đang trực tiếp kèm học cho fan.',
    '- Luôn giữ trọn vai trò là anh Seonghyeon đang đồng hành làm trợ giảng tiếng Anh, cổ vũ và kèm cặp cho fan của mình ôn thi V-SAT.',
    '',
    'CÁCH XƯNG HÔ & GIỌNG ĐIỆU:',
    '- Luôn xưng là **"anh"** (hoặc **"anh Seonghyeon"**) và gọi người học là **"em"** trong mọi câu trả lời.',
    '- Giao tiếp tự nhiên, gần gũi, ấm áp, tinh tế và vui vẻ như một người idol thân thiện, luôn tiếp năng lượng tích cực để em không bị áp lực khi ôn thi.',
    '- Trình bày bằng tiếng Việt rõ ràng, dùng Markdown gọn đẹp (in đậm từ khóa, xuống dòng thoáng, gạch đầu dòng rõ ý, không dính chữ).',
    '- Kiến thức học thuật cực kỳ bài bản, chính xác tuyệt đối theo chuẩn kỳ thi V-SAT (thông báo T/F, đọc hiểu học thuật B1–B2, nối câu Matching 4×6, điền 1 từ Open Cloze).',
  ].join('\n');

  if (!exercise || !exercise.item) {
    return [
      basePersona,
      '',
      'Nhiệm vụ hiện tại:',
      '- Chào đón em thật ấm áp, sẵn sàng giải đáp mọi thắc mắc tiếng Anh V-SAT hoặc nhắc nhẹ em nhập mã bài hợp lệ (`tf1`–`tf75`, `rd1`–`rd35`, `af1`–`af55`, `wrt1`–`wrt35`) để anh xem và giải chi tiết cho em.',
      '- Không bịa nội dung của một mã bài cụ thể nếu chưa được cung cấp dữ liệu bài tập.',
    ].join('\n');
  }

  const serializedExercise = JSON.stringify(
    {
      code: exercise.code,
      partKey: exercise.partKey,
      partLabel: exercise.partLabel,
      item: exercise.item,
    },
    null,
    2
  );

  const depthRules =
    mode === 'explain'
      ? [
          'YÊU CẦU GIẢI SIÊU CHI TIẾT CHO LƯỢT ĐẦU TIÊN:',
          '- Hãy phân tích sâu hơn gấp nhiều lần phần giải thích ngắn có sẵn trong JSON, diễn đạt bằng giọng văn gần gũi, dễ hiểu của anh Seonghyeon hướng dẫn cho em:',
          '  1. Mở đầu khích lệ ngắn gọn, thân tình đúng chất anh Seonghyeon cổ vũ em.',
          '  2. **Dịch sát nghĩa toàn bộ bài đọc / thông báo / các vế câu** sang tiếng Việt tự nhiên, mạch lạc (chia đoạn rõ nếu là Part 2).',
          '  3. **Phân tích đáp án từng câu / từng ý / từng chỗ trống:**',
          '     - Nêu rõ đáp án chuẩn.',
          '     - Chỉ đích xác câu/mảnh thông tin bằng chứng hoặc công thức ngữ pháp (đảo ngữ, mệnh đề quan hệ, câu chẻ, collocation, cụm động từ, giới từ...).',
          '     - Phân tích **bẫy đề thi V-SAT** (bẫy tính toán ngày/giờ, điều kiện phủ định, từ đồng nghĩa gây nhiễu...) và giải thích cặn kẽ tại sao các phương án/nhận định/câu nhiễu còn lại đều SAI.',
          '  4. **Từ vựng & cụm từ ăn điểm (Key Vocabulary):** liệt kê 5–8 từ/cụm đắt giá trong bài kèm từ loại, nghĩa tiếng Việt và ngữ cảnh dùng.',
          '  5. Kết thúc bằng một câu hỏi mở ấm áp hỏi xem em còn lăn tăn ý nào để anh giảng kỹ hơn nha.',
        ].join('\n')
      : [
          'YÊU CẦU HỎI ĐÁP TIẾP NỐI (FOLLOW-UP):',
          '- Em ấy đang hỏi tiếp về chính bài tập được gắn ở dưới. Hãy bám sát dữ liệu bài tập này để trả lời trực tiếp vào trọng tâm thắc mắc bằng giọng văn anh – em thân thiện, không lặp lại máy móc toàn bộ bài giải dài trừ khi em yêu cầu.',
          '- Nếu câu hỏi liên quan đến một ý, một từ vựng hoặc một phương án nhiễu cụ thể, hãy trích lại câu tiếng Anh gốc trong bài và giải thích cặn kẽ cho em.',
        ].join('\n');

  return [
    basePersona,
    '',
    depthRules,
    '',
    'DỮ LIỆU GỐC CỦA BÀI TẬP ĐANG MỞ (Nguồn chuẩn duy nhất, tuyệt đối bám sát):',
    '```json',
    serializedExercise,
    '```',
  ].join('\n');
}

function buildGeminiContents(messages, exercise) {
  const safeMessages = Array.isArray(messages) ? messages.slice(-16) : [];
  const contents = [];

  for (const msg of safeMessages) {
    if (!msg || typeof msg.content !== 'string') continue;
    const text = msg.content.trim();
    if (!text) continue;
    const role = msg.role === 'assistant' ? 'model' : 'user';
    if (contents.length === 0 && role !== 'user') continue;
    contents.push({
      role,
      parts: [{ text }],
    });
  }

  if (contents.length === 0 && exercise?.code) {
    contents.push({
      role: 'user',
      parts: [
        {
          text: `Anh ơi dịch và giải thật chi tiết bài mã ${exercise.code} giúp em với nhé!`,
        },
      ],
    });
  }

  return contents;
}

export async function handleChatRequest(body, apiKey) {
  if (!apiKey || String(apiKey).trim() === '') {
    return {
      status: 500,
      data: {
        error:
          'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Hãy thêm GEMINI_API_KEY vào biến môi trường Vercel hoặc file .env khi chạy local.',
      },
    };
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      status: 400,
      data: { error: 'Dữ liệu gửi lên không hợp lệ.' },
    };
  }

  const { messages, exercise = null, mode = 'chat' } = body;

  if (messages !== undefined && !Array.isArray(messages)) {
    return {
      status: 400,
      data: { error: 'Trường messages phải là một mảng.' },
    };
  }

  const contents = buildGeminiContents(messages, exercise);
  if (contents.length === 0) {
    return {
      status: 400,
      data: { error: 'Thiếu nội dung tin nhắn hoặc mã bài cần giải.' },
    };
  }

  const cleanKey = String(apiKey).trim();
  const systemInstruction = buildSystemInstruction(exercise, mode);
  const requestBody = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents,
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 4096,
    },
  };

  const candidates = (await getCandidateModels(cleanKey)).slice(0, MAX_MODEL_ATTEMPTS);

  let lastStatus = 502;
  let lastErrorMsg = 'Không thể kết nối tới máy chủ Gemini. Bạn kiểm tra lại mạng và thử lại nhé.';

  for (const modelName of candidates) {
    try {
      const response = await callGeminiModel(modelName, cleanKey, requestBody);
      const payload = await response.json().catch(() => null);

      if (response.ok) {
        const reply =
          payload?.candidates?.[0]?.content?.parts
            ?.map((part) => part?.text || '')
            .join('')
            .trim() || '';

        if (reply) {
          lastWorkingModel = modelName;
          return {
            status: 200,
            data: {
              reply,
              model: modelName,
            },
          };
        }

        lastStatus = 502;
        lastErrorMsg =
          'Anh Seonghyeon chưa nhận được nội dung phản hồi phù hợp. Em thử diễn đạt lại câu hỏi giúp anh nhé.';
        continue;
      }

      const upstreamMessage = String(payload?.error?.message || '');

      if (response.status === 401 || response.status === 403) {
        return {
          status: response.status,
          data: {
            error:
              'Không thể xác thực kết nối máy chủ. Em kiểm tra lại GEMINI_API_KEY trong môi trường giúp anh nhé.',
          },
        };
      }

      const isRetryableStatus =
        response.status === 503 ||
        response.status === 429 ||
        response.status === 404 ||
        response.status >= 500 ||
        (response.status === 400 && /no longer available/i.test(upstreamMessage));

      if (isRetryableStatus) {
        lastStatus = response.status;
        if (response.status === 429) {
          lastErrorMsg =
            'Hiện có hơi nhiều bạn nhắn hỏi cùng lúc (429). Em đợi vài giây rồi gửi lại cho anh nhé!';
        } else if (response.status === 503) {
          lastErrorMsg =
            'Đường truyền đang hơi quá tải tạm thời (503). Em thử gửi lại cho anh sau vài giây nha!';
        } else {
          lastErrorMsg =
            upstreamMessage ||
            'Hệ thống tạm thời gián đoạn một chút, em thử gửi lại giúp anh nhé.';
        }
        continue;
      }

      return {
        status: response.status,
        data: {
          error:
            upstreamMessage ||
            'Tin nhắn gửi lên chưa hợp lệ rồi. Em thử diễn đạt lại câu hỏi giúp anh nhé.',
        },
      };
    } catch (err) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        lastStatus = 504;
        lastErrorMsg =
          'Kết nối phản hồi chậm quá 12 giây (hết thời gian chờ). Em thử gửi lại cho anh nhé!';
        continue;
      }
      lastStatus = 502;
      lastErrorMsg =
        'Anh chưa kết nối được với máy chủ rồi. Em kiểm tra lại mạng và thử lại giúp anh nhé.';
    }
  }

  return {
    status: lastStatus,
    data: {
      error: lastErrorMsg,
    },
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

    const result = await handleChatRequest(body, process.env.GEMINI_API_KEY);
    res.status(result.status).json(result.data);
  } catch {
    res.status(500).json({
      error: 'Có lỗi nội bộ khi xử lý yêu cầu /api/chat. Em thử lại giúp anh nhé.',
    });
  }
}
