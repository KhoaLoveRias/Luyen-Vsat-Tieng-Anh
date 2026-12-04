import fs from 'node:fs';
import path from 'node:path';
import { validateExamRecord } from './validateExams.mjs';

const DEFAULT_MODEL = 'gemini-flash-latest';
const ROOT_DIR = process.cwd();
const EXAM_DIR = path.join(ROOT_DIR, 'public', 'exams', 'ngu-van');
const EXEMPLAR_PATH = path.join(EXAM_DIR, 'DE_VSAT_NGU_VAN_001.json');
const BLUEPRINTS_PATH = path.join(ROOT_DIR, 'scripts', 'literature-exam-blueprints.json');
const CACHE_DIR = path.join(ROOT_DIR, '.cache', 'lit-gen');
const RETRY_BACKOFFS_MS = [10_000, 25_000, 45_000];
const MAX_PART_REPAIR_ATTEMPTS = 2;

// ---------------------------------------------------------------------------
// 1. Environment & API Key Management (never log keys)
// ---------------------------------------------------------------------------
function loadEnvFiles() {
  for (const envFile of ['.env.local', '.env']) {
    const fullPath = path.join(ROOT_DIR, envFile);
    if (!fs.existsSync(fullPath)) continue;
    const raw = fs.readFileSync(fullPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

function getApiKeys() {
  const rawKeys = [process.env.GEMINI_API_KEY || '', process.env.GEMINI_API_KEY_BACKUP || '']
    .join(',')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  return [...new Set(rawKeys)];
}

// ---------------------------------------------------------------------------
// 2. CLI Argument Parsing
// ---------------------------------------------------------------------------
function parseCliArgs(argv) {
  const opts = {
    from: 5,
    to: 50,
    overwrite: false,
    delay: 4000,
    testApi: false,
    model: process.env.GEMINI_GEN_MODEL || DEFAULT_MODEL,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--from' && argv[i + 1]) {
      opts.from = Number(argv[++i]);
    } else if (arg === '--to' && argv[i + 1]) {
      opts.to = Number(argv[++i]);
    } else if (arg === '--overwrite') {
      opts.overwrite = true;
    } else if (arg === '--delay' && argv[i + 1]) {
      opts.delay = Number(argv[++i]);
    } else if (arg === '--model' && argv[i + 1]) {
      opts.model = String(argv[++i]).trim();
    } else if (arg === '--test-api') {
      opts.testApi = true;
    }
  }

  if (!opts.model || /-lite\b/i.test(opts.model)) {
    throw new Error(`Model "${opts.model}" không hợp lệ hoặc thuộc dòng -lite (không được phép dùng).`);
  }

  if (!Number.isInteger(opts.from) || opts.from < 5 || opts.from > 50) {
    throw new Error(`--from không hợp lệ (${opts.from}), phải trong khoảng 5..50.`);
  }
  if (!Number.isInteger(opts.to) || opts.to < opts.from || opts.to > 50) {
    throw new Error(`--to không hợp lệ (${opts.to}), phải >= --from và <= 50.`);
  }
  if (!Number.isFinite(opts.delay) || opts.delay < 0) {
    throw new Error(`--delay không hợp lệ (${opts.delay}).`);
  }
  return opts;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// 3. Thinking-Safe JSON Extraction & Gemini 4 Neon Client
// ---------------------------------------------------------------------------
function extractSafeJson(rawText) {
  let cleaned = String(rawText || '').trim();
  // Remove markdown code fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: locate outermost JSON object or array
    const firstObj = cleaned.indexOf('{');
    const firstArr = cleaned.indexOf('[');
    let start = -1;
    let end = -1;
    if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
      start = firstObj;
      end = cleaned.lastIndexOf('}');
    } else if (firstArr !== -1) {
      start = firstArr;
      end = cleaned.lastIndexOf(']');
    }
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Không thể parse JSON từ phản hồi của model.');
  }
}

class ApiRateOrHardError extends Error {
  constructor(message, { status = 0, retryable = false } = {}) {
    super(message);
    this.status = status;
    this.retryable = retryable;
  }
}

function makeGeminiCaller(apiKeys, delayMs, model) {
  let keyIdx = 0;
  let callCount = 0;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  return async function callGeminiJson({ systemInstruction, userPrompt, temperature = 0.75 }) {
    if (callCount > 0 && delayMs > 0) {
      await sleep(delayMs);
    }
    callCount += 1;

    let lastErr = null;
    const maxAttempts = 1 + RETRY_BACKOFFS_MS.length;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const currentKey = apiKeys[keyIdx % apiKeys.length];
      const url = `${endpoint}?key=${encodeURIComponent(currentKey)}`;

      const body = {
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature,
          maxOutputTokens: 32768,
          responseMimeType: 'application/json',
        },
      };

      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(120_000),
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          const retryable =
            res.status === 429 || res.status === 500 || res.status === 502 || res.status === 503;
          const safeMsg = errText.replace(/key=[^&\s"']+/gi, 'key=***').slice(0, 300);
          throw new ApiRateOrHardError(`HTTP ${res.status} từ ${model}: ${safeMsg}`, {
            status: res.status,
            retryable,
          });
        }

        const data = await res.json();
        const candidate = data?.candidates?.[0];
        const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];

        // Ignore thinking parts (part.thought === true) and join actual output text
        const textParts = parts
          .filter((p) => p && p.thought !== true && typeof p.text === 'string')
          .map((p) => p.text);

        const joined = textParts.join('\n').trim();
        if (!joined) {
          const finishReason = candidate?.finishReason || 'UNKNOWN';
          throw new ApiRateOrHardError(
            `Phản hồi rỗng sau khi lọc thinking parts (finishReason=${finishReason}).`,
            { status: 200, retryable: true }
          );
        }

        return extractSafeJson(joined);
      } catch (err) {
        lastErr = err;
        const isRetryable =
          err instanceof ApiRateOrHardError
            ? err.retryable
            : /fetch|network|timeout|ECONNRESET|ETIMEDOUT|JSON/i.test(err?.message || '');

        if (!isRetryable || attempt >= RETRY_BACKOFFS_MS.length) {
          throw lastErr;
        }

        const waitMs = RETRY_BACKOFFS_MS[attempt];
        if (apiKeys.length > 1) {
          keyIdx = (keyIdx + 1) % apiKeys.length;
        }
        console.warn(
          `  [retry ${attempt + 1}/${RETRY_BACKOFFS_MS.length}] ${err.message} -> chờ ${waitMs / 1000}s...`
        );
        await sleep(waitMs);
      }
    }

    throw lastErr;
  };
}

// ---------------------------------------------------------------------------
// 4. Text / Word / Stanza Helpers & Recursive Source Cleaner
// ---------------------------------------------------------------------------
function countWords(text = '') {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function countStanzas(poem = '') {
  return String(poem || '')
    .trim()
    .split(/\n\s*\n+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

function countNonEmptyLines(poem = '') {
  return String(poem || '')
    .trim()
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean).length;
}

function cleanSourcesRecursively(node) {
  if (Array.isArray(node)) {
    return node.map(cleanSourcesRecursively);
  }
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === 'source' || k === 'leadInSource') {
        out[k] = '';
      } else {
        out[k] = cleanSourcesRecursively(v);
      }
    }
    return out;
  }
  return node;
}

function hasAllEmptySources(node) {
  if (Array.isArray(node)) {
    return node.every(hasAllEmptySources);
  }
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if ((k === 'source' || k === 'leadInSource') && v !== '') {
        return false;
      }
      if (!hasAllEmptySources(v)) return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// 5. Normalization per Part (matching DE_VSAT_NGU_VAN_001.json Schema v2.0)
// ---------------------------------------------------------------------------
function normalizePart1(items, examNumber) {
  const pad = String(examNumber).padStart(3, '0');
  const examId = `ngu-van-${pad}`;
  const labels = ['a', 'b', 'c', 'd'];

  return (Array.isArray(items) ? items : []).slice(0, 9).map((item, idx) => {
    const qNum = idx + 1;
    const qPad = String(qNum).padStart(2, '0');
    const stmts = (Array.isArray(item?.statements) ? item.statements : []).slice(0, 4).map((st, sIdx) => ({
      id: sIdx + 1,
      index: sIdx + 1,
      label: labels[sIdx],
      text: String(st?.text || '').trim(),
      correctAnswer: String(st?.correctAnswer || '').trim().toUpperCase(),
      explanationVi: String(st?.explanationVi || '').trim(),
    }));

    const out = {
      code: `vtf_e${pad}_${qPad}`,
      id: `${examId}-p1-q${qNum}`,
      examId,
      kind: String(item?.kind || 'essay').trim(),
      number: qNum,
      instruction: String(item?.instruction || '').trim(),
      title: String(item?.title || '').trim(),
      content: String(item?.content || '').trim(),
      source: '',
    };
    if (item?.notes) {
      out.notes = item.notes;
    }
    out.statements = stmts;
    return cleanSourcesRecursively(out);
  });
}

function normalizePart2(clusters, examNumber) {
  const pad = String(examNumber).padStart(3, '0');
  const examId = `ngu-van-${pad}`;

  return (Array.isArray(clusters) ? clusters : []).slice(0, 2).map((cluster, cIdx) => {
    const cNum = cIdx + 1;
    const cPad = String(cNum).padStart(2, '0');
    const startQ = cIdx === 0 ? 10 : 13;

    const mcqs = (Array.isArray(cluster?.mcq) ? cluster.mcq : []).slice(0, 3).map((q, qIdx) => {
      const qNum = startQ + qIdx;
      const outQ = {
        id: `${examId}-p2-q${qNum}`,
        number: qNum,
        type: 'detail',
        question: String(q?.question || '').trim(),
      };
      if (q?.notes) outQ.notes = q.notes;
      outQ.options = {
        A: String(q?.options?.A || '').trim(),
        B: String(q?.options?.B || '').trim(),
        C: String(q?.options?.C || '').trim(),
        D: String(q?.options?.D || '').trim(),
      };
      outQ.correctAnswer = String(q?.correctAnswer || '').trim().toUpperCase();
      outQ.explanationVi = String(q?.explanationVi || '').trim();
      return outQ;
    });

    const outCluster = {
      code: `vrd_e${pad}_${cPad}`,
      id: `${examId}-p2-c${cNum}`,
      examId,
      instruction: String(cluster?.instruction || '').trim(),
      title: String(cluster?.title || '').trim(),
    };
    if (cluster?.intro) outCluster.intro = String(cluster.intro).trim();
    outCluster.content = String(cluster?.content || '').trim();
    outCluster.source = '';
    if (cluster?.notes) outCluster.notes = cluster.notes;
    outCluster.tfGroups = [];
    outCluster.mcq = mcqs;
    return cleanSourcesRecursively(outCluster);
  });
}

function normalizePart3(items, examNumber) {
  const pad = String(examNumber).padStart(3, '0');
  const examId = `ngu-van-${pad}`;

  return (Array.isArray(items) ? items : []).slice(0, 5).map((item, idx) => {
    const qNum = 16 + idx;
    const prompts = (Array.isArray(item?.prompts) ? item.prompts : []).slice(0, 4).map((p, pIdx) => ({
      id: pIdx + 1,
      index: pIdx + 1,
      text: String(p?.text || '').trim(),
      correctAnswer: String(p?.correctAnswer || '').trim().toUpperCase(),
      explanationVi: String(p?.explanationVi || '').trim(),
    }));

    const out = {
      code: `vaf_e${pad}_${qNum}`,
      id: `${examId}-p3-q${qNum}`,
      examId,
      number: qNum,
      category: 'reading-match',
      title: `Câu ${qNum} (Đề ${pad})`,
      instruction: String(item?.instruction || '').trim(),
      passageTitle: String(item?.passageTitle || '').trim(),
    };
    if (item?.intro) out.intro = String(item.intro).trim();
    out.content = String(item?.content || '').trim();
    out.source = '';
    if (item?.notes) out.notes = item.notes;
    out.prompts = prompts;
    out.options = {
      A: String(item?.options?.A || '').trim(),
      B: String(item?.options?.B || '').trim(),
      C: String(item?.options?.C || '').trim(),
      D: String(item?.options?.D || '').trim(),
      E: String(item?.options?.E || '').trim(),
      F: String(item?.options?.F || '').trim(),
    };
    out.distractors = String(item?.distractors || '').trim();
    return cleanSourcesRecursively(out);
  });
}

function normalizePart4(rawP4, examNumber) {
  const pad = String(examNumber).padStart(3, '0');
  const examId = `ngu-van-${pad}`;
  const item = Array.isArray(rawP4) ? rawP4[0] : rawP4;

  const rubric = item?.rubric && typeof item.rubric === 'object' ? { ...item.rubric } : {};
  rubric.maxScore = 30;
  rubric.maxWords = 200;
  rubric.counterArgumentRequired = true;

  if (Array.isArray(rubric.criteria)) {
    const expectedKeys = ['form', 'topic', 'content', 'creativity'];
    const expectedPts = [4.5, 4.5, 15, 6];
    rubric.criteria = rubric.criteria.slice(0, 4).map((c, idx) => ({
      ...c,
      id: `c${idx + 1}`,
      key: c?.key || expectedKeys[idx],
      maxPoints: Number(c?.maxPoints ?? expectedPts[idx]),
    }));
  }

  return [
    cleanSourcesRecursively({
      code: `vwrt_e${pad}`,
      id: `${examId}-p4-q21`,
      examId,
      type: 'essay',
      number: 21,
      title: `Câu 21 — Tự luận Nghị luận xã hội (Đề ${pad})`,
      leadInQuote: String(item?.leadInQuote || '').trim(),
      leadInSource: '',
      prompt: String(item?.prompt || '').trim(),
      maxWords: 200,
      explanationVi: String(item?.explanationVi || '').trim(),
      rubric,
      keywords: [],
    }),
  ];
}

// ---------------------------------------------------------------------------
// 6. Strict Auto-Validator per Part
// ---------------------------------------------------------------------------
function validatePart1Strict(part1, blueprint) {
  const errors = [];
  if (!Array.isArray(part1) || part1.length !== 9) {
    errors.push(`Part 1 phải có đúng 9 câu (hiện tại: ${part1?.length ?? 0}).`);
    return errors;
  }

  part1.forEach((q, idx) => {
    const bp = blueprint.part1[idx];
    const loc = `Part 1 Câu ${idx + 1}`;
    if (!q.title) errors.push(`${loc}: thiếu title.`);
    if (!q.instruction) errors.push(`${loc}: thiếu instruction.`);
    if (q.source !== '') errors.push(`${loc}: source phải rỗng "".`);

    if (bp.kind === 'poem') {
      const stanzas = countStanzas(q.content);
      const lines = countNonEmptyLines(q.content);
      if (stanzas < 3 && lines < 8) {
        errors.push(`${loc} (thơ): quá ngắn (${stanzas} khổ, ${lines} dòng; cần >= 3 khổ hoặc >= 8 dòng Đường luật).`);
      }
    } else {
      const wc = countWords(q.content);
      if (wc < 180) {
        errors.push(`${loc} (văn xuôi/nghị luận/thông tin): ngữ liệu chỉ có ${wc} chữ, yêu cầu >= 180 chữ (mục tiêu 200–270 chữ).`);
      }
    }

    if (!Array.isArray(q.statements) || q.statements.length !== 4) {
      errors.push(`${loc}: phải có đúng 4 statements.`);
    } else {
      const answers = q.statements.map((s) => s.correctAnswer);
      if (!answers.includes('TRUE') || !answers.includes('FALSE')) {
        errors.push(`${loc}: 4 nhận định phải có cả TRUE và FALSE (không được toàn TRUE hoặc toàn FALSE).`);
      }
      q.statements.forEach((st, sIdx) => {
        if (!['TRUE', 'FALSE'].includes(st.correctAnswer)) {
          errors.push(`${loc} Ý ${sIdx + 1}: correctAnswer "${st.correctAnswer}" không hợp lệ.`);
        }
        if (!st.text || st.text.length > 350) {
          errors.push(`${loc} Ý ${sIdx + 1}: text rỗng hoặc > 350 ký tự.`);
        }
        if (/\(Trích\b/i.test(st.text) || /(?:^|\s)[a-d]\)\s/i.test(st.text)) {
          errors.push(`${loc} Ý ${sIdx + 1}: text dính "(Trích" hoặc kí hiệu "a)".`);
        }
        if (!st.explanationVi || st.explanationVi.length < 20) {
          errors.push(`${loc} Ý ${sIdx + 1}: explanationVi quá ngắn hoặc rỗng.`);
        }
      });
    }
  });

  return errors;
}

function validatePart2Strict(part2, blueprint) {
  const errors = [];
  if (!Array.isArray(part2) || part2.length !== 2) {
    errors.push(`Part 2 phải có đúng 2 cụm (hiện tại: ${part2?.length ?? 0}).`);
    return errors;
  }

  let hasComparisonQuestion = false;

  part2.forEach((cl, idx) => {
    const bp = blueprint.part2[idx];
    const loc = `Part 2 Cụm ${idx + 1}`;
    if (!cl.title) errors.push(`${loc}: thiếu title.`);
    if (!cl.instruction) errors.push(`${loc}: thiếu instruction.`);
    if (cl.source !== '') errors.push(`${loc}: source phải rỗng "".`);

    if (bp.kind === 'poem') {
      const stanzas = countStanzas(cl.content);
      if (stanzas < 4) {
        errors.push(`${loc} (thơ): chỉ có ${stanzas} khổ, yêu cầu >= 4 khổ.`);
      }
    } else {
      const wc = countWords(cl.content);
      if (wc < 300) {
        errors.push(`${loc} (văn xuôi): chỉ có ${wc} chữ, yêu cầu >= 300 chữ (mục tiêu 320–390 chữ).`);
      }
    }

    if (!Array.isArray(cl.mcq) || cl.mcq.length !== 3) {
      errors.push(`${loc}: phải có đúng 3 câu MCQ.`);
    } else {
      cl.mcq.forEach((q, qIdx) => {
        const qLoc = `${loc} Câu ${q.number ?? qIdx + 1}`;
        if (!q.question) errors.push(`${qLoc}: thiếu question.`);
        if (/(?:đối chiếu|so sánh)/i.test(q.question) && q.question.length > 150) {
          hasComparisonQuestion = true;
        }
        for (const k of ['A', 'B', 'C', 'D']) {
          if (!q.options?.[k]) errors.push(`${qLoc}: thiếu phương án ${k}.`);
        }
        if (!['A', 'B', 'C', 'D'].includes(q.correctAnswer)) {
          errors.push(`${qLoc}: correctAnswer "${q.correctAnswer}" không hợp lệ.`);
        }
        if (!q.explanationVi || q.explanationVi.length < 25) {
          errors.push(`${qLoc}: explanationVi quá ngắn hoặc rỗng.`);
        }
      });
    }
  });

  if (!hasComparisonQuestion) {
    errors.push('Part 2: thiếu ít nhất 01 câu hỏi so sánh liên văn bản có lồng đoạn trích đối chiếu dài.');
  }

  return errors;
}

function validatePart3Strict(part3, blueprint) {
  const errors = [];
  if (!Array.isArray(part3) || part3.length !== 5) {
    errors.push(`Part 3 phải có đúng 5 câu ghép nối (16–20) (hiện tại: ${part3?.length ?? 0}).`);
    return errors;
  }

  part3.forEach((item, idx) => {
    const bp = blueprint.part3[idx];
    const loc = `Part 3 Câu ${16 + idx}`;
    if (!item.passageTitle) errors.push(`${loc}: thiếu passageTitle.`);
    if (!item.instruction) errors.push(`${loc}: thiếu instruction.`);
    if (item.source !== '') errors.push(`${loc}: source phải rỗng "".`);

    if (bp.kind === 'poem') {
      const stanzas = countStanzas(item.content);
      if (stanzas < 3) {
        errors.push(`${loc} (thơ): chỉ có ${stanzas} khổ, yêu cầu >= 3 khổ.`);
      }
    } else {
      const wc = countWords(item.content);
      if (wc < 180) {
        errors.push(`${loc} (${bp.genre}): ngữ liệu chỉ có ${wc} chữ, yêu cầu >= 180 chữ.`);
      }
    }

    if (!Array.isArray(item.prompts) || item.prompts.length !== 4) {
      errors.push(`${loc}: phải có đúng 4 prompts.`);
    } else {
      const ansSet = new Set();
      item.prompts.forEach((p, pIdx) => {
        if (!p.text) errors.push(`${loc} Prompt ${pIdx + 1}: thiếu text.`);
        if (!['A', 'B', 'C', 'D', 'E', 'F'].includes(p.correctAnswer)) {
          errors.push(`${loc} Prompt ${pIdx + 1}: correctAnswer "${p.correctAnswer}" không hợp lệ.`);
        } else if (ansSet.has(p.correctAnswer)) {
          errors.push(`${loc} Prompt ${pIdx + 1}: đáp án "${p.correctAnswer}" bị trùng lặp.`);
        } else {
          ansSet.add(p.correctAnswer);
        }
        if (!p.explanationVi || p.explanationVi.length < 20) {
          errors.push(`${loc} Prompt ${pIdx + 1}: explanationVi quá ngắn hoặc rỗng.`);
        }
      });
    }

    for (const k of ['A', 'B', 'C', 'D', 'E', 'F']) {
      if (!item.options?.[k]) errors.push(`${loc}: thiếu lựa chọn ${k}.`);
    }
    if (!item.distractors || item.distractors.length < 15) {
      errors.push(`${loc}: thiếu mô tả nhiễu (distractors).`);
    }
  });

  return errors;
}

function validatePart4Strict(part4) {
  const errors = [];
  if (!Array.isArray(part4) || part4.length !== 1) {
    errors.push('Part 4 phải có đúng 1 câu tự luận (Câu 21).');
    return errors;
  }

  const p4 = part4[0];
  if (!p4.leadInQuote || p4.leadInQuote.length < 25) {
    errors.push('Part 4: thiếu leadInQuote sắc sảo.');
  }
  if (p4.leadInSource !== '') {
    errors.push('Part 4: leadInSource phải rỗng "".');
  }
  if (!p4.prompt || p4.prompt.length < 30) {
    errors.push('Part 4: thiếu prompt.');
  } else if (/\b(?:RUBRIC|ĐÁP\s+ÁN)\b|Phản\s*đề\s*:/i.test(p4.prompt)) {
    errors.push('Part 4: prompt không được chứa từ "RUBRIC", "ĐÁP ÁN", hoặc "Phản đề:".');
  }
  if (p4.maxWords !== 200) {
    errors.push(`Part 4: maxWords phải là 200 (hiện tại: ${p4.maxWords}).`);
  }

  const r = p4.rubric;
  if (!r || typeof r !== 'object') {
    errors.push('Part 4: thiếu rubric.');
    return errors;
  }
  if (Number(r.maxScore) !== 30) errors.push(`Rubric: maxScore phải là 30 (hiện tại: ${r.maxScore}).`);
  if (r.counterArgumentRequired !== true) errors.push('Rubric: counterArgumentRequired phải là true.');
  if (!r.essayType || !r.focusRequirement || !r.counterArgumentPolicy || !r.wordLimitNote) {
    errors.push('Rubric: thiếu essayType / focusRequirement / counterArgumentPolicy / wordLimitNote.');
  }

  const expectedPts = [4.5, 4.5, 15, 6];
  if (!Array.isArray(r.criteria) || r.criteria.length !== 4) {
    errors.push('Rubric: phải có đúng 4 tiêu chí.');
  } else {
    let sum = 0;
    r.criteria.forEach((c, idx) => {
      const pts = Number(c?.maxPoints);
      sum += pts;
      if (Math.abs(pts - expectedPts[idx]) > 0.01) {
        errors.push(`Rubric tiêu chí ${idx + 1}: maxPoints phải là ${expectedPts[idx]} (hiện tại: ${pts}).`);
      }
      if (!Array.isArray(c?.scoringBands) || c.scoringBands.length < 3) {
        errors.push(`Rubric tiêu chí ${idx + 1}: thiếu scoringBands (>= 3 mức).`);
      }
    });
    if (Math.abs(sum - 30) > 0.01) {
      errors.push(`Rubric: tổng điểm 4 tiêu chí phải bằng 30 (hiện tại: ${sum}).`);
    }

    const c3 = r.criteria[2];
    if (!Array.isArray(c3?.requiredPoints) || c3.requiredPoints.length < 4) {
      errors.push('Rubric tiêu chí 3: requiredPoints phải có đủ 4 ý (Giải thích, Bàn luận, Dẫn chứng, Phản đề & Liên hệ).');
    } else {
      const reqSum = c3.requiredPoints.reduce((acc, rp) => acc + Number(rp?.maxPoints || 0), 0);
      if (Math.abs(reqSum - 15) > 0.01) {
        errors.push(`Rubric tiêu chí 3: tổng điểm requiredPoints phải bằng 15 (hiện tại: ${reqSum}).`);
      }
    }
  }

  if (!Array.isArray(r.penaltiesVi) || r.penaltiesVi.length < 4) {
    errors.push('Rubric: thiếu penaltiesVi (>= 4 quy tắc trừ điểm gắt).');
  }
  if (!Array.isArray(r.sampleOutlineVi) || r.sampleOutlineVi.length < 3) {
    errors.push('Rubric: thiếu sampleOutlineVi (>= 3 phần Mở/Thân/Kết).');
  }
  if (!Array.isArray(r.evidenceExamplesVi) || r.evidenceExamplesVi.length < 2) {
    errors.push('Rubric: thiếu evidenceExamplesVi (>= 2 dẫn chứng cụ thể có tên/sự kiện/năm).');
  }
  if (!r.keyNotesVi || !r.rawRubricText) {
    errors.push('Rubric: thiếu keyNotesVi hoặc rawRubricText.');
  }

  return errors;
}

// ---------------------------------------------------------------------------
// 7. Prompt Builders (using DE_VSAT_NGU_VAN_001.json as Style Exemplar)
// ---------------------------------------------------------------------------
const SYSTEM_PROMPT = `Bạn là chuyên gia ra đề thi V-SAT Ngữ văn nâng cao của Đại học Quốc gia, am hiểu sâu sắc văn học Việt Nam, lí luận văn học, ngôn ngữ học và các vấn đề xã hội đương đại.
Nhiệm vụ của bạn là biên soạn từng phần của đề thi V-SAT Ngữ văn theo đúng chuẩn JSON Schema v2.0, độ dài ngữ liệu chuẩn xác, câu hỏi cài bẫy logic/ngữ pháp tinh vi và giải thích sắc sảo như đề mẫu 001.

QUY TẮC TUYỆT ĐỐI:
1. Chỉ trả về đúng JSON hợp lệ theo schema được yêu cầu, KHÔNG kèm markdown hay lời dẫn ngoài JSON.
2. Mọi trường "source" và "leadInSource" BẮT BUỘC để chuỗi rỗng "". Tuyệt đối KHÔNG ghi chuỗi kiểu "biên soạn chuẩn V-SAT..." hay tên nguồn vào "source"/"leadInSource".
3. Không được trùng lặp đề tài, câu trích dẫn hay mô-típ của Đề 001.
4. Viết tiếng Việt chuẩn mực, giàu chất văn, lập luận chặt chẽ, không dùng chữ hoa toàn bộ vô lí, không lộ đáp án hay chữ "RUBRIC"/"ĐÁP ÁN" vào đề bài.`;

function buildPart1Prompt(blueprint, exemplar) {
  const sampleQs = [
    exemplar.parts.part1[0],
    exemplar.parts.part1[1],
    exemplar.parts.part1[3],
    exemplar.parts.part1[5],
  ];
  const slots = blueprint.part1
    .map(
      (s) =>
        `- Câu ${s.number}: kind="${s.kind}", thể loại="${s.genre}", isKy=${s.isKy}, chủ đề="${s.topic}"`
    )
    .join('\n');

  return `Hãy tạo MẢNG JSON gồm đúng 9 câu hỏi cho "part1" của Đề ${blueprint.examCode} theo danh sách 9 mục sau:
${slots}

YÊU CẦU CHẤT LƯỢNG BẮT BUỘC CHO TỪNG CÂU:
1. Độ dài ngữ liệu ("content"):
   - Các câu văn xuôi/nghị luận/thông tin/lí luận (kind != "poem"): ĐẠT 200–270 chữ (tuyệt đối KHÔNG dưới 185 chữ), chia 2 đoạn mạch lạc, giàu thông tin/số liệu hoặc chi tiết nghệ thuật đắt giá.
   - Câu thơ tự do/hiện đại (Câu 4): ít nhất 3 khổ thơ (mỗi khổ 4 dòng, cách nhau bởi \\n\\n), giàu hình ảnh và biện pháp tu từ.
   - Câu thơ Đường luật (Câu 9): đủ 8 câu thất ngôn bát cú (hoặc bài thơ Đường luật chuẩn niêm luật đối thanh, gieo vần chuẩn).
   - Lưu ý Ký: chỉ câu nào ghi isKy=true mới viết theo thể loại Ký (tùy bút/bút kí/hồi kí/nhật kí); các câu khác tuyệt đối KHÔNG phải Ký.
2. Mỗi câu có đúng 4 nhận định ("statements") với id=1..4, index=1..4, label="a".."d":
   - Có sự pha trộn tự nhiên giữa TRUE và FALSE (không quá 3 TRUE hoặc 3 FALSE trong một câu).
   - Cài bẫy tinh vi chuẩn V-SAT: bẫy tuyệt đối hóa ("mọi", "duy nhất", "hoàn toàn"), bẫy ngữ pháp tiếng Việt (câu đơn/câu ghép, thành phần biệt lập, phép nối/phép thế, biện pháp tu từ, đếm tiếng thể thơ), bẫy suy diễn quá đà.
   - "explanationVi" phải giải thích rõ bẫy hoặc chỉ ra chứng cứ trực tiếp trong ngữ liệu (từ 25–60 chữ), KHÔNG lặp lại nhãn "TRUE/FALSE" kiểu máy móc nếu không cần thiết, và tuyệt đối khớp 100% với "correctAnswer".
3. Tất cả các trường "source" phải là "".

MẪU PHONG CÁCH & SCHEMA CHUẨN TỪ ĐỀ 001 (tham khảo 4 câu đại diện):
${JSON.stringify(sampleQs, null, 2)}

Hãy trả về JSON dạng object: { "part1": [ ...9 items... ] }.`;
}

function buildPart2Prompt(blueprint, exemplar) {
  const c1 = blueprint.part2[0];
  const c2 = blueprint.part2[1];

  return `Hãy tạo MẢNG JSON gồm đúng 2 cụm ngữ liệu cho "part2" của Đề ${blueprint.examCode}:
- Cụm 1 (Câu 10–12): kind="${c1.kind}", thể loại="${c1.genre}", isKy=${c1.isKy}, chủ đề="${c1.topic}".
  Yêu cầu đối chiếu liên văn bản: ${c1.comparisonNote}
- Cụm 2 (Câu 13–15): kind="${c2.kind}", thể loại="${c2.genre}", isKy=${c2.isKy}, chủ đề="${c2.topic}".

YÊU CẦU CHẤT LƯỢNG BẮT BUỘC:
1. Cụm 1 (văn xuôi/truyện ngắn): "content" dài 320–390 chữ (tuyệt đối >= 305 chữ), có cốt truyện, đối thoại, chi tiết biểu tượng đắt giá, kèm "intro" và mảng "notes" giải thích 2 thuật ngữ/hình ảnh.
2. Cụm 2 (thơ): "content" dài >= 4 khổ (tốt nhất 5–6 khổ thơ 4 dòng cách nhau \\n\\n), giàu nhạc tính và tầng nghĩa ẩn dụ, kèm "notes" ngắn.
3. Mỗi cụm có "tfGroups": [] và "mcq": đúng 3 câu hỏi (Cụm 1 là number 10, 11, 12; Cụm 2 là number 13, 14, 15).
   - Câu 12 BẮT BUỘC là câu hỏi so sánh liên văn bản: trong trường "question" phải lồng nguyên văn một đoạn trích đối chiếu khoảng 70–100 chữ (ghi rõ "Đọc thêm đoạn trích đối chiếu sau...") rồi hỏi điểm gặp gỡ/khác biệt sâu sắc nhất.
   - Mỗi câu MCQ có đủ 4 phương án A, B, C, D với độ nhiễu logic cao và "explanationVi" phân tích rõ vì sao đáp án đúng chính xác và loại trừ các phương án nhiễu.
4. Tất cả các trường "source" phải là "".

MẪU PHONG CÁCH & SCHEMA CHUẨN TỪ ĐỀ 001:
${JSON.stringify(exemplar.parts.part2, null, 2)}

Hãy trả về JSON dạng object: { "part2": [ ...2 clusters... ] }.`;
}

function buildPart3Prompt(blueprint, exemplar) {
  const sampleP3 = [exemplar.parts.part3[0], exemplar.parts.part3[2], exemplar.parts.part3[4]];
  const slots = blueprint.part3
    .map(
      (s) =>
        `- Câu ${s.number}: kind="${s.kind}", thể loại="${s.genre}", isKy=${s.isKy}, chủ đề="${s.topic}"`
    )
    .join('\n');

  return `Hãy tạo MẢNG JSON gồm đúng 5 câu ghép nối (Câu 16–20) cho "part3" của Đề ${blueprint.examCode}:
${slots}

YÊU CẦU CHẤT LƯỢNG BẮT BUỘC:
1. 100% cả 5 câu đều phải có "passageTitle" riêng và "content" dài, độc lập:
   - Câu văn xuôi/nghị luận/kịch/văn hóa/thông tin: "content" ĐẠT 195–260 chữ (tuyệt đối >= 185 chữ). Riêng câu kịch (Câu 18) phải có "intro" bối cảnh, lời thoại đối đáp kịch tính kèm lời chỉ dẫn sân khấu trong ngoặc đơn và "notes".
   - Câu thơ (Câu 17): ít nhất 3 khổ thơ (mỗi khổ 4 dòng cách nhau \\n\\n).
2. Mỗi câu có:
   - "prompts": đúng 4 yêu cầu cột trái (id=1..4, index=1..4), mỗi prompt có "correctAnswer" thuộc A..F KHÔNG TRÙNG NHAU và "explanationVi" giải thích sắc bén.
   - "options": đủ 6 phương án A, B, C, D, E, F (trong đó 2 phương án nhiễu phải tinh vi, dễ nhầm).
   - "distractors": câu mô tả ngắn chỉ ra 2 phương án nhiễu tinh vi là gì và bẫy nằm ở đâu.
3. Tất cả các trường "source" phải là "".

MẪU PHONG CÁCH & SCHEMA CHUẨN TỪ ĐỀ 001 (3 câu đại diện):
${JSON.stringify(sampleP3, null, 2)}

Hãy trả về JSON dạng object: { "part3": [ ...5 items... ] }.`;
}

function buildPart4Prompt(blueprint, exemplar) {
  const p4 = blueprint.part4;
  return `Hãy tạo đối tượng JSON cho "part4" (Câu 21 — Tự luận Nghị luận xã hội 30 điểm, chế độ chấm gắt) của Đề ${blueprint.examCode}:
- Chủ đề trọng tâm: ${p4.topic}
- Góc tiếp cận: ${p4.angle}
- Yêu cầu phản đề bắt buộc: ${p4.counterArgumentFocus}
- Miền dẫn chứng gợi ý: ${p4.suggestedEvidenceDomain}

YÊU CẦU CHẤT LƯỢNG & SCHEMA BẮT BUỘC:
1. "leadInQuote": 1 câu trích dẫn gợi mở sâu sắc, cô đọng (đặt trong ngoặc kép “...”). "leadInSource": "" (BẮT BUỘC RỖNG).
2. "prompt": Đề bài rõ ràng, chuẩn mực (khoảng 200 chữ), TUYỆT ĐỐI KHÔNG chứa chữ "RUBRIC", "ĐÁP ÁN", hay "Phản đề:" trong "prompt".
3. "maxWords": 200.
4. "rubric": Khớp chính xác 100% cấu trúc của Đề 001:
   - "maxScore": 30, "maxWords": 200, "essayType": "bàn luận vấn đề đa chiều (bắt buộc phản đề)", "counterArgumentRequired": true.
   - "criteria": đúng 4 tiêu chí với maxPoints lần lượt là: 4.5 (c1: form), 4.5 (c2: topic), 15 (c3: content), 6 (c4: creativity). Tổng = 30.
   - Mỗi tiêu chí có đủ "scoringBands" (3–4 mức).
   - Tiêu chí c3 ("content") có "requiredPoints" gồm 4 ý cộng lại đúng 15đ (2 + 5.5 + 3.5 + 4).
   - Đầy đủ "sampleOutlineVi" (3 ý Mở/Thân/Kết), "evidenceExamplesVi" (ít nhất 2 dẫn chứng thực tế cụ thể có tên người/tổ chức/sự kiện/năm rõ ràng), "penaltiesVi" (5 quy tắc trừ điểm gắt), "keyNotesVi", "rawRubricText".

MẪU PHONG CÁCH & SCHEMA CHUẨN TỪ ĐỀ 001:
${JSON.stringify(exemplar.parts.part4[0], null, 2)}

Hãy trả về JSON dạng object: { "part4": [ { ... } ] }.`;
}

function buildRepairPrompt(partName, currentData, errors) {
  return `Dữ liệu phần "${partName}" vừa tạo bị lỗi kiểm định sau:
${errors.map((e, i) => `${i + 1}. ${e}`).join('\n')}

Hãy sửa triệt để TẤT CẢ các lỗi trên trong dữ liệu JSON dưới đây (đặc biệt chú ý mở rộng độ dài ngữ liệu nếu bị thiếu chữ, sửa khớp đáp án/giải thích, giữ nguyên đúng schema và để mọi trường "source"/"leadInSource" là ""):
${JSON.stringify(currentData)}

Trả về JSON dạng object: { "${partName}": ... }.`;
}

// ---------------------------------------------------------------------------
// 8. Cache Helpers & Orchestration
// ---------------------------------------------------------------------------
function getPartialCachePath(examNumber) {
  const pad = String(examNumber).padStart(3, '0');
  return path.join(CACHE_DIR, `exam-${pad}.partial.json`);
}

function loadPartialCache(examNumber) {
  const p = getPartialCachePath(examNumber);
  if (!fs.existsSync(p)) return {};
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return {};
  }
}

function savePartialCache(examNumber, data) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(getPartialCachePath(examNumber), JSON.stringify(data, null, 2), 'utf8');
}

function deletePartialCache(examNumber) {
  const p = getPartialCachePath(examNumber);
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
  }
}

async function generateAndValidatePart({
  partKey,
  blueprint,
  exemplar,
  partial,
  callGeminiJson,
  normalizeFn,
  validateFn,
  buildPromptFn,
}) {
  // Reuse cached part if already valid
  if (partial[partKey]) {
    const normalizedCached = normalizeFn(partial[partKey], blueprint.examNumber);
    const errs = validateFn(normalizedCached, blueprint);
    if (errs.length === 0) {
      console.log(`    [${partKey}] Dùng lại checkpoint hợp lệ từ cache.`);
      return normalizedCached;
    }
  }

  let res = await callGeminiJson({
    systemInstruction: SYSTEM_PROMPT,
    userPrompt: buildPromptFn(blueprint, exemplar),
    temperature: 0.75,
  });

  let normalized = normalizeFn(res?.[partKey] ?? res, blueprint.examNumber);
  let errs = validateFn(normalized, blueprint);

  for (let attempt = 1; attempt <= MAX_PART_REPAIR_ATTEMPTS && errs.length > 0; attempt += 1) {
    console.warn(`    [${partKey}] Chưa đạt kiểm định (${errs.length} lỗi), tự gọi sửa lần ${attempt}/${MAX_PART_REPAIR_ATTEMPTS}:`);
    errs.slice(0, 4).forEach((e) => console.warn(`      - ${e}`));
    res = await callGeminiJson({
      systemInstruction: SYSTEM_PROMPT,
      userPrompt: buildRepairPrompt(partKey, { [partKey]: normalized }, errs),
      temperature: 0.5,
    });
    normalized = normalizeFn(res?.[partKey] ?? res, blueprint.examNumber);
    errs = validateFn(normalized, blueprint);
  }

  if (errs.length > 0) {
    throw new Error(`[${partKey}] Không đạt kiểm định sau ${MAX_PART_REPAIR_ATTEMPTS} lần sửa: ${errs.join(' | ')}`);
  }

  partial[partKey] = normalized;
  savePartialCache(blueprint.examNumber, partial);
  return normalized;
}

function assembleFullExam(blueprint, { part1, part2, part3, part4 }) {
  const pad = blueprint.examCode;
  return cleanSourcesRecursively({
    schemaVersion: '2.0',
    id: `ngu-van-${pad}`,
    subjectId: 'literature',
    subjectSlug: 'ngu-van',
    examNumber: blueprint.examNumber,
    code: `Đề ${pad}`,
    title: `Đề thi V-SAT Ngữ văn ${pad}`,
    duration: '90 phút • 150 điểm',
    durationSeconds: 5400,
    totalQuestions: 21,
    parts: {
      part1,
      part2,
      part3,
      part4,
    },
  });
}

function computeExamMetrics(exam, blueprint, elapsedMs, model) {
  const p1Words = exam.parts.part1
    .filter((q) => q.kind !== 'poem')
    .map((q) => countWords(q.content));
  const p2ProseWords = exam.parts.part2
    .filter((_, idx) => blueprint.part2[idx]?.kind !== 'poem')
    .map((c) => countWords(c.content));
  const p3Words = exam.parts.part3
    .filter((_, idx) => blueprint.part3[idx]?.kind !== 'poem')
    .map((q) => countWords(q.content));

  const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);
  const kyCount = [...blueprint.part1, ...blueprint.part2, ...blueprint.part3].filter((x) => x.isKy).length;
  const rubricSum = exam.parts.part4[0].rubric.criteria.reduce((s, c) => s + Number(c.maxPoints), 0);
  const sourcesClean = hasAllEmptySources(exam);

  return {
    examCode: blueprint.examCode,
    model,
    elapsedSec: (elapsedMs / 1000).toFixed(1),
    p1AvgWords: avg(p1Words),
    p2ProseWords: avg(p2ProseWords),
    p3AvgWords: avg(p3Words),
    kyCount,
    rubricSum,
    sourcesClean,
  };
}

// ---------------------------------------------------------------------------
// 9. Main Entry Point
// ---------------------------------------------------------------------------
async function main() {
  loadEnvFiles();
  const opts = parseCliArgs(process.argv.slice(2));
  const apiKeys = getApiKeys();

  if (apiKeys.length === 0) {
    console.error('[gen-lit] Thiếu GEMINI_API_KEY trong .env.local / .env hoặc biến môi trường.');
    process.exit(1);
  }

  const callGeminiJson = makeGeminiCaller(apiKeys, opts.delay, opts.model);

  if (opts.testApi) {
    console.log(`[test-api] Đang kiểm tra model "${opts.model}" (keys available: ${apiKeys.length})...`);
    const result = await callGeminiJson({
      systemInstruction: 'Trả về đúng 1 JSON object hợp lệ, không markdown.',
      userPrompt: `Trả về JSON dạng {"ok": true, "model": "${opts.model}", "message": "Xin chào V-SAT"}`,
      temperature: 0.1,
    });
    console.log('[test-api] Kết quả JSON sạch (đã lọc part.thought):', JSON.stringify(result));
    return;
  }

  if (!fs.existsSync(EXEMPLAR_PATH)) {
    throw new Error(`Không tìm thấy file mẫu chuẩn: ${EXEMPLAR_PATH}`);
  }
  if (!fs.existsSync(BLUEPRINTS_PATH)) {
    throw new Error(`Không tìm thấy bảng blueprint: ${BLUEPRINTS_PATH}`);
  }

  const exemplar = JSON.parse(fs.readFileSync(EXEMPLAR_PATH, 'utf8'));
  const blueprints = JSON.parse(fs.readFileSync(BLUEPRINTS_PATH, 'utf8'));
  const targetBlueprints = blueprints.filter(
    (b) => b.examNumber >= opts.from && b.examNumber <= opts.to
  );

  console.log(
    `[gen-lit] Bắt đầu sinh ${targetBlueprints.length} đề (${opts.from}..${opts.to}) | Model: ${opts.model} | Keys: ${apiKeys.length} | Delay: ${opts.delay}ms`
  );

  const metricsList = [];

  for (const bp of targetBlueprints) {
    const fileName = `DE_VSAT_NGU_VAN_${bp.examCode}.json`;
    const outPath = path.join(EXAM_DIR, fileName);

    if (!opts.overwrite && fs.existsSync(outPath)) {
      console.log(`[skip] ${fileName} đã tồn tại (dùng --overwrite để ghi đè).`);
      continue;
    }

    const startTime = Date.now();
    console.log(`\n=== Đang xử lí Đề ${bp.examCode} (Ký: ${bp.kyCount}) ===`);
    const partial = loadPartialCache(bp.examNumber);

    try {
      const part1 = await generateAndValidatePart({
        partKey: 'part1',
        blueprint: bp,
        exemplar,
        partial,
        callGeminiJson,
        normalizeFn: normalizePart1,
        validateFn: validatePart1Strict,
        buildPromptFn: buildPart1Prompt,
      });
      console.log(`  [part1] OK (${part1.length} câu Đúng/Sai)`);

      const part2 = await generateAndValidatePart({
        partKey: 'part2',
        blueprint: bp,
        exemplar,
        partial,
        callGeminiJson,
        normalizeFn: normalizePart2,
        validateFn: validatePart2Strict,
        buildPromptFn: buildPart2Prompt,
      });
      console.log(`  [part2] OK (${part2.length} cụm × 3 MCQ)`);

      const part3 = await generateAndValidatePart({
        partKey: 'part3',
        blueprint: bp,
        exemplar,
        partial,
        callGeminiJson,
        normalizeFn: normalizePart3,
        validateFn: validatePart3Strict,
        buildPromptFn: buildPart3Prompt,
      });
      console.log(`  [part3] OK (${part3.length} câu ghép nối)`);

      const part4 = await generateAndValidatePart({
        partKey: 'part4',
        blueprint: bp,
        exemplar,
        partial,
        callGeminiJson,
        normalizeFn: normalizePart4,
        validateFn: validatePart4Strict,
        buildPromptFn: buildPart4Prompt,
      });
      console.log(`  [part4] OK (Câu 21 + Rubric 30đ)`);

      const fullExam = assembleFullExam(bp, { part1, part2, part3, part4 });

      // Global schema & project validator check
      if (!hasAllEmptySources(fullExam)) {
        throw new Error('Phát hiện trường source/leadInSource chưa rỗng "".');
      }
      const report = validateExamRecord(fullExam, { fileName, subjectSlug: 'ngu-van' });
      if (!report.valid || report.warnings.length > 0) {
        const details = [
          ...report.errors.map((e) => `[ERR][${e.rule}] ${e.location}: ${e.message}`),
          ...report.warnings.map((w) => `[WARN][${w.rule}] ${w.location}: ${w.message}`),
        ];
        throw new Error(`validateExamRecord không đạt:\n${details.join('\n')}`);
      }

      fs.writeFileSync(outPath, `${JSON.stringify(fullExam, null, 2)}\n`, 'utf8');
      deletePartialCache(bp.examNumber);

      const m = computeExamMetrics(fullExam, bp, Date.now() - startTime, opts.model);
      metricsList.push(m);
      console.log(
        `  [SAVED] ${fileName} | ${m.elapsedSec}s | P1 avg: ${m.p1AvgWords}w | P2 prose: ${m.p2ProseWords}w | P3 avg: ${m.p3AvgWords}w | Ký: ${m.kyCount} | Rubric: ${m.rubricSum}/30 | Clean sources: ${m.sourcesClean}`
      );
    } catch (err) {
      console.error(`\n[STOP] Lỗi tại Đề ${bp.examCode}: ${err?.message || err}`);
      console.error(`[RESUME] Đã giữ nguyên checkpoint tại .cache/lit-gen/. Chạy tiếp bằng lệnh:`);
      console.error(`  node scripts/generate-literature-exams.mjs --from ${bp.examNumber} --to ${opts.to} --model ${opts.model}${opts.overwrite ? ' --overwrite' : ''} --delay ${opts.delay}`);
      process.exit(1);
    }
  }

  if (metricsList.length > 0) {
    console.log('\n=== BÁO CÁO TỔNG HỢP ===');
    console.table(metricsList);
  }
}

main().catch((err) => {
  console.error('[gen-lit] Fatal:', err?.message || err);
  process.exit(1);
});
