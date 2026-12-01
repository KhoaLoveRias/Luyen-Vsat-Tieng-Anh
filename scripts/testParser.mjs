import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseAnswerKey, parseLiteratureRubric } from './parsers/answerKeyParser.mjs';
import { SUBJECT_PARSERS } from './parsers/index.mjs';
import { extractTextFromPdfFile } from './parsers/pdfTextExtractor.mjs';
import { syncAllExams } from './syncExams.mjs';
import { validateExamRecord } from './validateExams.mjs';
import { computeWordCountAnalysis, formatRubricToText } from '../src/utils/essayGrader.js';
import { normalizeAiGrade } from '../api/grade-essay.js';

function testEnglishPipeAndCorruptedArrow() {
  const sampleText = `
KỲ THI ĐÁNH GIÁ ĐẦU VÀO ĐẠI HỌC TRÊN MÁY TÍNH
PART 1 - Questions 1-7
Messages / Notices / Advertisements\t|\tStatements\t|\tT\t|\tF
Question 1\t|\t1. Metro Line B starts earlier on weekdays than on weekends.
METRO LINE B SERVICE NOTICE\t|\t2. All passengers automatically get a 10% discount at ticket counters.
Metro Line B operates daily from 5:30 a.m. to 11:30 p.m.\t|\t3. On Saturday nights, trains stop running at 11:30 p.m.
Tickets bought online receive a 10% discount.\t|\t4. Express trains run four times an hour during peak periods.
Page 1 of 4

PART 2 - Questions 8-15
Vertical farming allows year-round harvests in controlled environments.
Question 8
1. Vertical farming allows fresh produce to be harvested all year.
2. Traditional farms use less water than vertical farms.
3. Indoor crops are frequently damaged by droughts.
4. City farms shorten supply chains.
Question 10. What does "harvest" mean?
A. Plant seeds
B. Gather crops
C. Sell land
D. Build roofs

PART 3 - Questions 16-20
Question 16. Match each number (1–4) with a suitable letter (A–F).
1. Hardly had she arrived\t|\tA. he would have passed.
2. Had he studied harder,\t|\tB. when the meeting started.
3. It was the manager\t|\tC. who signed the contract.
4. The book, most of which\t|\tD. was written in French, sold well.
\t|\tE. than it rained.
\t|\tF. that she forgot.

PART 4 - Questions 21-25
Technology puts pressure (21) _____ students today. Many devices are made (22) _____ recycled parts, and learners must manage (23) _____ time wisely (24) _____ a great extent while working side (25) _____ side.

ANSWER KEY
PART 1 (Questions 1-7)
Question 1 (METRO LINE B): 1. T | 2. F | 3. F | 4. T
• Ý 1 — TRUE (T): Ngày thường tàu chạy từ 5:30 sáng, sớm hơn cuối tuần (6:30 sáng).
• Ý 2 — FALSE (F): Giảm giá 10% chỉ áp dụng cho vé mua trực tuyến, không phải tại quầy.
• Ý 3 — FALSE (F): Cuối tuần tàu hoạt động đến nửa đêm (12:00), không phải 11:30 tối.
• Ý 4 — TRUE (T): Cứ 15 phút có một chuyến tương đương 4 chuyến mỗi giờ.
PART 2 (Questions 8-15)
Question 8: 1. T | 2. F | 3. F | 4. T
• Ý 1 — TRUE (T): Đoạn văn khẳng định thu hoạch quanh năm.
• Ý 2 — FALSE (F): Nông trại thẳng đứng tiết kiệm nước hơn truyền thống.
• Ý 3 — FALSE (F): Trồng trong nhà giúp bảo vệ cây khỏi hạn hán.
• Ý 4 — TRUE (T): Đặt gần thành phố giúp rút ngắn chuỗi cung ứng.
Question 10 — Đáp án B: "Harvest" có nghĩa là thu hoạch mùa màng ("Gather crops").
PART 3 (Questions 16-20)
Question 16: 1-B | 2-A | 3-C | 4-D
• 1 \u0000 B: Đảo ngữ Hardly had + S + V3 + when + S + V2.
• 2 \u0000 A: Đảo ngữ điều kiện loại 3 Had + S + V3.
• 3 \u0000 C: Câu chẻ nhấn mạnh chủ ngữ người dùng who.
• 4 \u0000 D: Mệnh đề quan hệ không xác định chỉ vật dùng most of which.
PART 4 (Questions 21-25)
Question 21 — Đáp án: on — Collocation cố định "put pressure on".
Question 22 — Đáp án: from — Cấu trúc "be made from + N".
Question 23 — Đáp án: their — Tính từ sở hữu quy chiếu về "learners".
Question 24 — Đáp án: to — Cụm giới từ cố định "to a great extent".
Question 25 — Đáp án: by — Thành ngữ cố định "side by side".
Page 4 of 4
`;

  const parsed = SUBJECT_PARSERS['tieng-anh'](sampleText, {
    fileName: 'DE_VSAT_TIENG_ANH_028.pdf',
    examNumber: 28,
    pdfUrl: '/exams/tieng-anh/DE_VSAT_TIENG_ANH_028.pdf',
  });

  const q1 = parsed.parts.part1[0];
  assert.equal(q1.statements.length, 4);
  assert.deepEqual(
    q1.statements.map((s) => s.correctAnswer),
    ['TRUE', 'FALSE', 'FALSE', 'TRUE']
  );

  for (let i = 0; i < 4; i += 1) {
    const st = q1.statements[i];
    assert.ok(!st.text.includes('|'), `Statement ${i + 1} leaked pipe: ${st.text}`);
    assert.ok(st.explanationVi.length > 10, `Statement ${i + 1} missing explanationVi`);
    assert.ok(!/Ý\s*[234]/.test(st.explanationVi), `Statement ${i + 1} leaked other bullet`);
  }

  // Verify Part 3 corrupted \x00 arrow was fixed and each pair got its own explanation
  const p3 = parsed.parts.part3[0];
  assert.deepEqual(
    p3.prompts.map((p) => p.correctAnswer),
    ['B', 'A', 'C', 'D']
  );
  assert.ok(p3.prompts[0].explanationVi.includes('Hardly'));
  assert.ok(p3.prompts[1].explanationVi.includes('điều kiện loại 3'));
  assert.ok(!p3.prompts[0].explanationVi.includes('1-B | 2-A'));

  const report = validateExamRecord(parsed, {
    fileName: 'DE_VSAT_TIENG_ANH_028.pdf',
    subjectSlug: 'tieng-anh',
  });
  assert.equal(report.valid, true, `Expected valid English exam, got: ${JSON.stringify(report.errors)}`);
  console.log('PASS Test 1: English pipe table + 4-bullet Vietnamese explanations + Part 3 arrow fix');
}

function testScienceSubjectFourParts() {
  const samplePhysics = `
PHẦN I. ĐÚNG / SAI
Câu 1. Một vật dao động điều hòa với phương trình x = 4cos(2πt) (cm).
a) Biên độ dao động của vật là 4 cm.
b) Chu kì dao động của vật là 2 s.
c) Tần số góc của dao động là 2π rad/s.
d) Tại t = 0, vật đang ở vị trí cân bằng.

PHẦN II. TRẮC NGHIỆM 4 LỰA CHỌN
Câu 10. Đơn vị đo cường độ dòng điện trong hệ SI là gì?
A. Vôn (V)
B. Ampe (A)
C. Ôm (Ω)
D. Oát (W)

PHẦN III. GHÉP NỐI CỘT 4×6
Câu 16. Ghép mỗi đại lượng (1–4) với đơn vị phù hợp (A–F).
1. Công cơ học\t|\tA. m/s²
2. Công suất\t|\tB. kg.m/s
3. Động lượng\t|\tC. Jun (J)
4. Gia tốc\t|\tD. Oát (W)
\t|\tE. Niu-tơn (N)
\t|\tF. Héc (Hz)

PHẦN IV. TRẢ LỜI NGẮN
Câu 21. Tính động năng của vật khối lượng 2 kg chuyển động với tốc độ 3 m/s (đơn vị J).

ĐÁP ÁN VÀ GIẢI THÍCH CHI TIẾT
Câu 1: 1. T | 2. F | 3. T | 4. F
• Ý 1 — ĐÚNG (T): Từ phương trình x = 4cos(2πt), biên độ A = 4 cm.
• Ý 2 — SAI (F): Chu kì T = 2π / ω = 1 s, không phải 2 s.
• Ý 3 — ĐÚNG (T): Hệ số trước t là ω = 2π rad/s.
• Ý 4 — SAI (F): Tại t = 0, x = 4 cm nên vật ở biên dương.
Câu 10 — Đáp án B: Trong hệ SI, đơn vị cường độ dòng điện là Ampe (A).
Câu 16: 1-C | 2-D | 3-B | 4-A
• 1 → C: Công cơ học đo bằng Jun (J).
• 2 → D: Công suất đo bằng Oát (W).
• 3 → B: Động lượng có đơn vị kg.m/s.
• 4 → A: Gia tốc có đơn vị m/s².
Câu 21 — Đáp án: 9 — Động năng Wđ = 1/2 * m * v² = 0.5 * 2 * 9 = 9 J.
`;

  const parsed = SUBJECT_PARSERS['vat-li'](samplePhysics, {
    fileName: 'DE_VSAT_VAT_LI_001.pdf',
    examNumber: 1,
    pdfUrl: '/exams/vat-li/DE_VSAT_VAT_LI_001.pdf',
  });

  assert.equal(parsed.subjectId, 'physics');
  assert.equal(parsed.subjectSlug, 'vat-li');
  assert.equal(parsed.parts.part1.length, 1);
  assert.equal(parsed.parts.part2[0].mcq.length, 1);
  assert.equal(parsed.parts.part3.length, 1);
  assert.equal(parsed.parts.part4[0].type, 'short-answer');
  assert.equal(parsed.parts.part4[0].blanks[0].correctAnswer, '9');

  const report = validateExamRecord(parsed, {
    fileName: 'DE_VSAT_VAT_LI_001.pdf',
    subjectSlug: 'vat-li',
  });
  assert.equal(report.valid, true, `Expected valid Physics exam, got: ${JSON.stringify(report.errors)}`);
  console.log('PASS Test 2: Science subject (Vật lí) 4 Parts + Vietnamese explanations');
}

function testLiteratureWithRubric() {
  const sampleLit = `
PHẦN I. ĐỌC HIỂU ĐÚNG / SAI
Câu 01. Đọc đoạn trích: "Tri thức chỉ có giá trị khi gắn liền với lòng nhân ái."
a) Đoạn trích đề cao sự gắn kết giữa tri thức và lòng nhân ái.
b) Tác giả cho rằng tri thức không cần đạo đức.
c) Lòng nhân ái giúp định hướng việc sử dụng tri thức.
d) Đoạn trích thuộc phong cách ngôn ngữ hành chính.

PHẦN II. TRẮC NGHIỆM 4 LỰA CHỌN
Cụm ngữ liệu 1
Đọc văn bản: "Mùa xuân nho nhỏ..."
Câu 10. Hình ảnh "mùa xuân nho nhỏ" biểu tượng cho điều gì?
A. Khát vọng cống hiến khiêm nhường
B. Nỗi buồn chia ly
C. Sự phô trương cá nhân
D. Cảnh sắc mùa đông

Cụm ngữ liệu 2

Đọc đoạn trích sau và trả lời các câu hỏi
từ Câu 13 đến Câu 15:
"Tình yêu thương là sợi dây gắn kết con người."
Câu 13. Thông điệp chính của đoạn trích là gì?
A. Đề cao giá trị của tình yêu thương
B. Phê phán sự vô cảm
C. Ca ngợi thiên nhiên
D. Miêu tả cuộc sống làng quê

PHẦN III. GHÉP NỐI CỘT 4×6
Câu 16. Ghép thao tác lập luận (1–4) với đặc điểm (A–F).
1. Giải thích\t|\tA. Dùng dẫn chứng xác thực
2. Phân tích\t|\tB. Chia tách đối tượng để xem xét
3. Chứng minh\t|\tC. Làm rõ bản chất khái niệm
4. Bác bỏ\t|\tD. Chỉ ra chỗ sai của quan điểm
\t|\tE. Bộc lộ cảm xúc
\t|\tF. Kể chuyện

PHẦN IV. TỰ LUẬN
Câu 21. Viết đoạn văn nghị luận xã hội (khoảng 200 chữ) bàn về sự tử tế.

ĐÁP ÁN & HƯỚNG DẪN GIẢI CHI TIẾT
Câu 01.
a) Đúng — Câu văn khẳng định tri thức cần gắn với lòng nhân ái.
b) Sai — Đoạn trích không phủ nhận vai trò đạo đức mà nhấn mạnh sự kết hợp.
c) Đúng — Lòng nhân ái định hướng cách ứng xử và dùng tri thức.
d) Sai — Đây là văn bản nghị luận, không phải hành chính.
Câu 10 — Đáp án A: Biểu tượng cho ước nguyện cống hiến lặng lẽ, khiêm nhường.
Câu 13 — Đáp án A: Đoạn trích đề cao giá trị của tình yêu thương.
Câu 16: 1-C | 2-B | 3-A | 4-D
• 1 → C: Giải thích là làm rõ bản chất khái niệm.
• 2 → B: Phân tích là chia tách đối tượng để xem xét.
• 3 → A: Chứng minh dùng dẫn chứng xác thực.
• 4 → D: Bác bỏ chỉ ra điểm sai của quan điểm.
IV. RUBRIC CHẤM ĐIỂM TỰ LUẬN (CÂU 21 — Tối đa 30 điểm)
- Dạng đề: ý nghĩa - vai trò
- Trọng tâm bắt buộc (chống lệch dạng): Phân tích giá trị thiết thực của sự tử tế trong đời sống hiện đại; nếu chỉ kể chuyện hoặc liệt kê giải pháp chung chung thì tính là lệch dạng.
- Phản đề: Không bắt buộc
- Giới hạn dung lượng: Tối đa 200 chữ (từ chữ thứ 201 bắt đầu trừ điểm)

1. Hình thức và diễn đạt (4.5đ)
- Yêu cầu: Đảm bảo cấu trúc 01 đoạn văn hoàn chỉnh, dung lượng tối đa 200 chữ, không lỗi chính tả.
- Quy tắc chấm:
  + Tốt (3.5–4.5đ): Đúng 01 đoạn văn liền mạch, 150–200 chữ.
  + Khá (2.0–3.0đ): Đúng 01 đoạn văn nhưng mắc 2–3 lỗi chính tả nhỏ.
  + Chưa đạt (0–1.5đ): Tách nhiều đoạn văn hoặc vượt quá 200 chữ nhiều.

2. Xác định đúng vấn đề nghị luận & đúng dạng đề (4.5đ)
- Yêu cầu: Nêu trúng trọng tâm giá trị của sự tử tế ngay từ câu mở đoạn.
- Quy tắc chấm:
  + Tốt (3.5–4.5đ): Nêu trực tiếp, đúng dạng đề ý nghĩa - vai trò.
  + Khá (2.0–3.0đ): Đúng vấn đề nhưng mở đoạn vòng vo.
  + Lệch dạng / Chưa đạt (0–1.5đ): Sai trọng tâm hoặc lệch dạng.

3. Triển khai vấn đề nghị luận (15đ)
- Các ý bắt buộc của riêng đề này:
  * Giải thích (2.5đ): Sự tử tế là thái độ sống chân thành, sẻ chia vì điều tốt đẹp.
  * Bàn luận & phân tích sâu (6.5đ): Giúp gắn kết con người và lan tỏa niềm tin tích cực.
  * Dẫn chứng thực tế (3.5đ): Nêu 1 dẫn chứng xác thực gắn trực tiếp luận điểm.
  * Liên hệ bản thân & Phản đề (2.5đ): Phản đề: Không bắt buộc (không trừ điểm khi thiếu phản đề); rút ra bài học hành động.
- Quy tắc chấm:
  + Tốt (12.0–15.0đ): Đủ các ý trọng tâm đúng dạng đề, dẫn chứng thuyết phục.
  + Khá (8.0–11.5đ): Đủ khung ý cơ bản nhưng phân tích còn mỏng.
  + Trung bình (4.0–7.5đ): Sơ sài, thiếu dẫn chứng thực tế.
  + Chưa đạt (0–3.5đ): Rời rạc, lạc đề hoặc lệch dạng nặng.

4. Sáng tạo — điểm thưởng (6đ)
- Yêu cầu: Chấm linh hoạt theo 1 hoặc kết hợp các biểu hiện:
  + Diễn đạt giàu hình ảnh, tư duy sắc sảo.
  + Có phản đề hoặc mở rộng vấn đề sâu sắc.
  + Nêu được 2–3 câu giải pháp, tác dụng hoặc hậu quả thiết thực.
- Quy tắc chấm:
  + Tốt (4.5–6.0đ): Có ít nhất 2 yếu tố nổi bật hoặc 1 yếu tố thật sự ấn tượng.
  + Khá (2.5–4.0đ): Có nét diễn đạt sáng hoặc nêu rõ 2–3 câu giải pháp/tác dụng.
  + Chưa đạt (0–2.0đ): Văn viết công thức, rập khuôn.

Dàn ý tham khảo:
- Mở đoạn: Nêu trực tiếp vấn đề sự tử tế.
- Thân đoạn: Giải thích, phân tích ý nghĩa và nêu dẫn chứng.
- Kết đoạn: Bài học nhận thức và hành động.

Gợi ý dẫn chứng tiêu biểu:
- Mô hình tủ bánh mì 0 đồng hỗ trợ người lao động nghèo.
- Tình nguyện viên hỗ trợ đồng bào vùng thiên tai.

Quy tắc trừ điểm bắt buộc:
- Vượt quá 200 chữ (từ chữ thứ 201 trở lên): 201–220 chữ trừ 0.5–1.0đ; 221–250 chữ trừ 1.5–2.0đ; >250 chữ trừ 2.5–3.5đ.
- Tách từ 2 đoạn văn trở lên: Khống chế điểm Hình thức tối đa 1.5/4.5đ.
- Mắc lỗi lệch dạng: Khống chế Xác định vấn đề tối đa 1.5/4.5đ và Triển khai vấn đề tối đa 7.5/15đ.
`;

  const parsed = SUBJECT_PARSERS['ngu-van'](sampleLit, {
    fileName: 'DE_VSAT_NGU_VAN_001.pdf',
    examNumber: 1,
    pdfUrl: '/exams/ngu-van/DE_VSAT_NGU_VAN_001.pdf',
  });

  const essay = parsed.parts.part4[0];
  assert.equal(essay.type, 'essay');
  assert.equal(essay.maxWords, 200);
  assert.ok(parsed.parts.part2[0].paragraphs.length > 0);
  assert.ok(!/^Cụm ngữ liệu/i.test(parsed.parts.part2[0].paragraphs[0]));
  assert.ok(!/^Đọc văn bản/i.test(parsed.parts.part2[0].paragraphs[0]));
  assert.equal(parsed.parts.part2[1].paragraphs.length, 1);
  assert.ok(parsed.parts.part2[1].paragraphs[0].startsWith('"Tình yêu thương'));
  assert.ok(!/Cụm ngữ liệu|Đọc đoạn trích/i.test(parsed.parts.part2[1].paragraphs[0]));
  assert.ok(essay.rubric && typeof essay.rubric === 'object');
  assert.equal(essay.rubric.maxScore, 30);
  assert.equal(essay.rubric.essayType, 'ý nghĩa - vai trò');
  assert.ok(essay.rubric.focusRequirement.includes('sự tử tế'));
  assert.equal(essay.rubric.counterArgumentRequired, false);
  assert.equal(essay.rubric.criteria.length, 4);
  assert.deepEqual(
    essay.rubric.criteria.map((c) => c.maxPoints),
    [4.5, 4.5, 15, 6]
  );
  assert.deepEqual(
    essay.rubric.criteria.map((c) => c.key),
    ['form', 'topic', 'content', 'creativity']
  );
  assert.equal(essay.rubric.criteria[2].requiredPoints.length, 4);
  assert.equal(essay.rubric.criteria[2].scoringBands.length, 4);
  assert.equal(essay.rubric.sampleOutlineVi.length, 3);
  assert.equal(essay.rubric.evidenceExamplesVi.length, 2);
  assert.equal(essay.rubric.penaltiesVi.length, 3);
  assert.ok(essay.rubric.keyNotesVi.includes('200 chữ'));

  const formattedText = formatRubricToText(essay.rubric);
  assert.ok(formattedText.includes('Dạng đề: ý nghĩa - vai trò'));
  assert.ok(formattedText.includes('Phản đề: Không bắt buộc'));
  assert.ok(formattedText.includes('Gợi ý dẫn chứng tiêu biểu:'));

  const report = validateExamRecord(parsed, {
    fileName: 'DE_VSAT_NGU_VAN_001.pdf',
    subjectSlug: 'ngu-van',
  });
  assert.equal(report.valid, true, `Expected valid Literature exam, got: ${JSON.stringify(report.errors)}`);
  assert.equal(report.warnings.length, 0, `Expected 0 warnings, got: ${JSON.stringify(report.warnings)}`);

  // Test "Phản đề: Bắt buộc" parsing
  const requiredCounterRubric = parseLiteratureRubric(`
IV. RUBRIC CHẤM ĐIỂM TỰ LUẬN (CÂU 21 — Tối đa 30 điểm)
- Dạng đề: bàn luận câu nói/câu hỏi
- Trọng tâm bắt buộc (chống lệch dạng): Bàn luận tính hai mặt của vấn đề.
- Phản đề: Bắt buộc
- Giới hạn dung lượng: Tối đa 200 chữ
1. Hình thức (4.5đ): 01 đoạn văn.
2. Vấn đề (4.5đ): Đúng trọng tâm.
3. Triển khai (15đ): Phân tích + phản đề.
4. Sáng tạo (6đ): Linh hoạt.
`);
  assert.equal(requiredCounterRubric.counterArgumentRequired, true);

  console.log('PASS Test 3: Literature exam with AI-ready 30-point Rubric & counter-argument policy');
}

function testWordCountAndAiGradeHardCaps() {
  assert.equal(computeWordCountAnalysis(200).status, 'optimal');
  assert.equal(computeWordCountAnalysis(200).penalty, 0);
  assert.equal(computeWordCountAnalysis(201).status, 'over');
  assert.equal(computeWordCountAnalysis(201).minPenalty, 0.5);
  assert.equal(computeWordCountAnalysis(225).minPenalty, 1.5);
  assert.equal(computeWordCountAnalysis(260).minPenalty, 2.5);

  const capped = normalizeAiGrade(
    {
      criteria: [
        { key: 'form', score: 4.5, comment: 'Ổn' },
        { key: 'topic', score: 4.0, comment: 'Lệch' },
        { key: 'content', score: 13.0, comment: 'Dài' },
        { key: 'creativity', score: 5.0, comment: 'Hay' },
      ],
      offTypeDetected: true,
      offTypeReason: 'Đề hỏi giải pháp nhưng bài viết chỉ nêu ý nghĩa.',
      counterArgumentStatus: 'not_required_absent',
    },
    { wordCount: 225, paragraphCount: 2 }
  );

  // Paragraph >= 2 caps form <= 1.5, offType caps topic <= 1.5 and content <= 7.5
  assert.equal(capped.criteria[0].score, 1.5);
  assert.equal(capped.criteria[1].score, 1.5);
  assert.equal(capped.criteria[2].score, 7.5);
  assert.equal(capped.criteria[3].score, 5.0);
  assert.equal(capped.totalScore, 15.5);
  assert.ok(capped.penaltiesApplied.some((p) => /200 chữ/.test(p)));
  assert.ok(capped.penaltiesApplied.some((p) => /đoạn văn/.test(p)));
  assert.ok(capped.penaltiesApplied.some((p) => /lệch dạng/i.test(p)));
  console.log('PASS Test 8: Word count >200, multi-paragraph (<=1.5đ), and off-type hard caps verified');
}

function testStrictValidatorCatchesDefects() {
  const brokenExam = {
    id: 'tieng-anh-099',
    parts: {
      part1: [
        {
          number: 1,
          text: 'Notice text',
          statements: [
            {
              id: 1,
              index: 1,
              text: 'Statement 1 | 2. F | 3. F | 4. T',
              correctAnswer: 'TRUE',
              explanationVi: 'FALSE (F): Thực tế là sai • Ý 2 — FALSE (F): Dồn ý 2 vào ý 1',
            },
            {
              id: 2,
              index: 2,
              text: 'Statement 2',
              correctAnswer: 'TRUE',
              explanationVi: '',
            },
          ],
        },
      ],
      part2: [],
      part3: [],
      part4: [],
    },
  };

  const report = validateExamRecord(brokenExam, {
    fileName: 'BROKEN_099.pdf',
    subjectSlug: 'tieng-anh',
  });

  assert.equal(report.valid, false);
  const rules = new Set(report.errors.map((e) => e.rule));
  assert.ok(rules.has('MISSING_PART'), 'Should catch missing Parts 2-4');
  assert.ok(rules.has('PIPE_ANSWER_LEAK'), 'Should catch pipe answer leak');
  assert.ok(rules.has('ANSWER_EXPLANATION_MISMATCH'), 'Should catch TRUE vs FALSE contradiction');
  assert.ok(rules.has('MULTI_EXPLANATION_DUMP'), 'Should catch Ý 2 dumped into Ý 1');
  assert.ok(rules.has('MISSING_EXPLANATION_VI'), 'Should catch empty explanationVi');
  console.log('PASS Test 4: Strict validator catches all leakage, mismatches, and missing parts');
}

async function testEmptyWorkspaceSyncAndSingleSourceOfTruth() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsat-sync-test-'));
  try {
    const summary = await syncAllExams({ rootDir: tmpDir, quiet: true, strict: true });
    assert.equal(Object.keys(summary.subjects).length, 8);

    for (const sid of ['math', 'physics', 'chemistry', 'biology', 'english', 'history', 'geography', 'literature']) {
      const jsonPath = path.join(tmpDir, 'public', 'generated', 'exams', `${sid}.json`);
      assert.ok(fs.existsSync(jsonPath), `Missing generated JSON for ${sid}`);
      const payload = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      assert.equal(payload.examCount, 0);
      assert.deepEqual(payload.exams, []);
      assert.equal('practice' in payload, false, 'Must not duplicate practice array in generated JSON');
    }
    console.log('PASS Test 5: Empty 8-subject folders produce clean empty JSONs without crashing');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function testEdgeCaseFormatVariants() {
  const edgeBody = `
ĐÁP ÁN VÀ GIẢI THÍCH CHI TIẾT
Question 7: 1. T | 2. F | 3. T | 4. F
• Ý 1 - TRUE (T):
Elena nhờ Marcus gửi trước điều khoản bồi thường đã sửa.
Ý 2  FALSE (F): Lịch dời dự kiến là chiều Thứ Sáu.
Ý 3 — TRUE (T): Nguyên nhân dời lịch là kiểm toán đột xuất.
• Ý 4- FALSE (F): Sáng Thứ Hai là khung giờ trống duy nhất.
Question 16: 1-D | 2-C | 3-A | 4-B
• 1 D: Giải thích cặp 1 D.
• 2 C: Giải thích cặp 2 C.
3   A: Giải thích cặp 3 A.
- 4 > B: Giải thích cặp 4 B.
Question 24 - Đáp án: on
Cụm tính từ đi với giới từ on.
Question 25 – Đáp án: by - Thành ngữ side by side.
`;

  const parsed = parseAnswerKey(edgeBody, (q) => (q === 7 ? 'tf' : q === 16 ? 'matching' : 'short'));
  assert.deepEqual(parsed.tf[7].answers, { 1: 'TRUE', 2: 'FALSE', 3: 'TRUE', 4: 'FALSE' });
  assert.ok(parsed.tf[7].explanations[1].includes('Elena'));
  assert.ok(parsed.tf[7].explanations[2].includes('chiều Thứ Sáu'));
  assert.ok(parsed.tf[7].explanations[3].includes('kiểm toán'));
  assert.ok(parsed.tf[7].explanations[4].includes('Sáng Thứ Hai'));

  assert.deepEqual(parsed.matching[16].answers, { 1: 'D', 2: 'C', 3: 'A', 4: 'B' });
  assert.equal(parsed.matching[16].pairExplanations[1], 'Giải thích cặp 1 D.');
  assert.equal(parsed.matching[16].pairExplanations[2], 'Giải thích cặp 2 C.');
  assert.equal(parsed.matching[16].pairExplanations[3], 'Giải thích cặp 3 A.');
  assert.equal(parsed.matching[16].pairExplanations[4], 'Giải thích cặp 4 B.');

  assert.equal(parsed.short[24].correctAnswer, 'on');
  assert.equal(parsed.short[24].explanationVi, 'Cụm tính từ đi với giới từ on.');
  assert.equal(parsed.short[25].correctAnswer, 'by');
  assert.equal(parsed.short[25].explanationVi, 'Thành ngữ side by side.');
  console.log('PASS Test 6: Answer key edge-case format variants (missing bullet/dash, dropped arrow, newline after word)');
}

async function testRealEnglishPdfs033To035IfPresent() {
  const dir = path.join(process.cwd(), 'public', 'exams', 'tieng-anh');
  const f33 = path.join(dir, 'DE_VSAT_TIENG_ANH_033.pdf');
  const f34 = path.join(dir, 'DE_VSAT_TIENG_ANH_034.pdf');
  const f35 = path.join(dir, 'DE_VSAT_TIENG_ANH_035.pdf');
  if (!fs.existsSync(f33) || !fs.existsSync(f34) || !fs.existsSync(f35)) {
    console.log('SKIP Test 7: Real PDFs 033-035 not present');
    return;
  }

  const p34 = SUBJECT_PARSERS['tieng-anh'](await extractTextFromPdfFile(f34), {
    fileName: 'DE_VSAT_TIENG_ANH_034.pdf',
    examNumber: 34,
    pdfUrl: '/exams/tieng-anh/DE_VSAT_TIENG_ANH_034.pdf',
  });
  const q7 = p34.parts.part1.find((q) => q.number === 7);
  assert.ok(q7, '034 Q7 missing');
  assert.deepEqual(
    q7.statements.map((s) => s.correctAnswer),
    ['TRUE', 'FALSE', 'TRUE', 'FALSE']
  );
  q7.statements.forEach((s) => {
    assert.ok(s.explanationVi && s.explanationVi.length > 10);
    assert.ok(!/Ý\s*[1-4]/.test(s.explanationVi));
  });
  const p4 = p34.parts.part4[0];
  for (let i = 1; i <= 5; i += 1) {
    assert.ok(p4.text.includes(`{{${i}}}`), `034 Part 4 missing {{${i}}}`);
  }

  for (const [filePath, num, qNums] of [
    [f33, 33, [1, 5, 6]],
    [f35, 35, [1, 6]],
  ]) {
    const parsed = SUBJECT_PARSERS['tieng-anh'](await extractTextFromPdfFile(filePath), {
      fileName: path.basename(filePath),
      examNumber: num,
      pdfUrl: `/exams/tieng-anh/${path.basename(filePath)}`,
    });
    for (const qNum of qNums) {
      const q = parsed.parts.part1.find((it) => it.number === qNum);
      assert.ok(q && q.text.length > 30, `${num} Q${qNum} notice missing`);
      assert.equal(q.statements.length, 4, `${num} Q${qNum} should have 4 statements`);
      q.statements.forEach((s) => {
        assert.ok(s.text.length > 10, `${num} Q${qNum} st ${s.id} empty`);
        assert.ok(!s.text.includes('|'), `${num} Q${qNum} st ${s.id} pipe leak`);
      });
    }
  }
  console.log('PASS Test 7: Real PDFs 033, 034, 035 layout-aware extraction verified');
}

async function main() {
  testEnglishPipeAndCorruptedArrow();
  testScienceSubjectFourParts();
  testLiteratureWithRubric();
  testStrictValidatorCatchesDefects();
  await testEmptyWorkspaceSyncAndSingleSourceOfTruth();
  await testEdgeCaseFormatVariants();
  await testRealEnglishPdfs033To035IfPresent();
  testWordCountAndAiGradeHardCaps();
  console.log('\nALL PARSER & VALIDATOR TESTS PASSED!');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exitCode = 1;
});
