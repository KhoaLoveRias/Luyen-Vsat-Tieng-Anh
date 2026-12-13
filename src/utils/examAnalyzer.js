import { countVietnameseWords } from './essayGrader.js';
import { formatScore } from './mockExam.js';

const ENGLISH_PART3_LABELS = {
  social: 'Giao tiếp xã hội',
  'cause-effect': 'Nguyên nhân – Kết quả',
  'inversion-conditional': 'Đảo ngữ & Câu điều kiện',
  'relative-clause': 'Mệnh đề quan hệ',
  cleft: 'Câu chẻ & Nhấn mạnh',
};

const ENGLISH_MCQ_TYPE_LABELS = {
  vocabulary: 'Từ vựng & Đồng/Trái nghĩa',
  reference: 'Từ quy chiếu (Reference)',
  insertion: 'Điền câu vị trí [I]–[IV]',
  detail: 'Tìm thông tin chi tiết',
  'not-mentioned': 'Thông tin KHÔNG đề cập',
  'paragraph-summary': 'Tóm tắt đoạn văn',
  inference: 'Đọc hiểu suy luận',
  'passage-summary': 'Ý chính toàn bài',
};

const LITERATURE_KIND_LABELS = {
  poem: 'Đọc hiểu Thơ ca',
  prose: 'Đọc hiểu Văn xuôi / Truyện',
  essay: 'Văn bản Nghị luận',
  informational: 'Văn bản Thông tin',
  statement: 'Lí luận & Tri thức Ngữ văn',
  folklore: 'Văn học Dân gian',
};

const SUBJECT_TOPIC_RULES = {
  math: [
    {
      topic: 'Khảo sát hàm số & Ứng dụng đạo hàm',
      re: /đạo hàm|cực trị|đơn điệu|tiệm cận|bảng biến thiên|gtln|gtnn|giá trị lớn nhất|giá trị nhỏ nhất|tối ưu|lợi nhuận|hàm phân thức|hàm bậc ba|hàm số/i,
    },
    {
      topic: 'Nguyên hàm – Tích phân & Ứng dụng',
      re: /nguyên hàm|tích phân|diện tích hình phẳng|thể tích khối tròn xoay|\\int|quãng đường|vận tốc\s*v\(t\)/i,
    },
    {
      topic: 'Hàm số Mũ & Logarit',
      re: /\\log|logarit|hàm mũ|phương trình mũ|bất phương trình mũ|lãi suất|tăng trưởng|lãi kép/i,
    },
    {
      topic: 'Hình học Không gian & Tọa độ Oxyz',
      re: /oxyz|mặt phẳng|mặt cầu|đường thẳng trong không gian|hình chóp|lăng trụ|khoảng cách|góc giữa|vectơ|vector|tọa độ điểm|tứ diện/i,
    },
    {
      topic: 'Xác suất & Thống kê ghép nhóm',
      re: /xác suất|mẫu số liệu|ghép nhóm|phương sai|độ lệch chuẩn|trung vị|tứ phân vị|biến cố|bayes|tổ hợp|chỉnh hợp|hoán vị|nhị thức/i,
    },
    {
      topic: 'Dãy số, Cấp số & Giới hạn',
      re: /dãy số|cấp số cộng|cấp số nhân|giới hạn|\\lim|số hạng tổng quát/i,
    },
    {
      topic: 'Phương trình, Lượng giác & Hình phẳng',
      re: /lượng giác|\\sin|\\cos|\\tan|parabol|elip|đường tròn|bất phương trình|phương trình/i,
    },
  ],
  physics: [
    {
      topic: 'Vật lí nhiệt & Khí lí tưởng',
      re: /nhiệt|nội năng|nhiệt dung|nóng chảy|hóa hơi|khí lí tưởng|đẳng nhiệt|đẳng áp|đẳng tích|áp suất|boltzmann|bóng thám không|túi khí|nhiệt động|mol khí/i,
    },
    {
      topic: 'Vật lí hạt nhân & Phóng xạ',
      re: /hạt nhân|phóng xạ|chu kì bán rã|độ hụt khối|năng lượng liên kết|phân hạch|nhiệt hạch|bức xạ|alpha|beta|gamma|đồng vị|hạt\s*\^/i,
    },
    {
      topic: 'Từ trường & Cảm ứng điện từ',
      re: /từ trường|cảm ứng từ|từ thông|suất điện động cảm ứng|lực từ|lorenxơ|lorentz|xoay chiều|máy biến áp|truyền tải|faraday|lenz|nam châm|ống dây/i,
    },
    {
      topic: 'Dao động & Sóng cơ – Sóng điện từ',
      re: /dao động|con lắc|sóng|giao thoa|sóng dừng|tần số|chu kì|biên độ|li độ|sóng điện từ|vệ tinh|quang phổ|bước sóng/i,
    },
    {
      topic: 'Điện trường & Mạch điện không đổi',
      re: /điện trường|điện tích|tụ điện|cường độ dòng điện|điện trở|định luật ôm|công suất điện|mạch điện|nguồn điện|coulomb/i,
    },
    {
      topic: 'Cơ học & Bảo toàn năng lượng',
      re: /động năng|thế năng|động lượng|công cơ học|chuyển động|gia tốc|lực hấp dẫn|lực đàn hồi|rơi tự do|mômen/i,
    },
  ],
  chemistry: [
    {
      topic: 'Ester – Lipid & Phản ứng xà phòng hóa',
      re: /ester|chất béo|lipid|xà phòng|tristearin|tripalmitin|triolein|thủy phân ester|chỉ số acid/i,
    },
    {
      topic: 'Carbohydrate & Vật liệu Polymer',
      re: /carbohydrate|glucose|fructose|saccharose|tinh bột|cellulose|polymer|polyethylene|pe\b|pvc|tơ|cao su|chất dẻo|trùng hợp|trùng ngưng/i,
    },
    {
      topic: 'Amine – Amino acid – Peptide – Protein',
      re: /amine|amino acid|peptide|protein|enzyme|aniline|glycine|alanine|valine|lysine|glutamic|lưỡng tính/i,
    },
    {
      topic: 'Pin điện hóa & Điện phân',
      re: /pin galvani|điện cực|thế điện cực|điện phân|anode|cathode|ăn mòn|sức điện động|acquy/i,
    },
    {
      topic: 'Kim loại, Kim loại chuyển tiếp & Phức chất',
      re: /kim loại chuyển tiếp|phức chất|cấu hình electron|hợp kim|luyện kim|kim loại kiềm|kiềm thổ|vôi sống|caco3|nhôm|sắt|đồng|heme|hemoglobin|gang|thép/i,
    },
    {
      topic: 'Phổ IR/MS & Đại cương Hữu cơ',
      re: /phổ ir|phổ ms|phổ khối lượng|hồng ngoại|phân tích nguyên tố|đồng phân|danh pháp|alkane|alkene|alcohol|aldehyde|ketone|carboxylic|phenol/i,
    },
    {
      topic: 'Nhiệt hóa học, Cân bằng & Dung dịch pH',
      re: /nhiệt phản ứng|enthalpy|nhiệt hóa học|nhiệt tạo thành|cân bằng hóa học|le chatelier|\bph\b|chuẩn độ|tốc độ phản ứng|acid|base|butane/i,
    },
  ],
  biology: [
    {
      topic: 'Sinh thái học & Môi trường',
      re: /sinh thái|quần xã|hệ sinh thái|tháp năng lượng|bậc dinh dưỡng|hiệu suất sinh thái|chuỗi thức ăn|lưới thức ăn|vật ăn thịt|con mồi|mật độ quần thể|tháp tuổi|nhóm tuổi|ổ sinh thái|diễn thế|chu trình sinh địa hóa|sinh quyển|giới hạn sinh thái|cộng sinh|kí sinh|hội sinh|ức chế.{0,10}cảm nhiễm|tăng trưởng quần thể/i,
    },
    {
      topic: 'Di truyền quần thể & Tiến hóa',
      re: /hardy.?weinberg|cân bằng di truyền|tần số allele|tần số kiểu gene|cấu trúc di truyền|tự thụ phấn|giao phối gần|ngẫu phối|chọn lọc tự nhiên|chọn lọc nhân tạo|phiêu bạt di truyền|dòng gene|tiến hóa|darwin|bằng chứng tiến hóa|cơ quan tương đồng|cơ quan thoái hóa|hình thành loài|cách li sinh sản|cách li địa lí|nhân tố tiến hóa/i,
    },
    {
      topic: 'Quy luật di truyền & Di truyền người',
      re: /phả hệ|mendel|phân li độc lập|tương tác gene|chuỗi chuyển hóa|hoán vị gene|liên kết gene|liên kết giới tính|di truyền ngoài nhân|lai phân tích|phép lai|di truyền người|di truyền y học|bệnh di truyền|cặp vợ chồng|xác suất sinh con|sơ đồ lai|trội không hoàn toàn|đồng trội|nhóm máu/i,
    },
    {
      topic: 'Di truyền phân tử & Biến dị',
      re: /operon lac|điện di|exon|intron|vùng điều hòa|vùng mã hóa|vùng kết thúc|\bdna\b|\brna\b|mrna|trna|rrna|nucleotide|liên kết hydrogen|nhân đôi|phiên mã|dịch mã|mã di truyền|codon|anticodon|đột biến gene|đột biến điểm|đột biến nhiễm sắc thể|đột biến nst|lệch bội|đa bội|công nghệ gene|plasmid|chu kì tế bào|pha g1|pha s|pha g2|nguyên phân|giảm phân/i,
    },
    {
      topic: 'Sinh học cơ thể thực vật & động vật',
      re: /quang hợp|điểm bù|điểm bão hòa|thực vật c3|thực vật c4|thực vật cam|hô hấp tế bào|hô hấp thực vật|hô hấp động vật|trao đổi nước|thoát hơi nước|mạch gỗ|mạch rây|tiêu hóa|tuần hoàn|huyết áp|nhịp tim|chu kì tim|insulin|glucagon|glucose máu|đường huyết|cân bằng nội môi|miễn dịch|kháng nguyên|kháng thể|kháng sinh|vòng vô khuẩn|đĩa thạch|bài tiết|thận|thần kinh|synapse|cảm ứng|sinh trưởng|phytohormone|auxin/i,
    },
  ],
  literature: [
    {
      topic: 'Đọc hiểu Thơ ca & Hình tượng thơ',
      re: /bài thơ|đoạn thơ|thể thơ|lục bát|song thất|vần|nhịp thơ|khổ thơ|nhân vật trữ tình|thi nhân/i,
    },
    {
      topic: 'Đọc hiểu Văn xuôi & Truyện ngắn',
      re: /truyện ngắn|tiểu thuyết|người kể chuyện|điểm nhìn|nhân vật|cốt truyện|chi tiết nghệ thuật|lời thoại|văn xuôi/i,
    },
    {
      topic: 'Văn bản Kịch & Xung đột kịch',
      re: /kịch|bi kịch|hài kịch|lời chỉ dẫn sân khấu|xung đột kịch|màn kịch|độc thoại/i,
    },
    {
      topic: 'Văn bản Nghị luận & Lập luận',
      re: /nghị luận|luận điểm|luận cứ|lập luận|dẫn chứng|thao tác lập luận|bác bỏ|bình luận/i,
    },
    {
      topic: 'Văn bản Thông tin & Dữ liệu thực tế',
      re: /văn bản thông tin|số liệu|biểu đồ|thống kê|thuyết minh|mục đích truyền thông|xâm nhập mặn|khí hậu/i,
    },
    {
      topic: 'Biện pháp tu từ & Phong cách ngôn ngữ',
      re: /biện pháp tu từ|ẩn dụ|hoán dụ|nhân hóa|điệp ngữ|so sánh|nói quá|liệt kê|câu hỏi tu từ|phong cách ngôn ngữ|phương thức biểu đạt/i,
    },
    {
      topic: 'Lí luận & Tri thức Ngữ văn',
      re: /lí luận văn học|chức năng văn học|hình tượng nghệ thuật|phong cách tác giả|tiếp nhận văn học/i,
    },
  ],
  english: [
    {
      topic: 'Thông báo dịch vụ & Quy định (Part 1)',
      re: /guideline|policy|rule|notice|service|regulation|prohibited|forbidden|check-in|laundry|hostel/i,
    },
    {
      topic: 'Lịch trình, Sự kiện & Quảng cáo (Part 1)',
      re: /schedule|event|fair|venue|discount|sale|ticket|registration|workshop|seminar|opening hours/i,
    },
    {
      topic: 'Đọc hiểu học thuật – Từ vựng & Quy chiếu',
      re: /closest in meaning|opposite in meaning|word .* refers to|pronoun|synonym|antonym|vocabulary/i,
    },
    {
      topic: 'Đọc hiểu học thuật – Suy luận & Ý chính',
      re: /inferred|implies|best summarizes|main idea|best title|tone|attitude|inserted|\[I\]|\[II\]/i,
    },
    {
      topic: 'Đọc hiểu học thuật – Thông tin chi tiết',
      re: /according to the passage|not mentioned|which of the following is true|which of the following is not/i,
    },
  ],
};

function classifyEnglishClozeBlank(blank) {
  const combined = `${blank?.focus || ''} ${blank?.correctAnswer || ''} ${blank?.explanationVi || ''}`.toLowerCase();
  if (/giới từ|preposition|\b(in|on|at|for|with|from|to|by|of|into|about|over|under)\b/i.test(combined)) {
    return 'Open Cloze – Giới từ & Cụm từ cố định';
  }
  if (/liên từ|conjunction|however|although|despite|because|while|whereas|therefore|unless|moreover/i.test(combined)) {
    return 'Open Cloze – Liên từ & Từ nối';
  }
  if (/quan hệ|relative|which|who|whom|whose|where|that|determiner|article|\b(the|a|an|this|that|each|every|neither|both)\b/i.test(combined)) {
    return 'Open Cloze – Đại từ quan hệ & Hạn định từ';
  }
  if (/đảo ngữ|bị động|thì|verb|tense|modal|auxiliary|have|has|had|been|being|make|take|do|put/i.test(combined)) {
    return 'Open Cloze – Động từ & Cấu trúc ngữ pháp';
  }
  return 'Open Cloze – Collocation & Ngữ pháp tổng hợp';
}

function classifyQuestionTopic(subjectId, partKey, item, extraText = '') {
  // 1. Explicit structured metadata when informative
  if (item?.topic && typeof item.topic === 'string' && item.topic.trim()) {
    return item.topic.trim();
  }
  if (item?.chapter && typeof item.chapter === 'string' && item.chapter.trim()) {
    return item.chapter.trim();
  }

  if (subjectId === 'english') {
    if (partKey === 'part3' && item?.category && ENGLISH_PART3_LABELS[item.category]) {
      return `Ghép nối – ${ENGLISH_PART3_LABELS[item.category]}`;
    }
    if (partKey === 'part2' && item?.type && ENGLISH_MCQ_TYPE_LABELS[item.type] && item.type !== 'detail') {
      return `Đọc hiểu – ${ENGLISH_MCQ_TYPE_LABELS[item.type]}`;
    }
    if (partKey === 'part4') {
      return classifyEnglishClozeBlank(item);
    }
  }

  if (subjectId === 'literature') {
    if (partKey === 'part1' && item?.kind && LITERATURE_KIND_LABELS[item.kind]) {
      return LITERATURE_KIND_LABELS[item.kind];
    }
    if (partKey === 'part4') {
      const essayType = item?.rubric?.essayType;
      return essayType
        ? `Tự luận NLXH 200 chữ (${essayType})`
        : 'Tự luận NLXH 200 chữ';
    }
  }

  // 2. Keyword rule matching across question text
  const textBlob = [
    item?.title,
    item?.instruction,
    item?.question,
    item?.prompt,
    item?.content,
    item?.text,
    ...(Array.isArray(item?.paragraphs) ? item.paragraphs.slice(0, 2) : []),
    ...(Array.isArray(item?.statements) ? item.statements.map((s) => s.text) : []),
    ...(Array.isArray(item?.prompts) ? item.prompts.map((p) => p.text) : []),
    extraText,
  ]
    .filter(Boolean)
    .join(' ');

  const rules = SUBJECT_TOPIC_RULES[subjectId] || [];
  for (const rule of rules) {
    if (rule.re.test(textBlob)) {
      return rule.topic;
    }
  }

  // 3. Clean subject+part fallback (never empty/undefined)
  const fallbackByPart = {
    part1: subjectId === 'english' ? 'Đọc thông báo ngắn (Part 1)' : 'Kiến thức tổng hợp Đúng/Sai (Phần I)',
    part2: subjectId === 'english' ? 'Đọc hiểu học thuật (Part 2)' : 'Trắc nghiệm vận dụng theo cụm (Phần II)',
    part3: 'Ghép nối kiến thức 4×6 (Phần III)',
    part4:
      subjectId === 'literature'
        ? 'Tự luận NLXH 200 chữ (Phần IV)'
        : subjectId === 'english'
          ? 'Open Cloze – Điền từ đoạn văn (Part 4)'
          : 'Bài toán Trả lời ngắn (Phần IV)',
  };
  return fallbackByPart[partKey] || 'Kiến thức trọng tâm V-SAT';
}

function getTimeAllocationAdvice(subjectId, durationSeconds) {
  const mins = Math.round((durationSeconds || 3600) / 60);
  if (subjectId === 'literature') {
    return `Phân bổ thời gian chuẩn ${mins} phút: Phần I (20–22p) → Phần II (18–20p) → Phần III (12–13p) → Phần IV Viết NLXH 200 chữ (28–30p) → Soát lỗi & kiểm tra số chữ (5–7p).`;
  }
  if (subjectId === 'math' || mins >= 85) {
    return `Phân bổ thời gian chuẩn ${mins} phút: Phần I Đúng/Sai (28–30p) → Phần II Trắc nghiệm cụm (20–22p) → Phần III Ghép cột (14–15p) → Phần IV Trả lời ngắn (18–20p) → Soát lại các câu 3/4 ý & làm tròn số (5–8p).`;
  }
  if (subjectId === 'english') {
    return `Phân bổ thời gian chuẩn ${mins} phút: Part 1 Thông báo (12–14p) → Part 2 Đọc hiểu (20–22p) → Part 3 Nối câu (10–12p) → Part 4 Open Cloze (10p) → Soát chính tả & câu phân vân (4–5p).`;
  }
  if (subjectId === 'biology') {
    return `Phân bổ thời gian chuẩn ${mins} phút: Phần I Đúng/Sai (18–20p) → Phần II Trắc nghiệm cụm (15–16p) → Phần III Ghép nối (10–11p) → Phần IV Trả lời ngắn (10–12p) → Soát xác suất, tỉ lệ & dãy số thứ tự ở Phần IV (3–5p).`;
  }
  return `Phân bổ thời gian chuẩn ${mins} phút: Phần I Đúng/Sai (18–20p) → Phần II Trắc nghiệm cụm (15–16p) → Phần III Ghép nối (10–11p) → Phần IV Trả lời ngắn (10–12p) → Soát đơn vị & làm tròn (3–5p).`;
}

function formatMinutesSec(seconds) {
  const safe = Math.max(0, Math.round(Number(seconds) || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}p${String(s).padStart(2, '0')}s`;
}

/**
 * Deterministic, data-driven performance analyzer for a completed V-SAT subject mock exam.
 * Works across all 6 unlocked subjects (Tiếng Anh, Ngữ văn, Toán học, Vật lí, Hóa học, Sinh học) and always
 * returns concrete, quantified part metrics, topic stats, strengths, weaknesses, and an actionable plan.
 */
export function analyzeSubjectMockPerformance({
  exam,
  answers = {},
  result,
  subjectConfig = null,
  elapsedSeconds = 0,
  durationSeconds = null,
}) {
  const subjectId = exam?.subjectId || subjectConfig?.id || 'english';
  const subjectName = subjectConfig?.name || 'V-SAT';
  const totalDuration =
    Number(durationSeconds) ||
    Number(exam?.durationSeconds) ||
    Number(subjectConfig?.mockDurationSeconds) ||
    3600;
  const safeElapsed = Math.max(1, Math.min(totalDuration, Math.round(Number(elapsedSeconds) || 0)));
  const totalQuestions = exam?.totalQuestions || (subjectId === 'literature' ? 21 : 25);

  const topicBuckets = new Map();
  const addTopicSample = (topic, earned, max, qNum) => {
    const key = topic || 'Kiến thức tổng hợp';
    if (!topicBuckets.has(key)) {
      topicBuckets.set(key, {
        topic: key,
        earned: 0,
        max: 0,
        fullCount: 0,
        totalCount: 0,
        questionNumbers: [],
      });
    }
    const b = topicBuckets.get(key);
    b.earned += earned;
    b.max += max;
    b.totalCount += 1;
    if (max > 0 && earned >= max * 0.99) {
      b.fullCount += 1;
    }
    if (qNum !== undefined && qNum !== null) {
      b.questionNumbers.push(qNum);
    }
  };

  // --- PART 1 Granular Distribution ---
  const part1Items = exam?.part1Items || [];
  const part1Distribution = {
    totalQuestions: part1Items.length,
    full4: 0,
    threeOf4: 0,
    twoOf4: 0,
    oneOrZero: 0,
    unansweredStatements: 0,
    threeOf4Questions: [],
  };

  part1Items.forEach((item, idx) => {
    const qNum = item.number ?? idx + 1;
    const grade = result?.part1Grades?.[idx];
    const correctCount = grade?.correct ?? 0;
    const pts = result?.questionScores?.[qNum] ?? 0;
    const ansMap = answers?.part1?.[idx] || {};
    (item.statements || []).forEach((st) => {
      if (!ansMap[st.id]) part1Distribution.unansweredStatements += 1;
    });

    if (correctCount >= 4) part1Distribution.full4 += 1;
    else if (correctCount === 3) {
      part1Distribution.threeOf4 += 1;
      part1Distribution.threeOf4Questions.push(qNum);
    } else if (correctCount === 2) part1Distribution.twoOf4 += 1;
    else part1Distribution.oneOrZero += 1;

    const topic = classifyQuestionTopic(subjectId, 'part1', item);
    addTopicSample(topic, pts, 6, qNum);
  });

  // --- PART 2 Granular Tracking ---
  let part2Unanswered = 0;
  let part2CorrectCount = 0;
  let part2TotalCount = 0;

  if (Array.isArray(exam?.part2Clusters) && exam.part2Clusters.length > 0) {
    exam.part2Clusters.forEach((cluster, cIdx) => {
      const cAns = answers?.part2Clusters?.[cIdx] || { tf: {}, mcq: {} };
      const clusterTopic = classifyQuestionTopic(subjectId, 'part2', cluster);
      (cluster.tfGroups || []).forEach((grp) => {
        const qNum = grp.number;
        const pts = result?.questionScores?.[qNum] ?? 0;
        part2TotalCount += 1;
        if (pts >= 6) part2CorrectCount += 1;
        const gAns = cAns.tf?.[grp.id] || {};
        if ((grp.statements || []).some((st) => !gAns[st.id])) part2Unanswered += 1;
        addTopicSample(clusterTopic, pts, 6, qNum);
      });
      (cluster.mcq || []).forEach((q) => {
        const qNum = q.number;
        const pts = result?.questionScores?.[qNum] ?? 0;
        part2TotalCount += 1;
        if (pts >= 6) part2CorrectCount += 1;
        if (!cAns.mcq?.[q.id]) part2Unanswered += 1;
        const qTopic = classifyQuestionTopic(subjectId, 'part2', q, cluster.title || '');
        // For science/lit clusters, prefer cluster topic if qTopic fell back to generic
        const finalTopic =
          qTopic.startsWith('Trắc nghiệm vận dụng') ? clusterTopic : qTopic;
        addTopicSample(finalTopic, pts, 6, qNum);
      });
    });
  } else if (exam?.part2Item) {
    const p2 = exam.part2Item;
    const p2Ans = answers?.part2 || { tf: {}, mcq: {} };
    (p2.tfGroups || []).forEach((grp) => {
      const qNum = grp.number;
      const pts = result?.questionScores?.[qNum] ?? 0;
      part2TotalCount += 1;
      if (pts >= 6) part2CorrectCount += 1;
      const gAns = p2Ans.tf?.[grp.id] || {};
      if ((grp.statements || []).some((st) => !gAns[st.id])) part2Unanswered += 1;
      addTopicSample('Đọc hiểu học thuật – Đúng/Sai (Part 2)', pts, 6, qNum);
    });
    (p2.mcq || []).forEach((q) => {
      const qNum = q.number;
      const pts = result?.questionScores?.[qNum] ?? 0;
      part2TotalCount += 1;
      if (pts >= 6) part2CorrectCount += 1;
      if (!p2Ans.mcq?.[q.id]) part2Unanswered += 1;
      const topic = classifyQuestionTopic(subjectId, 'part2', q);
      addTopicSample(topic, pts, 6, qNum);
    });
  }

  // --- PART 3 Granular Tracking ---
  const part3Items = exam?.part3Items || [];
  let part3FullCount = 0;
  let part3WeakTables = 0;
  let part3UnansweredPairs = 0;

  part3Items.forEach((item, idx) => {
    const qNum = item.number ?? 16 + idx;
    const grade = result?.part3Grades?.[idx];
    const pts = result?.questionScores?.[qNum] ?? 0;
    const ansMap = answers?.part3?.[idx] || {};
    (item.prompts || []).forEach((p) => {
      if (!ansMap[p.id]) part3UnansweredPairs += 1;
    });
    if ((grade?.correct ?? 0) >= 4) part3FullCount += 1;
    else if ((grade?.correct ?? 0) <= 2) part3WeakTables += 1;

    const topic = classifyQuestionTopic(subjectId, 'part3', item);
    addTopicSample(topic, pts, 6, qNum);
  });

  // --- PART 4 Granular Tracking ---
  let part4Unanswered = 0;
  let part4Wrong = 0;
  let part4Correct = 0;
  let part4Total = 0;
  let essayMeta = null;

  if (exam?.part4Item?.type === 'essay') {
    const qNum = exam.part4Item.number ?? 21;
    const pts = result?.questionScores?.[qNum] ?? 0;
    const text = answers?.part4?.text || '';
    const wordCount = countVietnameseWords(text);
    const maxWords = exam.part4Item.maxWords || 200;
    part4Total = 1;
    if (wordCount === 0) part4Unanswered = 1;
    else if (pts >= 22.5) part4Correct = 1;
    else part4Wrong = 1;

    essayMeta = {
      wordCount,
      maxWords,
      score: pts,
      maxScore: 30,
      gradingSource: result?.part4Grade?.gradingSource || result?.part4Grade?.mode || 'fallback',
      criteria: Array.isArray(result?.part4Grade?.criteria) ? result.part4Grade.criteria : [],
    };

    const topic = classifyQuestionTopic(subjectId, 'part4', exam.part4Item);
    addTopicSample(topic, pts, 30, qNum);
  } else if (exam?.part4Item) {
    const blanks = exam.part4Item.blanks || [];
    part4Total = blanks.length;
    blanks.forEach((b, idx) => {
      const qNum = b.number ?? 21 + idx;
      const r = result?.part4Grade?.results?.[idx];
      const pts = result?.questionScores?.[qNum] ?? 0;
      const rawAns = answers?.part4?.[b.id];
      const isBlank = typeof rawAns !== 'string' || rawAns.trim().length === 0;
      if (isBlank) part4Unanswered += 1;
      if (r?.isCorrect) part4Correct += 1;
      else part4Wrong += 1;

      const topic = classifyQuestionTopic(subjectId, 'part4', b, exam.part4Item.title || '');
      addTopicSample(topic, pts, 6, qNum);
    });
  }

  // --- Part Breakdown Enrichment ---
  const partBreakdown = (result?.partBreakdown || []).map((p) => {
    const lostPoints = Math.max(0, Math.round((p.maxScore - p.score) * 10) / 10);
    return {
      ...p,
      lostPoints,
    };
  });

  const sortedPartsByPctDesc = [...partBreakdown].sort((a, b) => b.pct - a.pct);
  const sortedPartsByLostDesc = [...partBreakdown].sort((a, b) => b.lostPoints - a.lostPoints);
  const bestPart = sortedPartsByPctDesc[0] || null;
  const worstPart = sortedPartsByLostDesc[0] || null;

  // --- Topic Stats ---
  const topicStats = Array.from(topicBuckets.values())
    .map((b) => {
      const pct = b.max > 0 ? Math.round((b.earned / b.max) * 100) : 0;
      const lostPoints = Math.max(0, Math.round((b.max - b.earned) * 10) / 10);
      return {
        ...b,
        earned: Math.round(b.earned * 10) / 10,
        max: Math.round(b.max * 10) / 10,
        pct,
        lostPoints,
      };
    })
    .sort((a, b) => b.lostPoints - a.lostPoints);

  const strongTopics = topicStats
    .filter((t) => t.pct >= 75)
    .sort((a, b) => b.pct - a.pct || b.earned - a.earned);
  const weakTopics = topicStats
    .filter((t) => t.pct < 60)
    .sort((a, b) => b.lostPoints - a.lostPoints || a.pct - b.pct);

  // --- Speed & Time Pacing Analysis ---
  const timeRatio = totalDuration > 0 ? safeElapsed / totalDuration : 0;
  const secondsPerQuestion = Math.round(safeElapsed / Math.max(1, totalQuestions));
  const overallPct = result?.overallPct ?? 0;
  const p1Part = partBreakdown.find((p) => p.key === 'part1');
  const p2Part = partBreakdown.find((p) => p.key === 'part2');
  const p4Part = partBreakdown.find((p) => p.key === 'part4');

  const isRushedWithErrors = timeRatio < 0.55 && overallPct < 80;
  const isTimePressureTailDrop =
    timeRatio >= 0.88 &&
    p4Part &&
    p1Part &&
    p4Part.pct + 15 < Math.round(((p1Part.pct || 0) + (p2Part?.pct || 0)) / 2);
  const isWellPaced = timeRatio >= 0.55 && timeRatio <= 0.94 && overallPct >= 75;

  // --- Total Correct Questions Count (for headline card) ---
  const totalFullScoreQuestions = Object.entries(result?.questionScores || {}).filter(([qNum, pts]) => {
    const isLitEssay = subjectId === 'literature' && Number(qNum) === 21;
    return isLitEssay ? pts >= 24 : pts >= 6;
  }).length;

  // --- Build Strengths (minimum 2-3 specific, data-backed points) ---
  const strengths = [];
  if (bestPart && bestPart.score > 0) {
    strengths.push(
      `Làm tốt nhất ở ${bestPart.title}: đạt ${formatScore(bestPart.score)}/${bestPart.maxScore} điểm (${bestPart.pct}%), giữ nhịp điểm nền vững cho bài thi.`
    );
  }
  if (strongTopics.length > 0) {
    const topList = strongTopics.slice(0, 3);
    const formatted = topList
      .map(
        (t) =>
          `${t.topic} (${formatScore(t.earned)}/${t.max}đ · ${t.pct}% · Câu ${t.questionNumbers.join(', ')})`
      )
      .join('; ');
    strengths.push(`Nắm chắc ${strongTopics.length} nhóm chuyên đề đạt từ 75% trở lên: ${formatted}.`);
  }
  if (part1Distribution.full4 > 0) {
    strengths.push(
      `Ở Phần I Đúng/Sai, bạn ăn trọn điểm tối đa (4/4 ý = 6đ) ở ${part1Distribution.full4}/${part1Distribution.totalQuestions} câu — tránh được bẫy mất 3 điểm của thang 1/2/3/6đ.`
    );
  }
  if (part3FullCount > 0 && strengths.length < 3) {
    strengths.push(
      `Ở Phần III Ghép nối 4×6, hoàn thành tuyệt đối 4/4 cặp ở ${part3FullCount}/${part3Items.length} bảng ghép.`
    );
  }
  if (isWellPaced && strengths.length < 4) {
    strengths.push(
      `Phân bổ thời gian hợp lý (${formatMinutesSec(safeElapsed)}/${Math.round(totalDuration / 60)}p, trung bình ~${formatMinutesSec(secondsPerQuestion)}/câu) và duy trì độ chính xác ${overallPct}%.`
    );
  }
  if (strengths.length < 2) {
    const secondBest = sortedPartsByPctDesc[1];
    if (secondBest && secondBest.score > 0) {
      strengths.push(
        `Giữ được điểm ở ${secondBest.title} (${formatScore(secondBest.score)}/${secondBest.maxScore}đ — ${secondBest.pct}%), có nền tảng để nâng nhanh lên trên 80%.`
      );
    } else {
      const answeredTotal =
        part1Items.length * 4 -
        part1Distribution.unansweredStatements +
        (part2TotalCount - part2Unanswered) +
        (part3Items.length * 4 - part3UnansweredPairs) +
        (part4Total - part4Unanswered);
      strengths.push(
        `Hoàn thành trọn vẹn quy trình thi thử nghiêm ngặt (${formatMinutesSec(safeElapsed)}, đã xử lý ${Math.max(0, answeredTotal)} ý/câu), tạo bộ dữ liệu lỗi sai rõ ràng để tối ưu điểm số ở đợt tiếp theo.`
      );
    }
  }

  // --- Build Weaknesses (concrete, prioritized, never generic) ---
  const weaknesses = [];
  if (worstPart && worstPart.lostPoints > 0) {
    weaknesses.push(
      `Mất nhiều điểm nhất ở ${worstPart.title}: rụng ${formatScore(worstPart.lostPoints)} điểm trên thang 150 (mới đạt ${formatScore(worstPart.score)}/${worstPart.maxScore}đ · ${worstPart.pct}%).`
    );
  }
  if (weakTopics.length > 0) {
    const topWeak = weakTopics.slice(0, 3);
    const formattedWeak = topWeak
      .map(
        (t) =>
          `${t.topic} (đạt ${formatScore(t.earned)}/${t.max}đ · ${t.pct}%, mất ${formatScore(t.lostPoints)}đ ở Câu ${t.questionNumbers.join(', ')})`
      )
      .join('; ');
    weaknesses.push(`Các chuyên đề/dạng bài dưới 60% cần vá lỗ hổng ngay: ${formattedWeak}.`);
  }
  if (part1Distribution.threeOf4 >= 2) {
    const lostByThreeOf4 = part1Distribution.threeOf4 * 3;
    weaknesses.push(
      `Lỗi hệ thống "sai đúng 1 ý" ở Phần I: có ${part1Distribution.threeOf4}/${part1Distribution.totalQuestions} câu (Câu ${part1Distribution.threeOf4Questions.join(', ')}) đạt 3/4 ý, khiến bạn mất oan ${lostByThreeOf4} điểm vì thang điểm V-SAT tụt thẳng từ 6đ xuống 3đ.`
    );
  } else if (part1Distribution.oneOrZero >= 2) {
    weaknesses.push(
      `Phần I có ${part1Distribution.oneOrZero}/${part1Distribution.totalQuestions} câu chỉ đúng ≤1/4 ý, cho thấy cần củng cố nền tảng lý thuyết cơ bản trước khi luyện tốc độ.`
    );
  }
  if (part4Unanswered > 0) {
    weaknesses.push(
      essayMeta
        ? `Bỏ trống Phần IV Tự luận NLXH 200 chữ (Câu 21), mất trọn 30 điểm trên thang 150.`
        : `Bỏ trống ${part4Unanswered}/${part4Total} câu ở Phần IV (${subjectId === 'english' ? 'Open Cloze' : 'Trả lời ngắn'}), mất trực tiếp ${part4Unanswered * 6} điểm.`
    );
  } else if (essayMeta) {
    if (essayMeta.wordCount > essayMeta.maxWords) {
      weaknesses.push(
        `Bài viết NLXH Phần IV dài ${essayMeta.wordCount} chữ (vượt giới hạn ${essayMeta.maxWords} chữ), dễ bị trừ điểm hình thức.`
      );
    } else if (essayMeta.wordCount < 120) {
      weaknesses.push(
        `Bài viết NLXH Phần IV mới đạt ${essayMeta.wordCount} chữ (quá ngắn so với vùng tối ưu 160–200 chữ), thiếu chiều sâu lập luận và dẫn chứng.`
      );
    }
    const weakestCrit = [...essayMeta.criteria]
      .filter((c) => Number(c.maxPoints) > 0)
      .sort((a, b) => a.points / a.maxPoints - b.points / b.maxPoints)[0];
    if (weakestCrit && weakestCrit.points / weakestCrit.maxPoints < 0.7) {
      weaknesses.push(
        `Trong Câu 21 Tự luận, tiêu chí yếu nhất là "${weakestCrit.name}" (${formatScore(weakestCrit.points)}/${weakestCrit.maxPoints}đ).`
      );
    }
  } else if (part4Wrong >= 2) {
    weaknesses.push(
      `Sai ${part4Wrong}/${part4Total} câu ở Phần IV (${subjectId === 'english' ? 'điền sai từ loại/giới từ hoặc quá 1 từ' : 'nhập sai kết quả số hoặc quy tắc làm tròn'}), mất ${part4Wrong * 6} điểm.`
    );
  }
  if (part3WeakTables >= 2) {
    weaknesses.push(
      `Phần III Ghép nối có ${part3WeakTables}/${part3Items.length} bảng chỉ đúng ≤2/4 cặp, dễ bị cuốn theo 2 phương án nhiễu trong cột A–F.`
    );
  }
  if (isRushedWithErrors) {
    weaknesses.push(
      `Tốc độ nộp bài hơi gấp: mới dùng ${formatMinutesSec(safeElapsed)}/${Math.round(totalDuration / 60)}p (${Math.round(timeRatio * 100)}% quỹ giờ) nhưng vẫn mất ${formatScore((result?.maxScore || 150) - (result?.totalScore || 0))} điểm — cần dành thêm thời gian kiểm tra chéo.`
    );
  } else if (isTimePressureTailDrop) {
    weaknesses.push(
      `Có dấu hiệu hụt thời gian về cuối: dùng ${Math.round(timeRatio * 100)}% quỹ giờ và tỷ lệ đúng Phần IV tụt xuống ${p4Part.pct}% so với Phần I–II.`
    );
  }
  if (weaknesses.length === 0) {
    weaknesses.push(
      `Không có lỗ hổng lớn (tổng điểm ${formatScore(result?.totalScore || 0)}/150 · ${overallPct}%), tuy nhiên vẫn còn thể tối ưu thêm ${formatScore((result?.maxScore || 150) - (result?.totalScore || 0))} điểm bằng cách rà kỹ các câu lẻ chưa trọn điểm.`
    );
  }

  // --- Build Actionable Study Plan (3-4 concrete steps) ---
  const recommendations = [];
  if (weakTopics.length > 0) {
    const focusTopics = weakTopics
      .slice(0, 2)
      .map((t) => `"${t.topic}"`)
      .join(' và ');
    recommendations.push(
      `Ưu tiên số 1 — Vá chuyên đề mất điểm nhiều nhất: ôn lại lý thuyết cốt lõi và làm tối thiểu 10–15 câu Tự luyện tập trung vào ${focusTopics} (mất tổng cộng ${formatScore(weakTopics.slice(0, 2).reduce((s, t) => s + t.lostPoints, 0))} điểm trong đề này).`
    );
  } else if (worstPart && worstPart.lostPoints > 0) {
    recommendations.push(
      `Ưu tiên số 1 — Bứt phá ở ${worstPart.title}: chuyển sang tab Tự luyện riêng phần này để thu hồi ${formatScore(worstPart.lostPoints)} điểm vừa mất.`
    );
  } else {
    recommendations.push(
      `Duy trì phong độ đỉnh cao: tăng cường luyện đề ngẫu nhiên bấm giờ chặt để giữ ổn định trên 135/150 điểm môn ${subjectName}.`
    );
  }

  if (part1Distribution.threeOf4 >= 1) {
    recommendations.push(
      `Chiến thuật chống rụng điểm Phần I Đúng/Sai: với các câu phân vân 1 ý nhỏ (như Câu ${part1Distribution.threeOf4Questions.slice(0, 4).join(', ')}), gạch chân từ khóa phủ định/điều kiện biên và kiểm tra lại riêng từng mệnh đề trước khi chốt để chuyển từ 3đ lên trọn 6đ.`
    );
  } else if (part3WeakTables >= 1) {
    recommendations.push(
      `Chiến thuật Phần III Ghép nối 4×6: đọc lướt toàn bộ 6 lựa chọn A–F, chốt trước 2 cặp chắc chắn 100% để loại trừ 2 phương án nhiễu, tránh ghép nhầm dây chuyền.`
    );
  } else if (essayMeta) {
    recommendations.push(
      `Chiến thuật Phần IV NLXH 200 chữ: lập dàn ý nhanh 3 phút (Giải thích – Bàn luận – Dẫn chứng thực tế – Liên hệ bản thân), viết gọn trong 01 đoạn văn từ 165–195 chữ để tối ưu cả hình thức lẫn nội dung.`
    );
  } else {
    recommendations.push(
      `Chiến thuật Phần IV (${subjectId === 'english' ? 'Open Cloze' : 'Trả lời ngắn'}): ${
        subjectId === 'english'
          ? 'xác định từ loại cần điền (giới từ, liên từ, mạo từ, đại từ quan hệ) từ ngữ cảnh trước–sau chỗ trống và chỉ điền đúng 1 từ.'
          : 'kiểm tra kỹ đơn vị đo, dấu thập phân (dấu chấm/phẩy) và số chữ số làm tròn theo yêu cầu đề trước khi nhập đáp án.'
      }`
    );
  }

  recommendations.push(getTimeAllocationAdvice(subjectId, totalDuration));

  recommendations.push(
    `Bước kế tiếp ngay hôm nay: xem lại toàn bộ lời giải chi tiết các câu sai ngay bên dưới, ghi chú 3 lỗi sai tiêu biểu, sau đó bấm "Vào Tự luyện ${subjectName}" để làm lại đúng các phần còn yếu.`
  );

  return {
    subjectId,
    subjectName,
    totalScore: result?.totalScore ?? 0,
    maxScore: result?.maxScore || 150,
    overallPct,
    totalQuestions,
    totalFullScoreQuestions,
    elapsedSeconds: safeElapsed,
    durationSeconds: totalDuration,
    secondsPerQuestion,
    partBreakdown,
    part1Distribution,
    essayMeta,
    topicStats,
    strongTopics,
    weakTopics,
    strengths,
    weaknesses,
    recommendations,
  };
}
