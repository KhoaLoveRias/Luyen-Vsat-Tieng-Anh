import dns from 'node:dns';
import {
  buildSystemInstruction,
  callGroqFallback,
  resolveSubjectId,
} from '../src/utils/seonghyeonPrompt.js';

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

function buildGeminiContents(messages, exercise, subjectId = null) {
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
    const isLit = resolveSubjectId(exercise, subjectId) === 'literature';
    contents.push({
      role: 'user',
      parts: [
        {
          text: isLit
            ? `Anh ơi phân tích và giải thật chi tiết bài Ngữ Văn mã ${exercise.code} giúp em với nhé!`
            : `Anh ơi dịch và giải thật chi tiết bài mã ${exercise.code} giúp em với nhé!`,
        },
      ],
    });
  }

  return contents;
}

export async function handleChatRequest(body, apiKeyOrConfig) {
  const isConfigObj =
    apiKeyOrConfig && typeof apiKeyOrConfig === 'object' && !Array.isArray(apiKeyOrConfig);
  const cleanGeminiKey = String(
    isConfigObj ? apiKeyOrConfig.geminiApiKey || '' : apiKeyOrConfig || ''
  ).trim();
  const cleanGroqKey = String(isConfigObj ? apiKeyOrConfig.groqApiKey || '' : '').trim();

  if (!cleanGeminiKey && !cleanGroqKey) {
    return {
      status: 500,
      data: {
        error:
          'Chưa cấu hình GEMINI_API_KEY hoặc VITE_GROQ_API_KEY trên máy chủ. Hãy thêm vào biến môi trường Vercel hoặc file .env khi chạy local.',
      },
    };
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      status: 400,
      data: { error: 'Dữ liệu gửi lên không hợp lệ.' },
    };
  }

  const { messages, exercise = null, mode = 'chat', subjectId = null, displayName = '' } = body;

  if (messages !== undefined && !Array.isArray(messages)) {
    return {
      status: 400,
      data: { error: 'Trường messages phải là một mảng.' },
    };
  }

  const contents = buildGeminiContents(messages, exercise, subjectId);
  if (contents.length === 0) {
    return {
      status: 400,
      data: { error: 'Thiếu nội dung tin nhắn hoặc mã bài cần giải.' },
    };
  }

  let lastStatus = 502;
  let lastErrorMsg = 'Không thể kết nối tới máy chủ Gemini. Bạn kiểm tra lại mạng và thử lại nhé.';

  if (cleanGeminiKey) {
    const systemInstruction = buildSystemInstruction(exercise, mode, {
      compactForGroq: false,
      subjectId,
      displayName,
    });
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

    const candidates = (await getCandidateModels(cleanGeminiKey)).slice(0, MAX_MODEL_ATTEMPTS);

    for (const modelName of candidates) {
      try {
        const response = await callGeminiModel(modelName, cleanGeminiKey, requestBody);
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
                provider: 'gemini',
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
          lastStatus = response.status;
          lastErrorMsg =
            'Không thể xác thực kết nối Gemini. Em kiểm tra lại GEMINI_API_KEY trong môi trường giúp anh nhé.';
          break;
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

        lastStatus = response.status;
        lastErrorMsg =
          upstreamMessage ||
          'Tin nhắn gửi lên chưa hợp lệ rồi. Em thử diễn đạt lại câu hỏi giúp anh nhé.';
        break;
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
  }

  // Automatic fallback to Groq API when Gemini fails, times out, hits 429/503, or is unconfigured
  if (cleanGroqKey) {
    console.debug('[Seonghyeon AI] Gemini unavailable, switching to Groq fallback...', {
      lastStatus,
      lastErrorMsg,
    });

    const groqResult = await callGroqFallback({
      messages,
      exercise,
      mode,
      subjectId,
      displayName,
      apiKey: cleanGroqKey,
    });

    if (groqResult.ok) {
      return {
        status: 200,
        data: {
          reply: groqResult.reply,
          model: groqResult.model,
          provider: 'groq',
        },
      };
    }

    lastStatus = groqResult.status || lastStatus;
    lastErrorMsg = groqResult.error || lastErrorMsg;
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

    const result = await handleChatRequest(body, {
      geminiApiKey: process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY,
      groqApiKey: process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY,
    });
    res.status(result.status).json(result.data);
  } catch {
    res.status(500).json({
      error: 'Có lỗi nội bộ khi xử lý yêu cầu /api/chat. Em thử lại giúp anh nhé.',
    });
  }
}
