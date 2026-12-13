import dns from 'node:dns';
import {
  buildDefaultExplainUserMessage,
  buildSystemInstruction,
  callGroqFallback,
  resolveSubjectId,
} from '../src/utils/tutorPrompt.js';
import { checkUidRateLimit, parseJsonRequestBody, verifyFirebaseIdToken } from './_lib/auth.js';

dns.setDefaultResultOrder('ipv4first');

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL_CACHE_TTL_MS = 15 * 60 * 1000;
const PER_MODEL_TIMEOUT_MS = 8500;
const OVERALL_DEADLINE_MS = 28000;
const GROQ_RESERVE_MS = 9000;
const MAX_MODEL_ATTEMPTS = 3;
const MAX_BODY_BYTES = 128 * 1024;
const MAX_CHAT_MSG_CHARS = 4000;
const MAX_CHAT_MESSAGES = 40;
const MAX_CHAT_TOTAL_CHARS = 32000;
const MAX_DISPLAY_NAME_CHARS = 120;
const MAX_EXERCISE_BYTES = 40 * 1024;
const CHAT_RATE_LIMIT_MAX = 20;
const CHAT_RATE_LIMIT_WINDOW_MS = 60_000;

const STATIC_FALLBACK_MODELS = [
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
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

async function fetchAvailableGeminiModels(apiKey, timeoutMs = 4000) {
  try {
    const res = await fetch(
      `${GEMINI_API_BASE}?key=${encodeURIComponent(String(apiKey).trim())}`,
      {
        method: 'GET',
        signal: AbortSignal.timeout(Math.max(1500, Math.min(4000, timeoutMs))),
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

async function getCandidateModels(apiKey, timeoutMs = 4000) {
  const now = Date.now();
  if (!cachedModels || now > cachedModelsExpiresAt) {
    const discovered = await fetchAvailableGeminiModels(apiKey, timeoutMs);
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

async function callGeminiModel(modelName, apiKey, requestBody, timeoutMs = PER_MODEL_TIMEOUT_MS) {
  return fetch(`${buildGeminiEndpoint(modelName)}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(Math.max(1500, timeoutMs)),
    body: JSON.stringify(requestBody),
  });
}

function buildGeminiContents(messages, exercise, subjectId = null) {
  const safeMessages = Array.isArray(messages) ? messages.slice(-16) : [];
  const contents = [];

  for (const msg of safeMessages) {
    if (!msg || typeof msg.content !== 'string') continue;
    const text = msg.content.trim().slice(0, MAX_CHAT_MSG_CHARS);
    if (!text) continue;
    const role = msg.role === 'assistant' ? 'model' : 'user';
    if (contents.length === 0 && role !== 'user') continue;
    if (contents.length > 0 && contents[contents.length - 1].role === role) {
      contents[contents.length - 1].parts[0].text += `\n\n${text}`;
      continue;
    }
    contents.push({
      role,
      parts: [{ text }],
    });
  }

  if (contents.length === 0 && exercise?.code) {
    const resolvedSubject = resolveSubjectId(exercise, subjectId);
    contents.push({
      role: 'user',
      parts: [
        {
          text: buildDefaultExplainUserMessage(resolvedSubject, exercise.code),
        },
      ],
    });
  }

  return contents;
}

export async function handleChatRequest(body, apiKeyOrConfig) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      status: 400,
      data: { error: 'Dữ liệu gửi lên không hợp lệ.' },
    };
  }

  let serializedBodyBytes = 0;
  try {
    serializedBodyBytes = Buffer.byteLength(JSON.stringify(body), 'utf8');
  } catch {
    return {
      status: 400,
      data: { error: 'Dữ liệu gửi lên không hợp lệ.' },
    };
  }
  if (serializedBodyBytes > MAX_BODY_BYTES) {
    return {
      status: 400,
      data: { error: 'Nội dung gửi lên vượt quá giới hạn dung lượng cho phép.' },
    };
  }

  const { messages, exercise = null, mode = 'chat', subjectId = null, displayName = '' } = body;

  if (messages !== undefined && !Array.isArray(messages)) {
    return {
      status: 400,
      data: { error: 'Trường messages phải là một mảng.' },
    };
  }

  if (Array.isArray(messages)) {
    if (messages.length > MAX_CHAT_MESSAGES) {
      return {
        status: 400,
        data: { error: 'Số lượng tin nhắn vượt quá giới hạn cho phép.' },
      };
    }

    let totalChars = 0;
    for (const msg of messages) {
      if (typeof msg?.content === 'string') {
        const len = msg.content.trim().length;
        if (len > MAX_CHAT_MSG_CHARS) {
          return {
            status: 400,
            data: { error: `Mỗi tin nhắn không được vượt quá ${MAX_CHAT_MSG_CHARS} ký tự.` },
          };
        }
        totalChars += len;
      }
    }
    if (totalChars > MAX_CHAT_TOTAL_CHARS) {
      return {
        status: 400,
        data: { error: 'Tổng độ dài hội thoại vượt quá giới hạn cho phép.' },
      };
    }
  }

  if (typeof displayName === 'string' && displayName.length > MAX_DISPLAY_NAME_CHARS) {
    return {
      status: 400,
      data: { error: 'Tên hiển thị vượt quá độ dài cho phép.' },
    };
  }

  if (exercise !== null && exercise !== undefined) {
    if (typeof exercise !== 'object' || Array.isArray(exercise)) {
      return {
        status: 400,
        data: { error: 'Thông tin bài tập không hợp lệ.' },
      };
    }
    if (Buffer.byteLength(JSON.stringify(exercise), 'utf8') > MAX_EXERCISE_BYTES) {
      return {
        status: 400,
        data: { error: 'Dữ liệu bài tập vượt quá giới hạn cho phép.' },
      };
    }
  }

  const contents = buildGeminiContents(messages, exercise, subjectId);
  if (contents.length === 0) {
    return {
      status: 400,
      data: { error: 'Thiếu nội dung tin nhắn hoặc mã bài cần giải.' },
    };
  }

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
        error: 'Hệ thống Trợ lý ảo chưa được cấu hình khóa truy cập trên máy chủ.',
      },
    };
  }

  const deadline = Date.now() + OVERALL_DEADLINE_MS;
  const geminiDeadline = cleanGroqKey ? deadline - GROQ_RESERVE_MS : deadline;
  let lastStatus = 502;
  let lastErrorMsg = 'Không thể kết nối tới máy chủ Trợ lý ảo. Bạn kiểm tra lại mạng và thử lại nhé.';

  if (cleanGeminiKey && Date.now() + 1500 < geminiDeadline) {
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

    const candidates = (await getCandidateModels(cleanGeminiKey, geminiDeadline - Date.now())).slice(
      0,
      MAX_MODEL_ATTEMPTS
    );

    for (const modelName of candidates) {
      const remainingGeminiMs = geminiDeadline - Date.now();
      if (remainingGeminiMs <= 1000) break;

      try {
        const response = await callGeminiModel(
          modelName,
          cleanGeminiKey,
          requestBody,
          Math.min(PER_MODEL_TIMEOUT_MS, remainingGeminiMs)
        );
        const payload = await response.json().catch(() => null);

        if (response.ok) {
          const reply =
            payload?.candidates?.[0]?.content?.parts
              ?.filter((part) => part && part.thought !== true)
              .map((part) => part?.text || '')
              .join('')
              .trim() || '';

          if (reply) {
            lastWorkingModel = modelName;
            return {
              status: 200,
              data: { reply },
            };
          }

          lastStatus = 502;
          lastErrorMsg =
            'Trợ lý ảo chưa nhận được nội dung phản hồi phù hợp. Bạn thử diễn đạt lại câu hỏi giúp mình nhé.';
          continue;
        }

        const upstreamMessage = String(payload?.error?.message || '');
        console.error('[api/chat] Primary upstream error:', {
          model: modelName,
          status: response.status,
          message: upstreamMessage.slice(0, 200),
        });

        if (response.status === 401 || response.status === 403) {
          lastStatus = response.status;
          lastErrorMsg = 'Hệ thống Trợ lý ảo đang gặp lỗi xác thực cấu hình máy chủ.';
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
              'Hiện có hơi nhiều bạn nhắn hỏi cùng lúc (429). Bạn đợi vài giây rồi gửi lại nhé!';
          } else if (response.status === 503) {
            lastErrorMsg =
              'Đường truyền đang hơi quá tải tạm thời (503). Bạn thử gửi lại sau vài giây nhé!';
          } else {
            lastErrorMsg =
              'Hệ thống tạm thời gián đoạn một chút, bạn thử gửi lại giúp mình nhé.';
          }
          continue;
        }

        lastStatus = response.status;
        lastErrorMsg =
          'Tin nhắn gửi lên chưa hợp lệ rồi. Bạn thử diễn đạt lại câu hỏi giúp mình nhé.';
        break;
      } catch (err) {
        if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
          lastStatus = 504;
          lastErrorMsg =
            'Kết nối phản hồi chậm (hết thời gian chờ). Bạn thử gửi lại giúp mình nhé!';
          continue;
        }
        lastStatus = 502;
        lastErrorMsg =
          'Mình chưa kết nối được với máy chủ rồi. Bạn kiểm tra lại mạng và thử lại nhé.';
      }
    }
  }

  // Automatic fallback when primary provider fails, times out, hits 429/503, or is unconfigured
  if (cleanGroqKey && Date.now() + 2000 < deadline) {
    const groqResult = await callGroqFallback({
      messages,
      exercise,
      mode,
      subjectId,
      displayName,
      apiKey: cleanGroqKey,
      timeoutMs: Math.max(4000, Math.min(10000, deadline - Date.now())),
    });

    if (groqResult.ok) {
      return {
        status: 200,
        data: {
          reply: groqResult.reply,
        },
      };
    }

    lastStatus = groqResult.status || lastStatus;
    if (groqResult.status === 429) {
      lastErrorMsg = 'Hiện có hơi nhiều bạn nhắn hỏi cùng lúc (429). Bạn đợi vài giây rồi gửi lại nhé!';
    } else if (groqResult.status === 504) {
      lastErrorMsg = 'Kết nối phản hồi chậm (hết thời gian chờ). Bạn thử gửi lại giúp mình nhé!';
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
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method Not Allowed. Chỉ hỗ trợ POST.' });
      return;
    }

    const authResult = await verifyFirebaseIdToken(req.headers?.authorization || '', {
      env: process.env,
      allowLocalFileFallback: !process.env.VERCEL,
    });
    if (!authResult.ok) {
      res.status(authResult.status).json({
        error: authResult.status === 401 ? 'Unauthorized' : authResult.error,
      });
      return;
    }

    const rate = checkUidRateLimit(authResult.uid, {
      bucket: 'chat',
      maxRequests: CHAT_RATE_LIMIT_MAX,
      windowMs: CHAT_RATE_LIMIT_WINDOW_MS,
    });
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        error: 'Bạn đang gửi yêu cầu quá nhanh. Vui lòng đợi ít giây rồi thử lại nhé.',
      });
      return;
    }

    const parsed = await parseJsonRequestBody(req, {
      maxBytes: MAX_BODY_BYTES,
      requireNonEmptyObject: true,
    });
    if (!parsed.ok) {
      res.status(parsed.status).json({ error: parsed.error });
      return;
    }

    const result = await handleChatRequest(parsed.body, {
      geminiApiKey: process.env.GEMINI_API_KEY,
      groqApiKey: process.env.GROQ_API_KEY,
    });
    res.status(result.status).json(result.data);
  } catch {
    res.status(500).json({
      error: 'Có lỗi nội bộ khi xử lý yêu cầu /api/chat. Bạn thử lại sau vài giây nhé.',
    });
  }
}
