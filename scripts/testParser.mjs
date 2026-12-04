import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { normalizeExamJsonRecord } from './examSchema.mjs';
import { syncAllExams } from './syncExams.mjs';
import { validateExamRecord } from './validateExams.mjs';
import {
  computeWordCountAnalysis,
  countVietnameseWords,
  formatRubricToText,
} from '../src/utils/essayGrader.js';
import { normalizeAiGrade } from '../api/grade-essay.js';

function testEnglishJsonSchemaAndValidator() {
  const sampleEnglish = {
    schemaVersion: '2.0',
    id: 'tieng-anh-099',
    subjectId: 'english',
    subjectSlug: 'tieng-anh',
    examNumber: 99,
    code: 'Đề 099',
    title: 'Đề thi V-SAT Tiếng Anh 099',
    durationSeconds: 3600,
    totalQuestions: 25,
    parts: {
      part1: [
        {
          id: 'tieng-anh-099-p1-q1',
          number: 1,
          kind: 'notice',
          title: 'Question 1 (Đề 099)',
          text: 'METRO LINE B SERVICE NOTICE\nMetro Line B operates daily from 5:30 a.m. to 11:30 p.m.',
          statements: [
            { id: 1, index: 1, label: 'a', text: 'Trains start at 5:30 a.m.', correctAnswer: 'TRUE', explanationVi: 'Thông báo ghi từ 5:30 sáng.' },
            { id: 2, index: 2, label: 'b', text: 'Trains stop at 10:00 p.m.', correctAnswer: 'FALSE', explanationVi: 'Tàu chạy đến 11:30 tối.' },
            { id: 3, index: 3, label: 'c', text: 'Service runs daily.', correctAnswer: 'TRUE', explanationVi: 'Từ daily nghĩa là hằng ngày.' },
            { id: 4, index: 4, label: 'd', text: 'Online tickets cost more.', correctAnswer: 'FALSE', explanationVi: 'Không đề cập tăng giá.' },
          ],
        },
      ],
      part2: [
        {
          id: 'tieng-anh-099-p2',
          title: 'Reading Passage',
          paragraphs: ['Vertical farming grows crops indoors in stacked layers.'],
          tfGroups: [],
          mcq: [
            {
              id: 'tieng-anh-099-p2-q10',
              number: 10,
              type: 'detail',
              question: 'Where are crops grown?',
              options: { A: 'Indoors', B: 'At sea', C: 'In deserts', D: 'Underground' },
              correctAnswer: 'A',
              explanationVi: 'Đoạn văn nêu rõ "indoors".',
            },
          ],
        },
      ],
      part3: [
        {
          id: 'tieng-anh-099-p3-q16',
          number: 16,
          category: 'social',
          instruction: 'Match each sentence (1–4) with a suitable response (A–F).',
          prompts: [
            { id: 1, index: 1, text: 'Hardly had she arrived', correctAnswer: 'B', explanationVi: 'Đảo ngữ Hardly... when.' },
            { id: 2, index: 2, text: 'Had he studied harder,', correctAnswer: 'A', explanationVi: 'Đảo ngữ điều kiện loại 3.' },
            { id: 3, index: 3, text: 'It was the manager', correctAnswer: 'C', explanationVi: 'Câu chẻ nhấn mạnh.' },
            { id: 4, index: 4, text: 'The book, most of which', correctAnswer: 'D', explanationVi: 'Mệnh đề quan hệ.' },
          ],
          options: {
            A: 'he would have passed.',
            B: 'when the meeting started.',
            C: 'who signed the contract.',
            D: 'was written in French, sold well.',
            E: 'than it rained.',
            F: 'that she forgot.',
          },
        },
      ],
      part4: [
        {
          id: 'tieng-anh-099-p4',
          type: 'cloze',
          title: 'Open Cloze',
          text: 'Technology puts pressure {{1}} students today.',
          blanks: [
            { id: 1, index: 1, number: 21, correctAnswer: 'on', accept: ['on'], focus: 'Preposition', explanationVi: 'Collocation "put pressure on".' },
          ],
        },
      ],
    },
  };

  const report = validateExamRecord(sampleEnglish, {
    fileName: 'DE_VSAT_TIENG_ANH_099.json',
    subjectSlug: 'tieng-anh',
  });
  assert.equal(report.valid, true, `Expected valid English JSON, got: ${JSON.stringify(report.errors)}`);
  console.log('PASS Test 1: English JSON schema & strict validator');
}

function testScienceJsonWithMediaAndShortAnswer() {
  const samplePhysics = {
    schemaVersion: '2.0',
    id: 'vat-li-001',
    subjectId: 'physics',
    subjectSlug: 'vat-li',
    title: 'Đề thi V-SAT Vật lí 001',
    parts: {
      part1: [
        {
          id: 'vat-li-001-p1-q1',
          number: 1,
          kind: 'problem',
          title: 'Câu 01',
          text: 'Một vật dao động điều hòa với phương trình $x = 4\\cos(2\\pi t)$ (cm).',
          latex: 'x = 4\\cos(2\\pi t)\\text{ (cm)}',
          images: [{ url: '/exams/vat-li/assets/hinh-01.png', caption: 'Đồ thị li độ' }],
          notes: 'Lấy $\\pi^2 \\approx 10$.',
          statements: [
            { id: 1, index: 1, label: 'a', text: 'Biên độ dao động của vật là 4 cm.', correctAnswer: 'TRUE', explanationVi: 'A = 4 cm.' },
            { id: 2, index: 2, label: 'b', text: 'Chu kì dao động là 2 s.', correctAnswer: 'FALSE', explanationVi: 'T = 2π/ω = 1 s.' },
            { id: 3, index: 3, label: 'c', text: 'Tần số góc là 2π rad/s.', correctAnswer: 'TRUE', explanationVi: 'ω = 2π rad/s.' },
            { id: 4, index: 4, label: 'd', text: 'Tại t = 0 vật ở vị trí cân bằng.', correctAnswer: 'FALSE', explanationVi: 'Tại t = 0, x = 4 cm.' },
          ],
        },
      ],
      part2: [
        {
          id: 'vat-li-001-p2',
          title: 'Phần II',
          paragraphs: [],
          mcq: [
            {
              id: 'vat-li-001-p2-q10',
              number: 10,
              type: 'detail',
              question: 'Đơn vị đo cường độ dòng điện trong hệ SI là gì?',
              options: { A: 'Vôn (V)', B: 'Ampe (A)', C: 'Ôm (Ω)', D: 'Oát (W)' },
              correctAnswer: 'B',
              explanationVi: 'Đơn vị là Ampe (A).',
            },
          ],
        },
      ],
      part3: [
        {
          id: 'vat-li-001-p3-q16',
          number: 16,
          category: 'reading-match',
          instruction: 'Ghép đại lượng (1–4) với đơn vị (A–F).',
          prompts: [
            { id: 1, index: 1, text: 'Công cơ học', correctAnswer: 'C', explanationVi: 'Jun (J).' },
            { id: 2, index: 2, text: 'Công suất', correctAnswer: 'D', explanationVi: 'Oát (W).' },
            { id: 3, index: 3, text: 'Động lượng', correctAnswer: 'B', explanationVi: 'kg.m/s.' },
            { id: 4, index: 4, text: 'Gia tốc', correctAnswer: 'A', explanationVi: 'm/s².' },
          ],
          options: { A: 'm/s²', B: 'kg.m/s', C: 'Jun (J)', D: 'Oát (W)', E: 'Niu-tơn (N)', F: 'Héc (Hz)' },
        },
      ],
      part4: [
        {
          id: 'vat-li-001-p4',
          type: 'short-answer',
          blanks: [
            {
              id: 1,
              index: 1,
              number: 21,
              prompt: 'Tính động năng vật 2 kg chuyển động tốc độ 3 m/s (J).',
              correctAnswer: '9',
              accept: ['9', '9.0'],
              unit: 'J',
              explanationVi: 'Wđ = 0.5 * 2 * 9 = 9 J.',
            },
          ],
        },
      ],
    },
  };

  const report = validateExamRecord(samplePhysics, {
    fileName: 'DE_VSAT_VAT_LI_001.json',
    subjectSlug: 'vat-li',
  });
  assert.equal(report.valid, true, `Expected valid Physics JSON, got: ${JSON.stringify(report.errors)}`);
  console.log('PASS Test 2: Science JSON (Vật lí) with latex, images, notes & short-answer');
}

function testLiteratureMatrixExtensionsAndRubric() {
  const sampleLit = {
    schemaVersion: '2.0',
    id: 'ngu-van-099',
    subjectId: 'literature',
    subjectSlug: 'ngu-van',
    title: 'Đề thi V-SAT Ngữ văn 099',
    parts: {
      part1: [
        {
          id: 'ngu-van-099-p1-q1',
          number: 1,
          kind: 'poem',
          title: 'Câu 01',
          text: 'Đọc đoạn thơ sau:\nSóng bắt đầu từ gió\nGió bắt đầu từ đâu?\nEm cũng không biết nữa\nKhi nào ta yêu nhau.',
          notes: 'Trích Sóng (1967) - Xuân Quỳnh.',
          source: 'Xuân Quỳnh',
          statements: [
            { id: 1, index: 1, label: 'a', text: 'Thể thơ năm chữ.', correctAnswer: 'TRUE', explanationVi: 'Mỗi dòng có 5 tiếng.' },
            { id: 2, index: 2, label: 'b', text: 'Có câu hỏi tu từ.', correctAnswer: 'TRUE', explanationVi: 'Câu hỏi "Gió bắt đầu từ đâu?".' },
            { id: 3, index: 3, label: 'c', text: 'Thuộc phong cách hành chính.', correctAnswer: 'FALSE', explanationVi: 'Phong cách nghệ thuật.' },
            { id: 4, index: 4, label: 'd', text: 'Viết theo thể lục bát.', correctAnswer: 'FALSE', explanationVi: 'Thơ 5 chữ, không phải lục bát.' },
          ],
        },
        {
          id: 'ngu-van-099-p1-q2',
          number: 2,
          kind: 'statement',
          title: 'Câu 02',
          text: 'Lí luận văn học: Văn học phản ánh đời sống qua hình tượng nghệ thuật.',
          statements: [
            { id: 1, index: 1, label: 'a', text: 'Hình tượng là phương thức phản ánh đặc thù.', correctAnswer: 'TRUE', explanationVi: 'Đúng bản chất nghệ thuật.' },
            { id: 2, index: 2, label: 'b', text: 'Văn học sao chép máy móc thực tại.', correctAnswer: 'FALSE', explanationVi: 'Có sự sáng tạo của nghệ sĩ.' },
            { id: 3, index: 3, label: 'c', text: 'Ngôn từ là chất liệu của văn học.', correctAnswer: 'TRUE', explanationVi: 'Văn học là nghệ thuật ngôn từ.' },
            { id: 4, index: 4, label: 'd', text: 'Không gắn với tư tưởng tác giả.', correctAnswer: 'FALSE', explanationVi: 'Luôn gửi gắm tư tưởng.' },
          ],
        },
      ],
      part2: [
        {
          id: 'ngu-van-099-p2-c1',
          title: 'Cụm 1',
          paragraphs: ['Đoạn 1 văn bản.\n\nĐoạn 2 văn bản.'],
          notes: ['Chú thích 1: ...'],
          mcq: [
            {
              id: 'ngu-van-099-p2-q10',
              number: 10,
              type: 'detail',
              question: 'Đọc thêm trích đoạn so sánh:\n"Văn học là nhân học."\nĐiểm tương đồng là gì?',
              options: { A: 'Đề cao con người', B: 'Tả cảnh thuần túy', C: 'Phủ nhận thực tại', D: 'Lối viết báo chí' },
              correctAnswer: 'A',
              explanationVi: 'Cả hai cùng hướng về con người.',
            },
          ],
        },
      ],
      part3: [
        {
          id: 'ngu-van-099-p3-q16',
          number: 16,
          category: 'reading-match',
          instruction: 'Đọc đoạn thơ và ghép các câu thơ (1–4) với biện pháp tu từ (A–F).',
          passageTitle: 'Bài thơ mẫu',
          passage: 'Dòng thơ 1\nDòng thơ 2\nDòng thơ 3\nDòng thơ 4',
          notes: 'Chú thích ngữ liệu Part 3.',
          prompts: [
            { id: 1, index: 1, text: 'Dòng 1', correctAnswer: 'A', explanationVi: 'Ẩn dụ.' },
            { id: 2, index: 2, text: 'Dòng 2', correctAnswer: 'B', explanationVi: 'Hoán dụ.' },
            { id: 3, index: 3, text: 'Dòng 3', correctAnswer: 'C', explanationVi: 'Nhân hóa.' },
            { id: 4, index: 4, text: 'Dòng 4', correctAnswer: 'D', explanationVi: 'Điệp ngữ.' },
          ],
          options: { A: 'Ẩn dụ', B: 'Hoán dụ', C: 'Nhân hóa', D: 'Điệp ngữ', E: 'Nói quá', F: 'Chơi chữ' },
        },
      ],
      part4: [
        {
          id: 'ngu-van-099-p4-q21',
          number: 21,
          type: 'essay',
          leadInQuote: '"Tử tế là ngôn ngữ mà người điếc có thể nghe và người mù có thể thấy."',
          leadInSource: 'Mark Twain',
          prompt: 'Viết đoạn văn nghị luận xã hội (khoảng 200 chữ) bàn về ý nghĩa của sự tử tế.',
          maxWords: 200,
          rubric: {
            maxScore: 30,
            maxWords: 200,
            essayType: 'ý nghĩa - vai trò',
            focusRequirement: 'Phân tích giá trị thiết thực của sự tử tế.',
            counterArgumentRequired: false,
            criteria: [
              { key: 'form', name: 'Hình thức và diễn đạt', maxPoints: 4.5 },
              { key: 'topic', name: 'Xác định đúng vấn đề', maxPoints: 4.5 },
              { key: 'content', name: 'Triển khai vấn đề', maxPoints: 15, requiredPoints: ['Giải thích', 'Bàn luận', 'Dẫn chứng', 'Liên hệ'] },
              { key: 'creativity', name: 'Sáng tạo', maxPoints: 6 },
            ],
            sampleOutlineVi: ['Mở đoạn', 'Thân đoạn', 'Kết đoạn'],
            evidenceExamplesVi: ['Tủ bánh mì 0 đồng'],
            penaltiesVi: ['Vượt 200 chữ trừ điểm'],
          },
        },
      ],
    },
  };

  const report = validateExamRecord(sampleLit, {
    fileName: 'DE_VSAT_NGU_VAN_099.json',
    subjectSlug: 'ngu-van',
  });
  assert.equal(report.valid, true, `Expected valid Literature JSON, got: ${JSON.stringify(report.errors)}`);
  assert.equal(report.warnings.length, 0);

  const formattedText = formatRubricToText(sampleLit.parts.part4[0].rubric);
  assert.ok(formattedText.includes('Dạng đề: ý nghĩa - vai trò'));
  assert.ok(formattedText.includes('Phản đề: Không bắt buộc'));

  console.log('PASS Test 3: Literature JSON matrix extensions (poem \\n, notes, Part 3 passage, Part 4 leadInQuote + 30pt rubric)');
}

function testStrictValidatorCatchesDefects() {
  const brokenExam = {
    id: '',
    title: '',
    subjectSlug: 'toan',
    parts: {
      part1: [
        {
          id: 'dup-q',
          number: 1,
          text: 'Notice text | 2. F',
          statements: [
            {
              id: 1,
              index: 1,
              text: 'Statement 1 | 2. F | 3. F | 4. T',
              correctAnswer: 'TRUE',
              explanationVi: 'FALSE (F): Thực tế là sai • Ý 2 — FALSE (F): Dồn ý 2 vào ý 1',
            },
            {
              id: 1,
              index: 2,
              text: 'Statement 2',
              correctAnswer: 'TRUE',
              explanationVi: '',
            },
          ],
        },
      ],
      part2: [{ id: 'dup-q', paragraphs: [], mcq: [] }],
      part3: [],
      part4: [],
    },
  };

  const report = validateExamRecord(brokenExam, {
    fileName: 'BROKEN_099.json',
    subjectSlug: 'tieng-anh',
  });

  assert.equal(report.valid, false);
  const rules = new Set(report.errors.map((e) => e.rule));
  for (const expected of [
    'MISSING_EXAM_METADATA',
    'INVALID_EXAM_SUBJECT',
    'DUPLICATE_QUESTION_ID',
    'DUPLICATE_SUBITEM_ID',
    'MISSING_PART',
    'PIPE_ANSWER_LEAK',
    'ANSWER_EXPLANATION_MISMATCH',
    'MULTI_EXPLANATION_DUMP',
    'MISSING_EXPLANATION_VI',
  ]) {
    assert.ok(rules.has(expected), `Missing rule: ${expected}`);
  }

  const brokenNguVan = {
    id: 'ngu-van-broken',
    title: 'Đề lỗi',
    subjectSlug: 'ngu-van',
    parts: {
      part1: [
        {
          id: 'p1-1',
          number: 1,
          text: 'Đọc đoạn trích sau:',
          statements: [
            { id: 1, index: 1, text: '1.69 - Nội dung dài (Trích Nhật ký)', correctAnswer: 'TRUE', explanationVi: 'OK' },
            { id: 2, index: 2, text: 'a) Dính ký hiệu', correctAnswer: 'FALSE', explanationVi: 'OK' },
          ],
        },
      ],
      part2: [
        {
          id: 'p2-1',
          paragraphs: ['Cụm ngữ liệu 1', 'Đọc đoạn trích sau và trả lời các câu hỏi từ Câu 10 đến Câu 12:'],
          mcq: [{ id: 'q10', number: 10, question: 'Hỏi?', options: { A: 'A', B: '', C: 'C', D: 'D Câu 11' }, correctAnswer: 'A', explanationVi: 'OK' }],
        },
      ],
      part3: [
        {
          id: 'p3-16',
          number: 16,
          instruction: '',
          prompts: [
            { id: 1, index: 1, text: 'Mục 1', correctAnswer: 'A', explanationVi: 'OK' },
            { id: 2, index: 2, text: 'Mục 2 Câu 17', correctAnswer: 'A', explanationVi: 'OK' },
          ],
          options: { A: 'A', B: 'B', C: '', D: 'D', E: 'E', F: 'F PHẦN IV' },
        },
      ],
      part4: [
        {
          id: 'p4-21',
          number: 21,
          type: 'essay',
          prompt: 'Viết đoạn văn... IV. RUBRIC CHẤM ĐIỂM',
          rubric: { maxScore: 20, criteria: [] },
        },
      ],
    },
  };
  const brokenLitReport = validateExamRecord(brokenNguVan, {
    fileName: 'BROKEN_NGUVAN.json',
    subjectSlug: 'ngu-van',
  });
  assert.equal(brokenLitReport.valid, false);
  const brokenLitRules = new Set(brokenLitReport.errors.map((e) => e.rule));
  for (const expectedRule of [
    'PART1_PASSAGE_TOO_SHORT',
    'INVALID_STATEMENT_COUNT',
    'STATEMENT_CONTAINS_CITATION',
    'STATEMENT_MARKER_LEAK',
    'PART2_CLUSTER_LABEL_LEAK',
    'EMPTY_MCQ_OPTION',
    'MCQ_OPTION_LEAK',
    'EMPTY_MATCHING_INSTRUCTION',
    'INVALID_MATCHING_PROMPT_COUNT',
    'DUPLICATE_MATCHING_ANSWER',
    'EMPTY_MATCHING_OPTION',
    'MATCHING_HEADER_LEAK',
    'ESSAY_PROMPT_LEAK',
    'MISSING_LITERATURE_RUBRIC',
  ]) {
    assert.ok(brokenLitRules.has(expectedRule), `Missing Ngu Van validator rule: ${expectedRule}`);
  }

  console.log('PASS Test 4: Strict validator catches all general & Literature defects');
}

async function testJsonFirstWorkspaceSync() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsat-json-sync-'));
  try {
    // 1. Empty workspace produces 8 clean empty generated files
    const emptySummary = await syncAllExams({ rootDir: tmpDir, quiet: true, strict: true });
    assert.equal(Object.keys(emptySummary.subjects).length, 8);
    for (const sid of ['math', 'physics', 'chemistry', 'biology', 'english', 'history', 'geography', 'literature']) {
      const jsonPath = path.join(tmpDir, 'public', 'generated', 'exams', `${sid}.json`);
      assert.ok(fs.existsSync(jsonPath), `Missing generated JSON for ${sid}`);
      const payload = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      assert.equal(payload.examCount, 0);
      assert.deepEqual(payload.exams, []);
    }

    // 2. JSON + paired PDF attaches pdfUrl automatically; standalone PDF without JSON is ignored
    const engDir = path.join(tmpDir, 'public', 'exams', 'tieng-anh');
    fs.mkdirSync(engDir, { recursive: true });
    fs.writeFileSync(path.join(engDir, 'DE_VSAT_TIENG_ANH_001.pdf'), '%PDF-dummy', 'utf8');
    fs.writeFileSync(path.join(engDir, 'ORPHAN_ONLY_PDF.pdf'), '%PDF-orphan', 'utf8');

    const minimalValidExam = {
      id: 'tieng-anh-001',
      title: 'Đề thi V-SAT Tiếng Anh 001',
      parts: {
        part1: [{ id: 'p1-1', number: 1, text: 'Notice text', statements: [{ id: 1, index: 1, text: 'Stmt 1', correctAnswer: 'TRUE', explanationVi: 'OK' }] }],
        part2: [{ id: 'p2-1', paragraphs: ['Passage'], mcq: [{ id: 'q10', number: 10, question: 'Q?', options: { A: 'A', B: 'B', C: 'C', D: 'D' }, correctAnswer: 'A', explanationVi: 'OK' }] }],
        part3: [{ id: 'p3-16', number: 16, instruction: 'Match', prompts: [{ id: 1, index: 1, text: 'P1', correctAnswer: 'A', explanationVi: 'OK' }], options: { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F' } }],
        part4: [{ id: 'p4-21', type: 'cloze', text: 'Fill {{1}}.', blanks: [{ id: 1, index: 1, number: 21, correctAnswer: 'in', explanationVi: 'OK' }] }],
      },
    };
    fs.writeFileSync(path.join(engDir, 'DE_VSAT_TIENG_ANH_001.json'), JSON.stringify(minimalValidExam), 'utf8');

    const synced = await syncAllExams({ rootDir: tmpDir, quiet: true, strict: true });
    assert.equal(synced.subjects.english.examCount, 1);
    const outEng = JSON.parse(fs.readFileSync(path.join(tmpDir, 'public', 'generated', 'exams', 'english.json'), 'utf8'));
    assert.equal(outEng.exams[0].pdfUrl, '/exams/tieng-anh/DE_VSAT_TIENG_ANH_001.pdf');
    assert.equal(outEng.exams[0].examNumber, 1);

    console.log('PASS Test 5: JSON-first sync (empty 8 subjects, paired PDF link, ignores orphan PDF)');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function testRealRepoDataIntegrity() {
  const engDir = path.join(process.cwd(), 'public', 'exams', 'tieng-anh');
  const litDir = path.join(process.cwd(), 'public', 'exams', 'ngu-van');

  const engFiles = fs.readdirSync(engDir).filter((f) => f.endsWith('.json')).sort();
  const litFiles = fs.readdirSync(litDir).filter((f) => f.endsWith('.json')).sort();
  assert.equal(engFiles.length, 50, `Expected 50 English JSONs, got ${engFiles.length}`);
  assert.equal(litFiles.length, 12, `Expected 12 Literature JSONs, got ${litFiles.length}`);

  for (const f of engFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(engDir, f), 'utf8'));
    const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: engDir });
    const rep = validateExamRecord(norm, { fileName: f, subjectSlug: 'tieng-anh' });
    assert.equal(rep.valid, true, `${f} failed: ${JSON.stringify(rep.errors)}`);
    assert.equal(rep.warnings.length, 0, `${f} has warnings: ${JSON.stringify(rep.warnings)}`);
  }

  let totalLitQuestions = 0;
  const seenMcqIds = new Set();
  for (const f of litFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(litDir, f), 'utf8'));
    const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: litDir });
    const rep = validateExamRecord(norm, { fileName: f, subjectSlug: 'ngu-van' });
    assert.equal(rep.valid, true, `${f} failed: ${JSON.stringify(rep.errors)}`);
    assert.equal(rep.warnings.length, 0, `${f} has warnings: ${JSON.stringify(rep.warnings)}`);

    for (const q of norm.parts.part1) {
      assert.equal(q.source, '', `${f} ${q.code} must have empty source`);
      if (q.notes !== undefined) assert.ok(Array.isArray(q.notes), `${f} ${q.code} notes must be array`);
    }
    for (const c of norm.parts.part2) {
      assert.equal(c.source, '', `${f} ${c.code} must have empty source`);
      if (c.notes !== undefined) assert.ok(Array.isArray(c.notes), `${f} ${c.code} notes must be array`);
      for (const m of c.mcq || []) {
        assert.equal(typeof m.id, 'string', `${f} mcq id must be string`);
        assert.equal(seenMcqIds.has(m.id), false, `${f} duplicate mcq id ${m.id}`);
        seenMcqIds.add(m.id);
      }
    }
    for (const q of norm.parts.part3) {
      assert.equal(q.source, '', `${f} ${q.code} must have empty source`);
      assert.ok(String(q.content || '').trim().length > 0, `${f} ${q.code} missing Part 3 passage`);
      if (q.notes !== undefined) assert.ok(Array.isArray(q.notes), `${f} ${q.code} notes must be array`);
    }
    for (const q of norm.parts.part4) {
      assert.equal(q.leadInSource, '', `${f} ${q.code} must have empty leadInSource`);
      if (q.notes !== undefined) assert.ok(Array.isArray(q.notes), `${f} ${q.code} notes must be array`);
    }

    totalLitQuestions +=
      norm.parts.part1.length +
      norm.parts.part2.reduce((s, c) => s + (c.tfGroups?.length || 0) + (c.mcq?.length || 0), 0) +
      norm.parts.part3.length +
      norm.parts.part4.length;
  }
  assert.equal(totalLitQuestions, 252, `Expected 252 total Literature questions, got ${totalLitQuestions}`);

  const lit001 = JSON.parse(fs.readFileSync(path.join(litDir, 'DE_VSAT_NGU_VAN_001.json'), 'utf8'));
  const q1 = lit001.parts.part1[0];
  assert.ok(String(q1.content || '').trim().length > 50);
  assert.equal(q1.statements.length, 4);
  assert.equal(lit001.parts.part1[3].statements.length, 4);

  console.log('PASS Test 6: Real repo data (50 English JSONs + 12 clean Literature JSONs / 252 questions)');
}

function testWordCountAndAiGradeHardCaps() {
  assert.equal(computeWordCountAnalysis(200).status, 'optimal');
  assert.equal(computeWordCountAnalysis(200).penalty, 0);
  assert.equal(computeWordCountAnalysis(201).status, 'over');
  assert.equal(computeWordCountAnalysis(201).minPenalty, 1.0);
  assert.equal(computeWordCountAnalysis(225).minPenalty, 2.0);
  assert.equal(computeWordCountAnalysis(260).minPenalty, 3.0);

  // Decimal numbers, dates, and hyphenated terms stay 1 word each
  assert.equal(countVietnameseWords('3,5 và 20/11/2023 và COVID-19'), 5);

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

  assert.equal(capped.criteria[0].score, 1.5);
  assert.equal(capped.criteria[1].score, 1.5);
  assert.equal(capped.criteria[2].score, 7.5);
  assert.equal(capped.criteria[3].score, 2.5);
  assert.equal(capped.totalScore, 13.0);
  assert.ok(capped.penaltiesApplied.some((p) => /200 chữ/.test(p)));
  assert.ok(capped.penaltiesApplied.some((p) => /đoạn văn/.test(p)));
  assert.ok(capped.penaltiesApplied.some((p) => /lệch dạng/i.test(p)));

  // Required missing counter-argument still deducts 2.0đ even when rawScore <= 12.0
  const lowCounter = normalizeAiGrade(
    {
      criteria: [
        { key: 'form', score: 4.0, comment: 'Ổn' },
        { key: 'topic', score: 4.0, comment: 'Đúng' },
        { key: 'content', score: 10.0, comment: 'Chưa phản đề' },
        { key: 'creativity', score: 3.0, comment: 'Khá' },
      ],
      evidenceQuality: 'specific',
      counterArgumentStatus: 'required_missing',
    },
    { wordCount: 180, paragraphCount: 1, rubricData: { counterArgumentRequired: true } }
  );
  assert.equal(lowCounter.criteria[2].score, 8.0);
  console.log('PASS Test 7: Word count >200, multi-paragraph (<=1.5đ), off-type, and counter-arg hard caps verified');
}

async function main() {
  testEnglishJsonSchemaAndValidator();
  testScienceJsonWithMediaAndShortAnswer();
  testLiteratureMatrixExtensionsAndRubric();
  testStrictValidatorCatchesDefects();
  await testJsonFirstWorkspaceSync();
  testRealRepoDataIntegrity();
  testWordCountAndAiGradeHardCaps();
  console.log('\nALL JSON-FIRST SCHEMA, VALIDATOR & SYNC TESTS PASSED!');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exitCode = 1;
});
