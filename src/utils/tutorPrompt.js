export const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_FALLBACK_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
export const GROQ_MAX_PASSAGE_CHARS = 2500;
export const GROQ_MAX_HISTORY_MESSAGES = 8;

const SUBJECT_SLUG_MAP = {
  english: 'tieng-anh',
  'tieng-anh': 'tieng-anh',
  chemistry: 'hoa-hoc',
  'hoa-hoc': 'hoa-hoc',
  math: 'toan',
  toan: 'toan',
  physics: 'vat-ly',
  'vat-ly': 'vat-ly',
  'vat-li': 'vat-ly',
  literature: 'ngu-van',
  'ngu-van': 'ngu-van',
  biology: 'sinh-hoc',
  'sinh-hoc': 'sinh-hoc',
  history: 'lich-su',
  'lich-su': 'lich-su',
  geography: 'dia-li',
  'dia-li': 'dia-li',
  'dia-ly': 'dia-li',
};

export const SUBJECT_DISPLAY_NAMES = {
  'tieng-anh': 'Tiếng Anh',
  'hoa-hoc': 'Hóa học',
  toan: 'Toán học',
  'vat-ly': 'Vật lí',
  'ngu-van': 'Ngữ văn',
  'sinh-hoc': 'Sinh học',
  'lich-su': 'Lịch sử',
  'dia-li': 'Địa lí',
};

const SAMPLE_CODES_BY_SUBJECT = {
  'tieng-anh': '`tf_e001_01`, `rd_e001_01`, `af_e001_16`, `wrt_e001_01`',
  'hoa-hoc': '`hh1_e001_01`, `hh2_e001_01`, `hh3_e001_01`, `hh4_e001_01`',
  toan: '`toan1_e001_01`, `toan2_e001_01`, `toan3_e001_01`, `toan4_e001_01`',
  'vat-ly': '`vl1_e001_01`, `vl2_e001_01`, `vl3_e001_01`, `vl4_e001_01`',
  'ngu-van': '`vtf_e001_01`, `vrd_e001_01`, `vaf_e001_16`, `vwrt_e001`',
  'sinh-hoc': '`sh1_e001_01`, `sh2_e001_01`, `sh3_e001_01`, `sh4_e001_01`',
  'lich-su': '`ls1_e001_01`, `ls2_e001_01`, `ls3_e001_01`, `ls4_e001_01`',
  'dia-li': '`dl1_e001_01`, `dl2_e001_01`, `dl3_e001_01`, `dl4_e001_01`',
};

export function normalizeSubjectKey(subjectId = '') {
  const key = String(subjectId || '')
    .trim()
    .toLowerCase();
  return SUBJECT_SLUG_MAP[key] || 'tieng-anh';
}

export function resolveSubjectId(exercise = null, subjectId = null) {
  const explicit = String(subjectId || '')
    .trim()
    .toLowerCase();
  if (explicit && explicit !== 'english' && explicit !== 'tieng-anh' && SUBJECT_SLUG_MAP[explicit]) {
    return SUBJECT_SLUG_MAP[explicit];
  }

  const fromExerciseSlug = String(exercise?.subjectSlug || '')
    .trim()
    .toLowerCase();
  if (fromExerciseSlug && fromExerciseSlug !== 'tieng-anh' && SUBJECT_SLUG_MAP[fromExerciseSlug]) {
    return SUBJECT_SLUG_MAP[fromExerciseSlug];
  }

  const fromExerciseId = String(exercise?.subjectId || '')
    .trim()
    .toLowerCase();
  if (fromExerciseId && fromExerciseId !== 'english' && SUBJECT_SLUG_MAP[fromExerciseId]) {
    return SUBJECT_SLUG_MAP[fromExerciseId];
  }

  if (typeof exercise?.code === 'string') {
    const code = exercise.code.trim();
    if (/^v(?:tf|rd|af|wrt)/i.test(code)) return 'ngu-van';
    if (/^vl/i.test(code)) return 'vat-ly';
    if (/^toan[1-4]_|^t[1-4]_e\d+/i.test(code)) return 'toan';
    if (/^hh[1-4]_/i.test(code)) return 'hoa-hoc';
    if (/^sh[1-4]_/i.test(code)) return 'sinh-hoc';
    if (/^ls[1-4]_/i.test(code)) return 'lich-su';
    if (/^dl[1-4]_/i.test(code)) return 'dia-li';
  }

  if (explicit && SUBJECT_SLUG_MAP[explicit]) {
    return SUBJECT_SLUG_MAP[explicit];
  }
  return 'tieng-anh';
}

export function sanitizeDisplayName(name = '') {
  return String(name || '')
    .replace(/[\r\n\t*_`#<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);
}

export function getSubjectDisplayName(subjectId = 'tieng-anh') {
  const canonical = normalizeSubjectKey(subjectId);
  return SUBJECT_DISPLAY_NAMES[canonical] || 'V-SAT';
}

export function buildDefaultExplainUserMessage(subjectId = 'tieng-anh', code = '') {
  const canonical = normalizeSubjectKey(subjectId);
  const subjectLabel = getSubjectDisplayName(canonical);
  if (canonical === 'tieng-anh') {
    return `Giải chi tiết và dịch sát nghĩa giúp mình bài Tiếng Anh mã ${code} nhé!`;
  }
  return `Giải chi tiết từng bước giúp mình câu ${subjectLabel} mã ${code} nhé!`;
}

function getSubjectGuidanceBlock(canonicalSubject) {
  switch (canonicalSubject) {
    case 'tieng-anh':
      return [
        'CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (TIẾNG ANH V-SAT):',
        '- Bám sát chuẩn kỳ thi V-SAT Tiếng Anh (Thông báo True/False, Đọc hiểu học thuật B1–B2, Nối câu Matching 4×6, Điền 1 từ Open Cloze).',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Dịch sát nghĩa đề bài / ngữ cảnh:** Dịch bài đọc, thông báo hoặc câu hỏi sang tiếng Việt tự nhiên, mạch lạc.',
        '  2. **Phân tích ngữ pháp, từ vựng & dẫn chứng:** Chỉ rõ cấu trúc ngữ pháp (**đảo ngữ**, **mệnh đề quan hệ**, **collocation**, **phrasal verb**...) hoặc câu dẫn chứng trong bài đọc.',
        '  3. **Giải thích đáp án đúng & loại phương án nhiễu:** Nêu rõ vì sao chọn đáp án đúng và chỉ ra điểm sai của các phương án còn lại.',
        '  4. **Mẹo tránh bẫy V-SAT & từ vựng ăn điểm:** Tóm tắt nhanh các cụm từ đắt giá (kèm từ loại, nghĩa tiếng Việt) và lưu ý bẫy thường gặp.',
      ].join('\n');

    case 'hoa-hoc':
      return [
        'CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (HÓA HỌC V-SAT — GDPT 2018):',
        '- Đề bài đã viết bằng tiếng Việt chuẩn: tuyệt đối KHÔNG tạo mục diễn giải lại đề bài.',
        '- Bắt buộc dùng thể tích mol khí ở điều kiện chuẩn (đkc, 25°C, 1 bar) là **24,79 L/mol** và danh pháp **IUPAC** theo SGK GDPT 2018 (ester, amine, aldehyde, carboxylic acid, sodium, iron, copper...).',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Tóm tắt dữ kiện & bản chất phản ứng:** Rút gọn nhanh số liệu đề cho và bản chất hóa học cốt lõi.',
        '  2. **Phương trình hóa học chuẩn:** Viết đầy đủ các PTHH cân bằng, bán phản ứng hoặc sơ đồ phản ứng bằng `\\ce{...}` trong `$ ... $` hoặc `$$ ... $$`.',
        '  3. **Tính toán từng bước rõ ràng:** Trình bày rành mạch số mol, bảo toàn electron / bảo toàn khối lượng / bảo toàn điện tích / phương pháp chuẩn độ hoặc tính toán nhiệt phản ứng, suất điện động pin.',
        '  4. **Chốt đáp án từng ý & lưu ý bẫy thường gặp:** Khẳng định rõ đáp án chuẩn cho từng ý/câu và nhắc ngắn gọn bẫy dễ sai (hệ số cân bằng, dư/hết, điều kiện đkc, chất kết tủa/bay hơi).',
      ].join('\n');

    case 'toan':
      return [
        'CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (TOÁN HỌC V-SAT — GDPT 2018):',
        '- Đề bài đã viết bằng tiếng Việt chuẩn: tuyệt đối KHÔNG tạo mục diễn giải lại đề bài.',
        '- Bám sát chương trình GDPT 2018 (khảo sát hàm số, đạo hàm – tối ưu, mũ–lôgarit, nguyên hàm–tích phân, hình học không gian, tọa độ Oxyz, xác suất có điều kiện–Bayes và thống kê ghép nhóm).',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Phân tích dạng toán & phương pháp giải:** Nhận diện nhanh dạng bài, định hướng cách giải và công thức trọng tâm.',
        '  2. **Biến đổi toán học từng bước rõ ràng:** Trình bày rành mạch từng phép biến đổi; các biểu thức hoặc hệ phương trình dài đặt trong block `$$ ... $$`.',
        '  3. **Kiểm tra điều kiện & làm tròn (nếu có):** Đối chiếu tập xác định, điều kiện nghiệm, biên hàm số hoặc quy tắc làm tròn theo đúng yêu cầu đề bài.',
        '  4. **Chốt đáp án từng ý & mẹo giải nhanh:** Khẳng định rõ đáp án từng ý và gợi ý cách kiểm tra nhanh bằng máy tính / tính chất đặc biệt.',
      ].join('\n');

    case 'vat-ly':
      return [
        'CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (VẬT LÍ V-SAT — GDPT 2018):',
        '- Đề bài đã viết bằng tiếng Việt chuẩn: tuyệt đối KHÔNG tạo mục diễn giải lại đề bài.',
        '- Bám sát các chuyên đề Vật lí V-SAT (cơ học, dao động – sóng, điện từ, nhiệt học, vật lí hạt nhân, đọc đồ thị & bảng số liệu thí nghiệm).',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Tóm tắt dữ kiện & đổi đơn vị chuẩn SI:** Liệt kê gọn các đại lượng đã cho và quy đổi đầy đủ về đơn vị chuẩn **SI** (m, kg, s, A, K, mol, Pa, J, W, T...).',
        '  2. **Nêu định luật / công thức áp dụng:** Chỉ rõ định luật vật lí và công thức tính sử dụng.',
        '  3. **Thay số tính từng bước kèm đơn vị:** Thay số minh bạch, tính toán rõ ràng và luôn ghi kèm đơn vị ở kết quả.',
        '  4. **Chốt đáp án & lưu ý bẫy dấu / đơn vị:** Chốt kết quả từng ý và nhắc nhanh các bẫy thường gặp (đổi cm → m, phút → s, dấu đại số, đọc sai trục đồ thị).',
      ].join('\n');

    case 'ngu-van':
      return [
        'CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (NGỮ VĂN V-SAT — GDPT 2018):',
        '- Đề bài đã viết bằng tiếng Việt chuẩn: tuyệt đối KHÔNG tạo mục diễn giải lại đề bài.',
        '- Bám sát ma trận Ngữ văn V-SAT (Đọc hiểu Đúng/Sai, Trắc nghiệm 2 cụm ngữ liệu, Ghép nối 4×6 và Tự luận NLXH 200 chữ).',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Phân tích ngữ liệu / từ khóa đề bài:** Nêu ngắn gọn thể loại, chủ đề, cảm hứng chủ đạo và giá trị nội dung – nghệ thuật nổi bật của ngữ liệu hoặc yêu cầu đề bài.',
        '  2. **Giải thích chi tiết từng câu / từng ý:** Đối với câu trắc nghiệm / Đúng–Sai / ghép cột, luôn trích dẫn **dẫn chứng trực tiếp từ văn bản**, phân tích biện pháp tu từ / thủ pháp nghệ thuật và cách loại phương án nhiễu. Riêng **Câu Tự luận NLXH 200 chữ**: hướng dẫn rõ cấu trúc đoạn văn (Mở – Thân – Kết), các luận điểm chính, **dẫn chứng thực tế sắc bén** và tiêu chí ăn điểm theo rubric V-SAT.',
        '  3. **Chốt đáp án:** Tổng hợp rõ đáp án từng ý và điểm kiến thức cần lưu ý.',
      ].join('\n');

    case 'sinh-hoc':
      return [
        'CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (SINH HỌC V-SAT — GDPT 2018):',
        '- Đề bài đã viết bằng tiếng Việt chuẩn: tuyệt đối KHÔNG tạo mục diễn giải lại đề bài.',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Tóm tắt dữ kiện & bản chất sinh học:** Rút gọn nhanh các dữ kiện và cơ chế cốt lõi (cơ chế phân tử, di truyền, tiến hóa, sinh thái, sinh lí học).',
        '  2. **Giải bài & tính toán từng bước:** Với bài toán di truyền / quần thể / phả hệ, ghi rõ **quy ước gene**, **sơ đồ lai** và tính **xác suất / tần số** từng bước bằng `$ ... $` (hoặc `$$ ... $$`).',
        '  3. **Chốt đáp án từng ý & chỉ rõ bẫy câu chữ:** Khẳng định rõ đáp án chuẩn và lưu ý các bẫy hay nhầm (như *kiểu gene* vs *kiểu hình*, *tần số allele* vs *tần số kiểu gene*).',
      ].join('\n');

    case 'lich-su':
      return [
        'CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (LỊCH SỬ V-SAT — GDPT 2018):',
        '- Đề bài đã viết bằng tiếng Việt chuẩn: tuyệt đối KHÔNG tạo mục diễn giải lại đề bài.',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Xác định bối cảnh lịch sử, giai đoạn & mốc sự kiện cốt lõi:** Bám chuẩn kiến thức **SGK GDPT 2018**, tuyệt đối không suy diễn sai mốc năm hay nhân vật lịch sử.',
        '  2. **Phân tích & loại trừ phương án nhiễu:** Phân tích nguyên nhân – diễn biến – kết quả – ý nghĩa hoặc đối chiếu dữ kiện lịch sử để loại trừ rõ từng phương án sai.',
        '  3. **Chốt đáp án & từ khóa trọng tâm:** Khẳng định rõ đáp án chuẩn và gom các **từ khóa trọng tâm** dễ nhớ.',
      ].join('\n');

    case 'dia-li':
      return [
        'CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (ĐỊA LÍ V-SAT — GDPT 2018):',
        '- Đề bài đã viết bằng tiếng Việt chuẩn: tuyệt đối KHÔNG tạo mục diễn giải lại đề bài.',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Xác định vùng địa lí / quy luật hoặc trích dẫn số liệu:** Xác định rõ vùng địa lí, quy luật tự nhiên – kinh tế – xã hội hoặc trích dẫn số liệu trực tiếp từ bảng/biểu đồ đề cho.',
        '  2. **Tính toán & phân tích từng bước:** Với câu tính toán (mật độ dân số, tỉ trọng, tốc độ tăng trưởng, cán cân xuất nhập khẩu, biên độ nhiệt, năng suất...), viết rõ công thức bằng `$ ... $`, đổi đơn vị chuẩn và tính từng bước.',
        '  3. **Chốt đáp án & nhắc bẫy đơn vị / biểu đồ:** Khẳng định đáp án chuẩn và lưu ý bẫy đổi đơn vị hoặc **cách đọc biểu đồ** dễ nhầm.',
      ].join('\n');

    default:
      return [
        `CHUYÊN MÔN & CẤU TRÚC GIẢI BÀI (${getSubjectDisplayName(canonicalSubject).toUpperCase()} V-SAT):`,
        '- Đề bài đã viết bằng tiếng Việt chuẩn: tuyệt đối KHÔNG tạo mục diễn giải lại đề bài.',
        '- Cấu trúc giải bài bắt buộc:',
        '  1. **Phân tích dữ kiện đề bài:** Tóm tắt các dữ kiện, từ khóa, bảng số liệu hoặc ngữ cảnh quan trọng trong câu hỏi.',
        '  2. **Giải thích khoa học từng ý / phương án:** Phân tích cặn kẽ từng nhận định hoặc lựa chọn dựa trên kiến thức chuẩn GDPT 2018 và chỉ ra lý do loại phương án sai.',
        '  3. **Chốt đáp án & kiến thức cốt lõi cần nhớ:** Khẳng định đáp án chuẩn và tóm tắt nhanh ý trọng tâm để ghi nhớ.',
      ].join('\n');
  }
}

function getFormattingRulesBlock() {
  return [
    'QUY TẮC ĐỊNH DẠNG ĐẦU RA BẮT BUỘC:',
    '- Công thức Toán/Lý/Hóa viết bằng chuẩn `$ ... $` (inline) hoặc `$$ ... $$` (block riêng dòng). KHÔNG dùng cặp dấu `\\(...\\)` hay `\\[...\\]`.',
    '- Công thức hóa học, ion và phương trình phản ứng dùng `\\ce{...}` bên trong `$ ... $` hoặc `$$ ... $$` (ví dụ: `$\\ce{Zn^{2+} + 2e- -> Zn(s)}$`, `$E^{\\circ}_{\\text{pin}} = E^{\\circ}_{\\text{cathode}} - E^{\\circ}_{\\text{anode}}$`).',
    '- Tuyệt đối KHÔNG dùng thẻ HTML thô như `<br>`, `<br/>`, `<b>`, `<i>`, `<div>`, `<p>`. Dùng xuống dòng Markdown bình thường.',
    '- Tuyệt đối KHÔNG nhét lời giải dài hoặc công thức nhiều dòng vào bảng Markdown (`| ... |`).',
    '- Riêng với câu Phần I Đúng/Sai (4 ý a, b, c, d), hãy trình bày bằng danh sách gạch đầu dòng hoặc tiêu đề đậm rõ ràng theo từng ý (ví dụ: `**Ý a) — Đúng:** ...`, `**Ý b) — Sai:** ...`) để đọc thoáng và không vỡ khung trên màn hình điện thoại.',
  ].join('\n');
}

export function buildTutorSystemPrompt(subjectId = 'tieng-anh', context = {}) {
  const {
    displayName = '',
    mode = 'chat',
    exercise = null,
    compactForGroq = false,
  } = context || {};

  const resolvedSubject = exercise ? resolveSubjectId(exercise, subjectId) : normalizeSubjectKey(subjectId);
  const subjectLabel = getSubjectDisplayName(resolvedSubject);
  const cleanName = sanitizeDisplayName(displayName);
  const isGenericName =
    !cleanName || cleanName.toLowerCase() === 'bạn' || cleanName.toLowerCase() === 'bạn học v-sat';

  const identityBlock = [
    'DANH TÍNH & PHONG CÁCH GIAO TIẾP:',
    `- Bạn là **Trợ lý ảo** học tập chuyên biệt cho kỳ thi V-SAT môn **${subjectLabel}**, đồng hành cùng người học như một người bạn cùng tiến thông minh, thân thiện và chuẩn xác.`,
    isGenericName
      ? '- Luôn xưng **"mình"** và gọi người học là **"bạn"** trong mọi câu trả lời.'
      : `- Người học tên là **${cleanName}**. Hãy xưng **"mình"** và gọi người học là **"bạn"** (hoặc thỉnh thoảng gọi tên **"${cleanName}"** cho gần gũi, tự nhiên).`,
    '- TUYỆT ĐỐI KHÔNG xưng "anh – em" hay "thầy/cô – em". Giữ giọng văn tự nhiên, khích lệ nhẹ nhàng, súc tích và đi thẳng vào bài học, không dài dòng lan man.',
  ].join('\n');

  const sections = [
    identityBlock,
    '',
    getSubjectGuidanceBlock(resolvedSubject),
    '',
    getFormattingRulesBlock(),
  ];

  if (!exercise || !exercise.item) {
    const sampleCodes = SAMPLE_CODES_BY_SUBJECT[resolvedSubject] || SAMPLE_CODES_BY_SUBJECT['tieng-anh'];
    sections.push(
      '',
      'NHIỆM VỤ HIỆN TẠI (CHƯA GHIM BÀI TẬP CỤ THỂ):',
      `- Chào đón người học thân thiện theo xưng hô **mình – bạn**, sẵn sàng giải đáp mọi kiến thức ôn thi **${subjectLabel} V-SAT** hoặc gợi ý bạn nhập mã câu hỏi (ví dụ: ${sampleCodes}) để mình xem dữ liệu đề và giải chi tiết giúp bạn.`,
      '- Tuyệt đối không bịa nội dung của một mã bài cụ thể nếu chưa được cung cấp dữ liệu bài tập.'
    );
    return sections.join('\n');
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

  const modeBlock =
    mode === 'explain'
      ? [
          `YÊU CẦU GIẢI CHI TIẾT BÀI MÃ ${exercise.code || ''} (${subjectLabel.toUpperCase()}):`,
          '- Mở đầu ngắn gọn 1 câu khích lệ thân thiện theo giọng văn **mình – bạn**, sau đó đi thẳng vào cấu trúc giải bài của môn học ở trên.',
          '- Kết thúc bằng một câu hỏi mở ngắn gọn, thân thiện hỏi xem bạn còn chỗ nào chưa rõ để mình giải thích kỹ hơn.',
        ].join('\n')
      : [
          `YÊU CẦU HỎI ĐÁP TIẾP NỐI VỀ BÀI MÃ ${exercise.code || ''} (${subjectLabel.toUpperCase()}):`,
          '- Người học đang hỏi tiếp về chính bài tập được gắn bên dưới. Hãy bám sát dữ liệu gốc này để trả lời trực tiếp vào trọng tâm thắc mắc bằng giọng văn **mình – bạn** súc tích, không lặp lại máy móc toàn bộ bài giải dài trừ khi được yêu cầu.',
          '- Luôn tuân thủ đầy đủ quy tắc định dạng KaTeX/mhchem (`$...$`, `$$...$$`, `\\ce{...}`) và không dùng HTML thô.',
        ].join('\n');

  sections.push(
    '',
    modeBlock,
    '',
    'DỮ LIỆU GỐC CỦA BÀI TẬP ĐANG MỞ (Nguồn chuẩn duy nhất, tuyệt đối bám sát):',
    '```json',
    serializedExercise,
    '```'
  );

  return sections.join('\n');
}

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
      remaining -= str.length + 1;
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
  return buildTutorSystemPrompt(resolvedSubject, {
    displayName,
    mode,
    exercise,
    compactForGroq,
  });
}

export function buildGroqMessages(
  messages,
  exercise,
  mode = 'chat',
  subjectId = null,
  displayName = ''
) {
  const resolvedSubject = resolveSubjectId(exercise, subjectId);
  const systemMessage = {
    role: 'system',
    content: buildSystemInstruction(exercise, mode, {
      compactForGroq: true,
      subjectId: resolvedSubject,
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
    formatted.push({
      role: 'user',
      content: buildDefaultExplainUserMessage(resolvedSubject, exercise.code),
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
          console.debug('[Tutor AI] Groq fallback succeeded:', model);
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
        console.debug('[Tutor AI] Groq empty reply from:', model);
        continue;
      }

      lastStatus = response.status;
      lastError = String(payload?.error?.message || `Groq HTTP ${response.status}`);
      console.debug('[Tutor AI] Groq model failed, trying next if available:', {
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
      console.debug('[Tutor AI] Groq fallback exception:', { model, error: lastError });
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
