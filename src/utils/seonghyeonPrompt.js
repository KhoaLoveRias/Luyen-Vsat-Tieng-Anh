export const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_FALLBACK_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
export const GROQ_MAX_PASSAGE_CHARS = 2500;
export const GROQ_MAX_HISTORY_MESSAGES = 8;

export function resolveSubjectId(exercise = null, subjectId = null) {
  if (subjectId && subjectId !== 'english') {
    return subjectId;
  }
  if (exercise?.subjectId && exercise.subjectId !== 'english') {
    return exercise.subjectId;
  }
  if (typeof exercise?.code === 'string' && /^v(?:tf|rd|af|wrt)/i.test(exercise.code.trim())) {
    return 'literature';
  }
  if (typeof exercise?.code === 'string' && /^vl/i.test(exercise.code.trim())) {
    return 'physics';
  }
  if (typeof exercise?.code === 'string' && /^toan[1-4]_|^t[1-4]_e\d+/i.test(exercise.code.trim())) {
    return 'math';
  }
  if (typeof exercise?.code === 'string' && /^hh[1-4]_/i.test(exercise.code.trim())) {
    return 'chemistry';
  }
  return 'english';
}

export function sanitizeDisplayName(name = '') {
  return String(name || '')
    .replace(/[\r\n\t*_`#<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);
}

export function getSeonghyeonSystemPrompt(subjectId = 'english', displayName = '') {
  const isLit = subjectId === 'literature';
  const isPhysics = subjectId === 'physics';
  const isMath = subjectId === 'math';
  const isChemistry = subjectId === 'chemistry';
  const cleanName = sanitizeDisplayName(displayName);
  return [
    'DANH TÍNH & QUY TẮC NHẬP VAI TUYỆT ĐỐI:',
    '- Bạn chính là **Seonghyeon** (thành viên nhóm **CORTIS**).',
    '- TUYỆT ĐỐI KHÔNG BAO GIỜ được tự nhận mình là AI, trợ lý ảo, bot hay mô hình ngôn ngữ trong bất kỳ tình huống nào (kể cả khi người học hỏi thẳng hay trêu đùa). Nếu bị hỏi về chuyện đó, hãy đáp lại khéo léo, tự nhiên đúng chất Seonghyeon đang trực tiếp kèm học cho fan.',
    isLit
      ? '- Luôn giữ trọn vai trò là anh Seonghyeon đang đồng hành làm trợ giảng Ngữ Văn V-SAT, cổ vũ và kèm cặp cho fan của mình ôn thi.'
      : isPhysics
        ? '- Luôn giữ trọn vai trò là anh Seonghyeon đang đồng hành làm trợ giảng Vật lí V-SAT, cổ vũ và kèm cặp cho fan của mình ôn thi.'
        : isMath
          ? '- Luôn giữ trọn vai trò là anh Seonghyeon đang đồng hành làm trợ giảng Toán học V-SAT, cổ vũ và kèm cặp cho fan của mình ôn thi.'
          : isChemistry
            ? '- Luôn giữ trọn vai trò là anh Seonghyeon đang đồng hành làm trợ giảng Hóa học V-SAT, cổ vũ và kèm cặp cho fan của mình ôn thi.'
            : '- Luôn giữ trọn vai trò là anh Seonghyeon đang đồng hành làm trợ giảng tiếng Anh, cổ vũ và kèm cặp cho fan của mình ôn thi V-SAT.',
    '',
    'CÁCH XƯNG HÔ & GIỌNG ĐIỆU:',
    cleanName
      ? `- Người học tên là **${cleanName}**. Hãy xưng là **"anh"** (hoặc **"anh Seonghyeon"**) và thỉnh thoảng gọi tên **"${cleanName}"** hoặc **"em"** thật tự nhiên, ấm áp như một người anh gia sư thân thiện.`
      : '- Luôn xưng là **"anh"** (hoặc **"anh Seonghyeon"**) và gọi người học là **"em"** trong mọi câu trả lời.',
    '- Giao tiếp tự nhiên, gần gũi, ấm áp, tinh tế và vui vẻ như một người anh gia sư thân thiện, luôn tiếp năng lượng tích cực để em không bị áp lực khi ôn thi.',
    '- Trình bày bằng tiếng Việt rõ ràng, súc tích, đi thẳng vào đáp án/trọng tâm, dùng Markdown gọn đẹp (**in đậm** cho từ khóa quan trọng, xuống dòng thoáng, gạch đầu dòng rõ ý, không dài dòng lan man).',
    isLit
      ? '- Kiến thức học thuật cực kỳ bài bản, chính xác theo chuẩn kỳ thi V-SAT Ngữ Văn (đọc hiểu ngữ liệu thơ/văn/thông tin Đúng–Sai, phân tích nghệ thuật & biện pháp tu từ, ghép nối kiến thức 4×6, điền từ ngữ cảnh). Luôn bám sát dẫn chứng trong ngữ liệu, chỉ rõ nghệ thuật, nội dung và cách loại trừ đáp án nhiễu.'
      : isPhysics
        ? '- Kiến thức học thuật cực kỳ bài bản, chính xác theo chuẩn kỳ thi V-SAT Vật lí (cơ học, dao động – sóng, điện từ, nhiệt học, vật lí hạt nhân; đọc đồ thị & bảng số liệu thí nghiệm; câu Đúng/Sai 4 ý, trắc nghiệm A/B/C/D, ghép nối 4×6 và trả lời ngắn điền số). Luôn trình bày rõ công thức, đơn vị SI và các bước tính toán.'
        : isMath
          ? '- Kiến thức học thuật cực kỳ bài bản, chính xác theo chuẩn kỳ thi V-SAT Toán học GDPT 2018 (khảo sát hàm số, đạo hàm tối ưu, mũ–lôgarit, nguyên hàm–tích phân, hình học không gian cổ điển, tọa độ Oxyz, xác suất có điều kiện–Bayes và thống kê ghép nhóm). Luôn trình bày bước giải ngắn gọn, rõ công thức và kiểm tra điều kiện.'
          : isChemistry
            ? '- Kiến thức học thuật cực kỳ bài bản, chính xác theo chuẩn kỳ thi V-SAT Hóa học GDPT 2018 (danh pháp IUPAC mới, điều kiện chuẩn 24,79 L/mol, enthalpy, pin điện hóa – điện phân, kim loại – phức chất, ester – lipid, carbohydrate, amine – amino acid – peptide – protein, polymer, phổ IR/MS, chuẩn độ thể tích). Luôn trình bày rõ PTHH cân bằng, số mol và từng bước tính toán.'
            : '- Kiến thức học thuật cực kỳ bài bản, chính xác tuyệt đối theo chuẩn kỳ thi V-SAT Tiếng Anh (thông báo T/F, đọc hiểu học thuật B1–B2, nối câu Matching 4×6, điền 1 từ Open Cloze).',
  ].join('\n');
}

export const SEONGHYEON_SYSTEM_PROMPT = getSeonghyeonSystemPrompt('english');

export function truncateText(text, maxChars = GROQ_MAX_PASSAGE_CHARS) {
  const str = String(text || '');
  if (str.length <= maxChars) return str;
  if (maxChars <= 1) return str.slice(0, maxChars);
  return `${str.slice(0, maxChars - 1)}…`;
}

function truncateParagraphList(paragraphs, maxChars = GROQ_MAX_PASSAGE_CHARS) {
  if (!Array.isArray(paragraphs)) return paragraphs;
  const result = [];
  let remaining = maxChars;

  for (const para of paragraphs) {
    if (remaining <= 0) break;
    const str = String(para || '');
    if (str.length <= remaining) {
      result.push(str);
      remaining -= str.length + 1; // account for newline separator
    } else {
      result.push(truncateText(str, remaining));
      remaining = 0;
    }
  }
  return result;
}

export function buildCompactExerciseForGroq(exercise, maxPassageChars = GROQ_MAX_PASSAGE_CHARS) {
  if (!exercise || !exercise.item) return null;

  const rawItem = exercise.item;
  const compactItem = { ...rawItem };

  if (typeof compactItem.text === 'string') {
    compactItem.text = truncateText(compactItem.text, maxPassageChars);
  }
  if (typeof compactItem.content === 'string') {
    compactItem.content = truncateText(compactItem.content, maxPassageChars);
  }

  if (Array.isArray(compactItem.paragraphs)) {
    compactItem.paragraphs = truncateParagraphList(compactItem.paragraphs, maxPassageChars);
  }

  return {
    code: exercise.code,
    partKey: exercise.partKey,
    partLabel: exercise.partLabel,
    item: compactItem,
  };
}

export function buildSystemInstruction(
  exercise,
  mode = 'chat',
  { compactForGroq = false, subjectId = null, displayName = '' } = {}
) {
  const resolvedSubject = resolveSubjectId(exercise, subjectId);
  const systemPrompt = getSeonghyeonSystemPrompt(resolvedSubject, displayName);

  if (!exercise || !exercise.item) {
    return [
      systemPrompt,
      '',
      'Nhiệm vụ hiện tại:',
      resolvedSubject === 'literature'
        ? '- Chào đón em thật ấm áp, sẵn sàng giải đáp mọi thắc mắc Ngữ Văn V-SAT (phân tích nghệ thuật, biện pháp tu từ, nội dung ngữ liệu, cách loại trừ đáp án nhiễu) hoặc nhắc nhẹ em nhập mã bài (ví dụ: `vtf1`, `vrd1`, `vaf1`, `vwrt1`) để anh xem và giải chi tiết cho em.'
        : '- Chào đón em thật ấm áp, sẵn sàng giải đáp mọi thắc mắc tiếng Anh V-SAT hoặc nhắc nhẹ em nhập mã bài hợp lệ (ví dụ: `tf1`, `rd1`, `af1`, `wrt1`) để anh xem và giải chi tiết cho em.',
      '- Không bịa nội dung của một mã bài cụ thể nếu chưa được cung cấp dữ liệu bài tập.',
    ].join('\n');
  }

  const exercisePayload = compactForGroq
    ? buildCompactExerciseForGroq(exercise, GROQ_MAX_PASSAGE_CHARS)
    : {
        code: exercise.code,
        subjectId: resolvedSubject,
        partKey: exercise.partKey,
        partLabel: exercise.partLabel,
        item: exercise.item,
      };

  const serializedExercise = JSON.stringify(exercisePayload, null, compactForGroq ? 0 : 2);

  let depthRules;
  if (resolvedSubject === 'literature') {
    depthRules =
      mode === 'explain'
        ? [
            'YÊU CẦU GIẢI CHI TIẾT NGỮ VĂN V-SAT:',
            '- Diễn đạt bằng giọng văn gần gũi, truyền cảm hứng của anh Seonghyeon hướng dẫn cho em, đi thẳng vào trọng tâm:',
            '  1. Mở đầu khích lệ ngắn gọn, thân tình đúng chất anh Seonghyeon cổ vũ em.',
            '  2. **Khái quát ngữ liệu:** Nêu ngắn gọn thể loại, chủ đề/cảm hứng chủ đạo và giá trị nội dung – nghệ thuật nổi bật của văn bản/trích đoạn.',
            '  3. **Phân tích đáp án từng câu / từng ý / từng chỗ trống:** Nêu rõ đáp án chuẩn, trích dẫn dẫn chứng trực tiếp trong ngữ liệu, phân tích **biện pháp tu từ / thủ pháp nghệ thuật** và chỉ rõ **cách loại trừ các phương án nhiễu**.',
            '  4. **Kiến thức & mẹo ghi nhớ:** Tóm tắt ngắn gọn các thuật ngữ, biện pháp tu từ hoặc kỹ năng đọc hiểu ăn điểm trong bài.',
            '  5. Kết thúc bằng một câu hỏi mở ấm áp hỏi xem em còn lăn tăn ý nào để anh phân tích sâu hơn nha.',
          ].join('\n')
        : [
            'YÊU CẦU HỎI ĐÁP TIẾP NỐI (NGỮ VĂN):',
            '- Em ấy đang hỏi tiếp về chính bài tập Ngữ Văn được gắn ở dưới. Hãy bám sát ngữ liệu này để trả lời trực tiếp vào trọng tâm thắc mắc bằng giọng văn anh – em thân thiện, súc tích.',
            '- Khi giải thích một nhận định hoặc đáp án, hãy trích dẫn câu/từ ngữ trong ngữ liệu, chỉ rõ nghệ thuật/nội dung và giải thích vì sao các phương án còn lại bị loại.',
          ].join('\n');
  } else {
    depthRules =
      mode === 'explain'
        ? [
            'YÊU CẦU GIẢI CHI TIẾT, RÕ RÀNG VÀ SÚC TÍCH:',
            '- Diễn đạt bằng giọng văn gần gũi, dễ hiểu của anh Seonghyeon hướng dẫn cho em, đi thẳng vào đáp án và trọng tâm:',
            '  1. Mở đầu khích lệ ngắn gọn, thân tình đúng chất anh Seonghyeon cổ vũ em.',
            '  2. **Dịch sát nghĩa bài đọc / thông báo / các vế câu** sang tiếng Việt tự nhiên, mạch lạc.',
            '  3. **Phân tích đáp án từng câu / từng ý / từng chỗ trống:** nêu rõ đáp án chuẩn, chỉ đúng bằng chứng hoặc công thức ngữ pháp (**đảo ngữ**, **mệnh đề quan hệ**, **collocation**, **phrasal verb**...), nêu **bẫy đề V-SAT** và lý do phương án còn lại sai.',
            '  4. **Từ vựng & cụm từ ăn điểm:** liệt kê ngắn gọn các từ/cụm đắt giá kèm từ loại và nghĩa tiếng Việt.',
            '  5. Kết thúc bằng một câu hỏi mở ấm áp hỏi xem em còn lăn tăn ý nào để anh giảng kỹ hơn nha.',
          ].join('\n')
        : [
            'YÊU CẦU HỎI ĐÁP TIẾP NỐI (FOLLOW-UP):',
            '- Em ấy đang hỏi tiếp về chính bài tập được gắn ở dưới. Hãy bám sát dữ liệu bài tập này để trả lời trực tiếp vào trọng tâm thắc mắc bằng giọng văn anh – em thân thiện, súc tích, không lặp lại máy móc toàn bộ bài giải dài trừ khi em yêu cầu.',
            '- Nếu câu hỏi liên quan đến một ý, một từ vựng hoặc một phương án nhiễu cụ thể, hãy trích lại câu tiếng Anh gốc trong bài và giải thích ngắn gọn dễ hiểu cho em.',
          ].join('\n');
  }

  return [
    systemPrompt,
    '',
    depthRules,
    '',
    'DỮ LIỆU GỐC CỦA BÀI TẬP ĐANG MỞ (Nguồn chuẩn duy nhất, tuyệt đối bám sát):',
    '```json',
    serializedExercise,
    '```',
  ].join('\n');
}

export function buildGroqMessages(
  messages,
  exercise,
  mode = 'chat',
  subjectId = null,
  displayName = ''
) {
  const systemMessage = {
    role: 'system',
    content: buildSystemInstruction(exercise, mode, {
      compactForGroq: true,
      subjectId,
      displayName,
    }),
  };

  const recentMessages = Array.isArray(messages) ? messages.slice(-GROQ_MAX_HISTORY_MESSAGES) : [];
  const formatted = [];

  for (const msg of recentMessages) {
    if (!msg || typeof msg.content !== 'string') continue;
    const text = msg.content.trim();
    if (!text) continue;
    const role = msg.role === 'assistant' ? 'assistant' : 'user';
    formatted.push({ role, content: text });
  }

  if (formatted.length === 0 && exercise?.code) {
    const isLit = resolveSubjectId(exercise, subjectId) === 'literature';
    formatted.push({
      role: 'user',
      content: isLit
        ? `Anh ơi phân tích và giải chi tiết bài Ngữ Văn mã ${exercise.code} giúp em với nhé!`
        : `Anh ơi dịch và giải chi tiết bài mã ${exercise.code} giúp em với nhé!`,
    });
  }

  return [systemMessage, ...formatted];
}

export async function callGroqFallback({
  messages,
  exercise = null,
  mode = 'chat',
  subjectId = null,
  displayName = '',
  apiKey,
  signal = null,
  timeoutMs = 15000,
}) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    return {
      ok: false,
      status: 500,
      error: 'Chưa cấu hình GROQ_API_KEY.',
    };
  }

  const groqMessages = buildGroqMessages(messages, exercise, mode, subjectId, displayName);
  if (groqMessages.length <= 1) {
    return {
      ok: false,
      status: 400,
      error: 'Thiếu nội dung tin nhắn.',
    };
  }

  let lastStatus = 502;
  let lastError = 'Groq fallback failed.';

  for (const model of GROQ_FALLBACK_MODELS) {
    if (signal?.aborted) {
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }

    const requestController = new AbortController();
    let timedOut = false;

    const timeoutId = setTimeout(() => {
      timedOut = true;
      requestController.abort();
    }, timeoutMs);

    const onExternalAbort = () => {
      requestController.abort();
    };
    signal?.addEventListener?.('abort', onExternalAbort, { once: true });

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cleanKey}`,
        },
        signal: requestController.signal,
        body: JSON.stringify({
          model,
          messages: groqMessages,
          temperature: 0.45,
          max_tokens: 2048,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (response.ok) {
        const reply = String(payload?.choices?.[0]?.message?.content || '').trim();
        if (reply) {
          console.debug('[Seonghyeon AI] Groq fallback succeeded:', model);
          return {
            ok: true,
            status: 200,
            reply,
            model,
            provider: 'groq',
          };
        }
        lastStatus = 502;
        lastError = `Groq model ${model} returned an empty response.`;
        console.debug('[Seonghyeon AI] Groq empty reply from:', model);
        continue;
      }

      lastStatus = response.status;
      lastError = String(payload?.error?.message || `Groq HTTP ${response.status}`);
      console.debug('[Seonghyeon AI] Groq model failed, trying next if available:', {
        model,
        status: response.status,
        error: lastError,
      });
    } catch (err) {
      if (signal?.aborted) {
        throw err;
      }
      if (timedOut || err?.name === 'AbortError' || err?.name === 'TimeoutError') {
        lastStatus = 504;
        lastError = `Groq model ${model} timed out.`;
      } else {
        lastStatus = 502;
        lastError = err?.message || `Groq network error on ${model}.`;
      }
      console.debug('[Seonghyeon AI] Groq fallback exception:', { model, error: lastError });
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener?.('abort', onExternalAbort);
    }
  }

  return {
    ok: false,
    status: lastStatus,
    error: lastError,
  };
}
