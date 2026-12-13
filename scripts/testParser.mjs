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
import { normalizeAiGrade, handleGradeEssayRequest } from '../api/grade-essay.js';
import chatHandler, { handleChatRequest } from '../api/chat.js';
import gradeEssayHandler from '../api/grade-essay.js';
import adminUserHandler, { handleAdminUserRequest } from '../api/admin-user.js';
import { checkUidRateLimit, resetRateLimitStore } from '../api/_lib/auth.js';
import { AUTH_EXPIRED_MESSAGE_VI, fetchWithFirebaseAuth, registerFirebaseAuth } from '../src/utils/apiAuth.js';
import { buildExamPreviewSections, getOrderedPart2Entries } from '../src/utils/examStore.js';
import { gradePart2 } from '../src/utils/grading.js';
import { gradeShortAnswer } from '../src/utils/shortAnswerGrader.js';
import { parseMathSegments } from '../src/utils/mathParser.js';
import { createEmptyMockAnswers, gradeMockExam, pickFullMockExam } from '../src/utils/mockExam.js';
import { assembleUniqueMockExam, buildMockExamFromRecipe } from '../src/utils/mockExamAssembler.js';
import { analyzeSubjectMockPerformance } from '../src/utils/examAnalyzer.js';
import { SUBJECT_MAP } from '../src/config/subjects.js';
import {
  normalizeChatMarkdown,
  parseChatBlocks,
  parseInlineTokens,
  renderChatMarkdownToHtml,
} from '../src/utils/chatMarkdown.js';
import {
  buildDefaultExplainUserMessage,
  buildTutorSystemPrompt,
} from '../src/utils/tutorPrompt.js';
import {
  loadAssistantEnabled,
  resolveAssistantEnabled,
  saveAssistantEnabled,
} from '../src/utils/settings.js';
import {
  STREAK_TIERS,
  createEmptyStreak,
  deriveStreakFromHistory,
  getEffectiveStreakStatus,
  getNextStreakTier,
  getStreakTier,
  getVietnamDateKey,
  mergeStreakData,
  recordStreakActivity,
} from '../src/utils/streak.js';
import {
  CUTOFF_YEARS,
  DEFAULT_SCALE_LABEL,
  VSAT_UNIVERSITY_CUTOFFS,
  filterAndSortUniversityMajors,
  getMajorTrend,
  getUniversityCombinations,
  getUniversityCutoffByCode,
  stripVietnameseAccents,
} from '../src/data/vsatUniversityCutoffs.js';
import {
  extractVsatUniversityCodesFromView,
  validateUniversityCutoffs,
  verifyNoMajorSliceLimit,
} from './validate-cutoffs.mjs';
import {
  MAJOR_GROUPS,
  VALID_MAJOR_GROUP_IDS,
  getMajorGroupId,
  getMajorGroupInfo,
  getUniversityMajorGroups,
  groupMajorsByCategory,
} from '../src/utils/majorGroups.js';
import {
  computeUserMetrics,
  filterOnlineUsers,
  formatRelativeActiveTime,
  getTodayVisitDateKey,
  getVisitSessionStorageKey,
  normalizeOnlineUserDisplayName,
  parseDailyVisitCount,
  resolveOnlineUserPlan,
  runSessionVisitTrack,
} from '../src/utils/adminAnalytics.js';
import {
  HIDE_UPDATE_POPUP_KEY,
  LAST_SEEN_VERSION_KEY,
  formatVersionLabel,
  getHideUpdatePopupKey,
  getLastSeenVersionKey,
  getLatestChangelogVersion,
  loadHideUpdatePopup,
  loadLastSeenVersion,
  normalizeVersion,
  purgeNonPreservedVsatKeys,
  saveHideUpdatePopup,
  saveLastSeenVersion,
  shouldAutoShowUpdatePopup,
} from '../src/utils/updatePreferences.js';
import katex from 'katex';
import 'katex/contrib/mhchem';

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
    id: 'vat-ly-001',
    subjectId: 'physics',
    subjectSlug: 'vat-ly',
    title: 'Đề thi V-SAT Vật lí 001',
    parts: {
      part1: [
        {
          id: 'vat-ly-001-p1-q1',
          number: 1,
          kind: 'problem',
          title: 'Câu 01',
          text: 'Một vật dao động điều hòa với phương trình $x = 4\\cos(2\\pi t)$ (cm).',
          latex: 'x = 4\\cos(2\\pi t)\\text{ (cm)}',
          image: '/exams/vat-ly/assets/do-thi-dao-dong-01.svg',
          imageCaption: 'Đồ thị li độ $x(t)$',
          tables: [
            {
              title: 'Bảng giá trị',
              headers: ['$t$ (s)', '$x$ (cm)'],
              rows: [['0', '4'], ['0,25', '0']],
            },
          ],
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
          id: 'vat-ly-001-p2',
          title: 'Phần II',
          paragraphs: [],
          mcq: [
            {
              id: 'vat-ly-001-p2-q10',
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
          id: 'vat-ly-001-p3-q16',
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
          id: 'vat-ly-001-p4',
          type: 'short-answer',
          blanks: [
            {
              id: 1,
              index: 1,
              number: 21,
              prompt: 'Tính động năng vật 2 kg chuyển động tốc độ 3 m/s (J).',
              correctAnswer: '9',
              acceptedAnswers: ['9', '9.0'],
              tolerance: 0,
              unit: 'J',
              explanationVi: 'Wđ = 0.5 * 2 * 9 = 9 J.',
            },
          ],
        },
      ],
    },
  };

  const report = validateExamRecord(samplePhysics, {
    fileName: 'DE_VSAT_VAT_LY_001.json',
    subjectSlug: 'vat-ly',
  });
  assert.equal(report.valid, true, `Expected valid Physics JSON, got: ${JSON.stringify(report.errors)}`);
  console.log('PASS Test 2: Science JSON (Vật lí) with latex, image, tables, notes & short-answer');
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

    // 3. Nested pdf/<stem>.pdf overrides legacy root pdfUrl
    const engPdfDir = path.join(engDir, 'pdf');
    fs.mkdirSync(engPdfDir, { recursive: true });
    fs.writeFileSync(path.join(engPdfDir, 'DE_VSAT_TIENG_ANH_001.pdf'), '%PDF-nested', 'utf8');
    const syncedNested = await syncAllExams({ rootDir: tmpDir, quiet: true, strict: true });
    assert.equal(syncedNested.subjects.english.pdfCount, 1);
    const outEngNested = JSON.parse(
      fs.readFileSync(path.join(tmpDir, 'public', 'generated', 'exams', 'english.json'), 'utf8')
    );
    assert.equal(outEngNested.exams[0].pdfUrl, '/exams/tieng-anh/pdf/DE_VSAT_TIENG_ANH_001.pdf');

    console.log('PASS Test 5: JSON-first sync (empty 8 subjects, paired PDF link, nested pdf/ priority, ignores orphan PDF)');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function testRealRepoDataIntegrity() {
  const engDir = path.join(process.cwd(), 'public', 'exams', 'tieng-anh');
  const litDir = path.join(process.cwd(), 'public', 'exams', 'ngu-van');
  const phyDir = path.join(process.cwd(), 'public', 'exams', 'vat-ly');
  const mathDir = path.join(process.cwd(), 'public', 'exams', 'toan');
  const chemDir = path.join(process.cwd(), 'public', 'exams', 'hoa-hoc');
  const bioDir = path.join(process.cwd(), 'public', 'exams', 'sinh-hoc');

  const engFiles = fs.readdirSync(engDir).filter((f) => f.endsWith('.json')).sort();
  const litFiles = fs.readdirSync(litDir).filter((f) => f.endsWith('.json')).sort();
  const phyFiles = fs.readdirSync(phyDir).filter((f) => f.endsWith('.json')).sort();
  const mathFiles = fs.readdirSync(mathDir).filter((f) => f.endsWith('.json')).sort();
  const chemFiles = fs.readdirSync(chemDir).filter((f) => f.endsWith('.json')).sort();
  const bioFiles = fs.readdirSync(bioDir).filter((f) => f.endsWith('.json')).sort();
  assert.equal(engFiles.length, 50, `Expected 50 English JSONs, got ${engFiles.length}`);
  assert.equal(litFiles.length, 20, `Expected 20 Literature JSONs, got ${litFiles.length}`);
  assert.equal(phyFiles.length, 50, `Expected 50 Physics JSONs, got ${phyFiles.length}`);
  assert.equal(mathFiles.length, 50, `Expected 50 Math JSONs, got ${mathFiles.length}`);
  assert.equal(chemFiles.length, 50, `Expected 50 Chemistry JSONs, got ${chemFiles.length}`);
  assert.ok(bioFiles.length >= 1, `Expected >= 1 Biology JSON, got ${bioFiles.length}`);

  const assertNoFalseMath = (value, ctx) => {
    if (typeof value === 'string' && value.includes('$')) {
      const segs = parseMathSegments(value);
      const mathSegs = segs.filter((s) => s.type !== 'text');
      assert.equal(
        mathSegs.length,
        0,
        `Unexpected math detection in English exam (${ctx}): ${JSON.stringify(mathSegs)} in "${value}"`
      );
    } else if (Array.isArray(value)) {
      value.forEach((v, idx) => assertNoFalseMath(v, `${ctx}[${idx}]`));
    } else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        assertNoFalseMath(v, `${ctx}.${k}`);
      }
    }
  };

  for (const f of engFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(engDir, f), 'utf8'));
    const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: engDir });
    const rep = validateExamRecord(norm, { fileName: f, subjectSlug: 'tieng-anh' });
    assert.equal(rep.valid, true, `${f} failed: ${JSON.stringify(rep.errors)}`);
    assert.equal(rep.warnings.length, 0, `${f} has warnings: ${JSON.stringify(rep.warnings)}`);
    assertNoFalseMath(norm, f);
  }

  let totalLitQuestions = 0;
  for (const f of litFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(litDir, f), 'utf8'));
    const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: litDir });
    const rep = validateExamRecord(norm, { fileName: f, subjectSlug: 'ngu-van' });
    assert.equal(rep.valid, true, `${f} failed: ${JSON.stringify(rep.errors)}`);
    assert.equal(rep.warnings.length, 0, `${f} has warnings: ${JSON.stringify(rep.warnings)}`);

    const assertNotesType = (notes, label) => {
      if (notes !== undefined && notes !== null) {
        assert.ok(
          Array.isArray(notes) || typeof notes === 'string',
          `${label} notes must be string or array`
        );
      }
    };

    for (const q of norm.parts.part1) {
      assertNotesType(q.notes, `${f} ${q.code}`);
    }
    const seenExamMcqIds = new Set();
    for (const c of norm.parts.part2) {
      assertNotesType(c.notes, `${f} ${c.code}`);
      for (const m of c.mcq || []) {
        assert.ok(
          typeof m.id === 'string' || typeof m.id === 'number',
          `${f} mcq id must be string or number`
        );
        const idKey = String(m.id);
        assert.equal(seenExamMcqIds.has(idKey), false, `${f} duplicate mcq id ${idKey}`);
        seenExamMcqIds.add(idKey);
      }
    }
    for (const q of norm.parts.part3) {
      assert.ok(String(q.content || '').trim().length > 0, `${f} ${q.code} missing Part 3 passage`);
      assertNotesType(q.notes, `${f} ${q.code}`);
    }
    for (const q of norm.parts.part4) {
      assertNotesType(q.notes, `${f} ${q.code}`);
    }

    totalLitQuestions +=
      norm.parts.part1.length +
      norm.parts.part2.reduce((s, c) => s + (c.tfGroups?.length || 0) + (c.mcq?.length || 0), 0) +
      norm.parts.part3.length +
      norm.parts.part4.length;
  }
  assert.equal(totalLitQuestions, 420, `Expected 420 total Literature questions, got ${totalLitQuestions}`);

  // Verify Physics exam(s) + SVG assets + 150-point matrix
  for (const f of phyFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(phyDir, f), 'utf8'));
    const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: phyDir });
    const rep = validateExamRecord(norm, { fileName: f, subjectSlug: 'vat-ly' });
    assert.equal(rep.valid, true, `${f} failed: ${JSON.stringify(rep.errors)}`);
    assert.equal(rep.warnings.length, 0, `${f} has warnings: ${JSON.stringify(rep.warnings)}`);
    assert.equal(norm.parts.part1.length, 9, `${f} Part 1 should have 9 T/F questions`);
    assert.equal(norm.parts.part2.length, 2, `${f} Part 2 should have 2 clusters`);
    assert.equal(
      norm.parts.part2.reduce((sum, c) => sum + (c.mcq?.length || 0), 0),
      6,
      `${f} Part 2 should have 6 MCQs`
    );
    assert.equal(norm.parts.part3.length, 5, `${f} Part 3 should have 5 matching questions`);
    assert.equal(norm.parts.part4[0]?.type, 'short-answer');
    assert.equal(norm.parts.part4[0]?.blanks?.length, 5, `${f} Part 4 should have 5 short-answer questions`);

    // Verify any referenced /exams/vat-ly/... image exists in public/
    const checkImagesExist = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      if (typeof obj.image === 'string' && obj.image.startsWith('/')) {
        const diskPath = path.join(process.cwd(), 'public', obj.image.replace(/^\/+/, ''));
        assert.ok(fs.existsSync(diskPath), `Missing image asset referenced by ${f}: ${obj.image}`);
      }
      if (Array.isArray(obj.images)) {
        obj.images.forEach((im) => {
          if (typeof im?.url === 'string' && im.url.startsWith('/')) {
            const diskPath = path.join(process.cwd(), 'public', im.url.replace(/^\/+/, ''));
            assert.ok(fs.existsSync(diskPath), `Missing image asset referenced by ${f}: ${im.url}`);
          }
        });
      }
    };
    norm.parts.part1.forEach(checkImagesExist);
    norm.parts.part2.forEach((c) => {
      checkImagesExist(c);
      (c.mcq || []).forEach(checkImagesExist);
    });
    norm.parts.part3.forEach(checkImagesExist);
    norm.parts.part4.forEach((p4) => {
      checkImagesExist(p4);
      (p4.blanks || []).forEach(checkImagesExist);
    });
  }

  // Verify Math exam(s) + SVG assets + 90-min / 150-point matrix + strict KaTeX render
  const assertAllKatexValid = (value, ctx) => {
    if (typeof value === 'string' && value.includes('$')) {
      const segs = parseMathSegments(value);
      for (const seg of segs) {
        if (seg.type !== 'text') {
          const html = katex.renderToString(seg.content, {
            displayMode: seg.type === 'display',
            throwOnError: true,
            strict: 'ignore',
          });
          assert.ok(html.includes('katex'), `KaTeX failed at ${ctx}: ${seg.content}`);
        }
      }
    } else if (Array.isArray(value)) {
      value.forEach((v, idx) => assertAllKatexValid(v, `${ctx}[${idx}]`));
    } else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        assertAllKatexValid(v, `${ctx}.${k}`);
      }
    }
  };

  const referencedMathSvgs = new Set();
  let totalMathPart4Blanks = 0;

  for (const f of mathFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(mathDir, f), 'utf8'));
    const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: mathDir });
    const rep = validateExamRecord(norm, { fileName: f, subjectSlug: 'toan' });
    assert.equal(rep.valid, true, `${f} failed: ${JSON.stringify(rep.errors)}`);
    assert.equal(rep.warnings.length, 0, `${f} has warnings: ${JSON.stringify(rep.warnings)}`);
    assert.equal(norm.durationSeconds, 5400, `${f} durationSeconds should be 5400 (90 min)`);
    assert.equal(norm.totalQuestions, 25, `${f} totalQuestions should be 25`);
    assert.equal(norm.parts.part1.length, 9, `${f} Part 1 should have 9 T/F questions`);
    assert.equal(norm.parts.part2.length, 2, `${f} Part 2 should have 2 clusters`);
    assert.equal(
      norm.parts.part2.reduce((sum, c) => sum + (c.mcq?.length || 0), 0),
      6,
      `${f} Part 2 should have 6 MCQs`
    );
    assert.equal(norm.parts.part3.length, 5, `${f} Part 3 should have 5 matching questions`);
    assert.equal(norm.parts.part4[0]?.type, 'short-answer');
    assert.equal(norm.parts.part4[0]?.blanks?.length, 5, `${f} Part 4 should have 5 short-answer questions`);

    const checkMathImagesExist = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      if (typeof obj.image === 'string' && obj.image.startsWith('/')) {
        const diskPath = path.join(process.cwd(), 'public', obj.image.replace(/^\/+/, ''));
        assert.ok(fs.existsSync(diskPath), `Missing Math SVG asset referenced by ${f}: ${obj.image}`);
        referencedMathSvgs.add(path.basename(diskPath));
      }
    };
    norm.parts.part1.forEach(checkMathImagesExist);
    norm.parts.part2.forEach((c) => {
      checkMathImagesExist(c);
      (c.mcq || []).forEach(checkMathImagesExist);
    });
    norm.parts.part3.forEach(checkMathImagesExist);
    norm.parts.part4.forEach((p4) => {
      checkMathImagesExist(p4);
      (p4.blanks || []).forEach((b) => {
        checkMathImagesExist(b);
        const dotRes = gradeShortAnswer(String(b.correctAnswer), b);
        const commaRes = gradeShortAnswer(String(b.correctAnswer).replace('.', ','), b);
        assert.equal(dotRes.isCorrect, true, `${f} Q${b.number} dot grade failed for ${b.correctAnswer}`);
        assert.equal(commaRes.isCorrect, true, `${f} Q${b.number} comma grade failed for ${b.correctAnswer}`);
        if (Array.isArray(b.acceptedAnswers)) {
          for (const acc of b.acceptedAnswers) {
            assert.equal(
              gradeShortAnswer(String(acc).replace('.', ','), b).isCorrect,
              true,
              `${f} Q${b.number} acceptedAnswer failed: ${acc}`
            );
          }
        }
        totalMathPart4Blanks += 1;
      });
    });

    assertAllKatexValid(norm, f);
  }
  assert.equal(totalMathPart4Blanks, 250, `Expected 250 Math Part 4 blanks graded, got ${totalMathPart4Blanks}`);
  const mathAssetDiskFiles = fs.readdirSync(path.join(mathDir, 'assets')).filter((x) => x.endsWith('.svg'));
  const orphanMathSvgs = mathAssetDiskFiles.filter((x) => !referencedMathSvgs.has(x));
  assert.equal(orphanMathSvgs.length, 0, `Orphan Math SVG files found: ${orphanMathSvgs.join(', ')}`);

  // Verify Chemistry exam(s) + SVG assets + 60-min / 150-point matrix + strict KaTeX + mhchem render
  const referencedChemSvgs = new Set();
  let totalChemPart4Blanks = 0;

  for (const f of chemFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(chemDir, f), 'utf8'));
    const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: chemDir });
    const rep = validateExamRecord(norm, { fileName: f, subjectSlug: 'hoa-hoc' });
    assert.equal(rep.valid, true, `${f} failed: ${JSON.stringify(rep.errors)}`);
    assert.equal(rep.warnings.length, 0, `${f} has warnings: ${JSON.stringify(rep.warnings)}`);
    assert.equal(norm.durationSeconds, 3600, `${f} durationSeconds should be 3600 (60 min)`);
    assert.equal(norm.totalQuestions, 25, `${f} totalQuestions should be 25`);
    assert.equal(norm.parts.part1.length, 9, `${f} Part 1 should have 9 T/F questions`);
    assert.equal(norm.parts.part2.length, 2, `${f} Part 2 should have 2 clusters`);
    assert.equal(
      norm.parts.part2.reduce((sum, c) => sum + (c.mcq?.length || 0), 0),
      6,
      `${f} Part 2 should have 6 MCQs`
    );
    assert.equal(norm.parts.part3.length, 5, `${f} Part 3 should have 5 matching questions`);
    assert.equal(norm.parts.part4[0]?.type, 'short-answer');
    assert.equal(norm.parts.part4[0]?.blanks?.length, 5, `${f} Part 4 should have 5 short-answer questions`);

    const checkChemImagesExist = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      if (typeof obj.image === 'string' && obj.image.startsWith('/')) {
        const diskPath = path.join(process.cwd(), 'public', obj.image.replace(/^\/+/, ''));
        assert.ok(fs.existsSync(diskPath), `Missing Chemistry SVG asset referenced by ${f}: ${obj.image}`);
        referencedChemSvgs.add(path.basename(diskPath));
      }
      if (Array.isArray(obj.images)) {
        obj.images.forEach((im) => {
          if (typeof im?.url === 'string' && im.url.startsWith('/')) {
            const diskPath = path.join(process.cwd(), 'public', im.url.replace(/^\/+/, ''));
            assert.ok(fs.existsSync(diskPath), `Missing Chemistry SVG asset referenced by ${f}: ${im.url}`);
            referencedChemSvgs.add(path.basename(diskPath));
          }
        });
      }
    };
    norm.parts.part1.forEach(checkChemImagesExist);
    norm.parts.part2.forEach((c) => {
      checkChemImagesExist(c);
      (c.mcq || []).forEach(checkChemImagesExist);
    });
    norm.parts.part3.forEach(checkChemImagesExist);
    norm.parts.part4.forEach((p4) => {
      checkChemImagesExist(p4);
      (p4.blanks || []).forEach((b) => {
        checkChemImagesExist(b);
        const dotRes = gradeShortAnswer(String(b.correctAnswer), b);
        const commaRes = gradeShortAnswer(String(b.correctAnswer).replace('.', ','), b);
        assert.equal(dotRes.isCorrect, true, `${f} Q${b.number} dot grade failed for ${b.correctAnswer}`);
        assert.equal(commaRes.isCorrect, true, `${f} Q${b.number} comma grade failed for ${b.correctAnswer}`);
        if (Array.isArray(b.acceptedAnswers)) {
          for (const acc of b.acceptedAnswers) {
            assert.equal(
              gradeShortAnswer(String(acc).replace('.', ','), b).isCorrect,
              true,
              `${f} Q${b.number} acceptedAnswer failed: ${acc}`
            );
          }
        }
        totalChemPart4Blanks += 1;
      });
    });

    assertAllKatexValid(norm, f);
  }
  assert.equal(
    totalChemPart4Blanks,
    250,
    `Expected 250 Chemistry Part 4 blanks graded, got ${totalChemPart4Blanks}`
  );
  const chemAssetsDir = path.join(chemDir, 'assets');
  if (fs.existsSync(chemAssetsDir)) {
    const chemAssetDiskFiles = fs.readdirSync(chemAssetsDir).filter((x) => x.endsWith('.svg'));
    const orphanChemSvgs = chemAssetDiskFiles.filter((x) => !referencedChemSvgs.has(x));
    assert.equal(orphanChemSvgs.length, 0, `Orphan Chemistry SVG files found: ${orphanChemSvgs.join(', ')}`);
  }

  // Verify Biology exam(s) + SVG assets + 60-min / 150-point matrix + strict KaTeX + mhchem render
  const referencedBioSvgs = new Set();
  let totalBioPart4Blanks = 0;

  for (const f of bioFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(bioDir, f), 'utf8'));
    const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: bioDir });
    const rep = validateExamRecord(norm, { fileName: f, subjectSlug: 'sinh-hoc' });
    assert.equal(rep.valid, true, `${f} failed: ${JSON.stringify(rep.errors)}`);
    assert.equal(rep.warnings.length, 0, `${f} has warnings: ${JSON.stringify(rep.warnings)}`);
    assert.equal(norm.durationSeconds, 3600, `${f} durationSeconds should be 3600 (60 min)`);
    assert.equal(norm.totalQuestions, 25, `${f} totalQuestions should be 25`);
    assert.equal(norm.parts.part1.length, 9, `${f} Part 1 should have 9 T/F questions`);
    assert.equal(norm.parts.part2.length, 2, `${f} Part 2 should have 2 clusters`);
    assert.equal(
      norm.parts.part2.reduce((sum, c) => sum + (c.mcq?.length || 0), 0),
      6,
      `${f} Part 2 should have 6 MCQs`
    );
    assert.equal(norm.parts.part3.length, 5, `${f} Part 3 should have 5 matching questions`);
    assert.equal(norm.parts.part4[0]?.type, 'short-answer');
    assert.equal(norm.parts.part4[0]?.blanks?.length, 5, `${f} Part 4 should have 5 short-answer questions`);

    const checkBioImagesExist = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      if (typeof obj.image === 'string' && obj.image.startsWith('/')) {
        const diskPath = path.join(process.cwd(), 'public', obj.image.replace(/^\/+/, ''));
        assert.ok(fs.existsSync(diskPath), `Missing Biology SVG asset referenced by ${f}: ${obj.image}`);
        referencedBioSvgs.add(path.basename(diskPath));
      }
      if (Array.isArray(obj.images)) {
        obj.images.forEach((im) => {
          if (typeof im?.url === 'string' && im.url.startsWith('/')) {
            const diskPath = path.join(process.cwd(), 'public', im.url.replace(/^\/+/, ''));
            assert.ok(fs.existsSync(diskPath), `Missing Biology SVG asset referenced by ${f}: ${im.url}`);
            referencedBioSvgs.add(path.basename(diskPath));
          }
        });
      }
    };
    norm.parts.part1.forEach(checkBioImagesExist);
    norm.parts.part2.forEach((c) => {
      checkBioImagesExist(c);
      (c.mcq || []).forEach(checkBioImagesExist);
    });
    norm.parts.part3.forEach(checkBioImagesExist);
    norm.parts.part4.forEach((p4) => {
      checkBioImagesExist(p4);
      (p4.blanks || []).forEach((b) => {
        checkBioImagesExist(b);
        const dotRes = gradeShortAnswer(String(b.correctAnswer), b);
        const commaRes = gradeShortAnswer(String(b.correctAnswer).replace('.', ','), b);
        assert.equal(dotRes.isCorrect, true, `${f} Q${b.number} dot grade failed for ${b.correctAnswer}`);
        assert.equal(commaRes.isCorrect, true, `${f} Q${b.number} comma grade failed for ${b.correctAnswer}`);
        totalBioPart4Blanks += 1;
      });
    });

    assertAllKatexValid(norm, f);
  }
  assert.equal(
    totalBioPart4Blanks,
    bioFiles.length * 5,
    `Expected ${bioFiles.length * 5} Biology Part 4 blanks graded, got ${totalBioPart4Blanks}`
  );
  const bioAssetsDir = path.join(bioDir, 'assets');
  if (fs.existsSync(bioAssetsDir)) {
    const bioAssetDiskFiles = fs.readdirSync(bioAssetsDir).filter((x) => x.endsWith('.svg'));
    assert.ok(bioAssetDiskFiles.length >= 12, `Expected >= 12 Biology SVG assets, got ${bioAssetDiskFiles.length}`);
    const orphanBioSvgs = bioAssetDiskFiles.filter((x) => !referencedBioSvgs.has(x));
    assert.equal(orphanBioSvgs.length, 0, `Orphan Biology SVG files found: ${orphanBioSvgs.join(', ')}`);
  }

  const lit001 = JSON.parse(fs.readFileSync(path.join(litDir, 'DE_VSAT_NGU_VAN_001.json'), 'utf8'));
  const q1 = lit001.parts.part1[0];
  assert.ok(String(q1.content || '').trim().length > 50);
  assert.equal(q1.statements.length, 4);
  assert.equal(lit001.parts.part1[3].statements.length, 4);

  // Verify all 220 exams across the 5 active subjects have paired vector PDFs in pdf/
  const pdfChecks = [
    { slug: 'tieng-anh', dir: engDir, files: engFiles },
    { slug: 'ngu-van', dir: litDir, files: litFiles },
    { slug: 'toan', dir: mathDir, files: mathFiles },
    { slug: 'vat-ly', dir: phyDir, files: phyFiles },
    { slug: 'hoa-hoc', dir: chemDir, files: chemFiles },
  ];
  let totalPdfCount = 0;
  for (const { slug, dir, files } of pdfChecks) {
    for (const f of files) {
      const pdfName = f.replace(/\.json$/i, '.pdf');
      const pdfDiskPath = path.join(dir, 'pdf', pdfName);
      assert.ok(fs.existsSync(pdfDiskPath), `Missing vector PDF: ${pdfDiskPath}`);
      assert.ok(fs.statSync(pdfDiskPath).size > 500, `Empty vector PDF: ${pdfDiskPath}`);
      const raw = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      const norm = normalizeExamJsonRecord(raw, { fileName: f, subjectDir: dir, subject: { slug } });
      assert.equal(norm.pdfUrl, `/exams/${slug}/pdf/${pdfName}`);
      totalPdfCount += 1;
    }
  }
  assert.equal(totalPdfCount, 220, `Expected 220 paired PDFs, got ${totalPdfCount}`);

  console.log(
    `PASS Test 6: Real repo data (50 English JSONs with 0 false math matches + 20 Literature JSONs / 420 Qs + ${phyFiles.length} Physics JSON + ${mathFiles.length} Math JSON + ${chemFiles.length} Chemistry JSON + ${bioFiles.length} Biology JSON with strict KaTeX/mhchem & ${totalBioPart4Blanks}/${bioFiles.length * 5} Part IV shortAnswerGrader + 220/220 vector PDFs)`
  );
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

function testShortAnswerGraderAndPhysicsScoring() {
  // Comma vs dot + whitespace
  assert.equal(gradeShortAnswer('1,59', { correctAnswer: '1.59', tolerance: 0.01 }).isCorrect, true);
  assert.equal(gradeShortAnswer('  1.59  ', { correctAnswer: '1.59', tolerance: 0.01 }).isCorrect, true);
  assert.equal(gradeShortAnswer('  1 , 59 ', { correctAnswer: '1.59', tolerance: 0.01 }).isCorrect, true);

  // Tolerance boundary checks
  assert.equal(gradeShortAnswer('1.58', { correctAnswer: '1.59', tolerance: 0.01 }).isCorrect, true);
  assert.equal(gradeShortAnswer('1,60', { correctAnswer: '1.59', tolerance: 0.01 }).isCorrect, true);
  assert.equal(gradeShortAnswer('1.61', { correctAnswer: '1.59', tolerance: 0.01 }).isCorrect, false);

  // Negative numbers & Unicode minus
  assert.equal(gradeShortAnswer('-2.5', { correctAnswer: '-2.5', tolerance: 0.01 }).isCorrect, true);
  assert.equal(gradeShortAnswer('-2,5', { correctAnswer: '-2.5', tolerance: 0.01 }).isCorrect, true);
  assert.equal(gradeShortAnswer('− 2,5', { correctAnswer: '-2.5', tolerance: 0.01 }).isCorrect, true);
  assert.equal(gradeShortAnswer('2.5', { correctAnswer: '-2.5', tolerance: 0.01 }).isCorrect, false);

  // Integer default tolerance = 0
  assert.equal(gradeShortAnswer('12', { correctAnswer: '12' }).isCorrect, true);
  assert.equal(gradeShortAnswer('12,0', { correctAnswer: '12' }).isCorrect, true);
  assert.equal(gradeShortAnswer('12.01', { correctAnswer: '12' }).isCorrect, false);

  // Zero answer & acceptedAnswers & invalid inputs
  assert.equal(gradeShortAnswer('0', { correctAnswer: '0' }).isCorrect, true);
  assert.equal(gradeShortAnswer('0,50', { correctAnswer: '0.5', acceptedAnswers: ['0.5', '0.50'] }).isCorrect, true);
  assert.equal(gradeShortAnswer('', { correctAnswer: '0' }).isCorrect, false);
  assert.equal(gradeShortAnswer('abc', { correctAnswer: '1.59' }).isCorrect, false);

  // End-to-end 150-point Physics mock exam grading on DE_VSAT_VAT_LY_001.json
  const phy001 = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public', 'exams', 'vat-ly', 'DE_VSAT_VAT_LY_001.json'), 'utf8')
  );
  const mock = pickFullMockExam([phy001], phy001.id);
  const perfectAnswers = {
    part1: Object.fromEntries(
      mock.part1Items.map((it, idx) => [
        idx,
        Object.fromEntries(it.statements.map((st) => [st.id, st.correctAnswer === 'TRUE' ? 'T' : 'F'])),
      ])
    ),
    part2Clusters: mock.part2Clusters.map((c) => ({
      tf: {},
      mcq: Object.fromEntries(c.mcq.map((q) => [q.id, q.correctAnswer])),
    })),
    part3: Object.fromEntries(
      mock.part3Items.map((it, idx) => [
        idx,
        Object.fromEntries(it.prompts.map((p) => [p.id, p.correctAnswer])),
      ])
    ),
    part4: Object.fromEntries(
      (mock.part4Item?.blanks || phy001.parts.part4[0].blanks).map((b, idx) => {
        const raw = String(b.correctAnswer);
        const formatted = idx % 2 === 0 ? ` ${raw.replace('.', ',')} ` : raw;
        return [b.id, formatted];
      })
    ),
  };
  const graded = gradeMockExam(mock, perfectAnswers);
  assert.equal(graded.maxScore, 150);
  assert.equal(graded.totalScore, 150);
  assert.equal(graded.partBreakdown[0].maxScore, 54);
  assert.equal(graded.partBreakdown[1].maxScore, 36);
  assert.equal(graded.partBreakdown[2].maxScore, 30);
  assert.equal(graded.partBreakdown[3].maxScore, 30);

  // End-to-end 90-min / 150-point Math mock exam grading on DE_VSAT_TOAN_001.json
  const math001 = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public', 'exams', 'toan', 'DE_VSAT_TOAN_001.json'), 'utf8')
  );
  const mathMock = pickFullMockExam([math001], math001.id);
  assert.equal(mathMock.durationSeconds, 5400, 'Math mock exam must be 90 minutes (5400s)');
  const mathPerfectAnswers = {
    part1: Object.fromEntries(
      mathMock.part1Items.map((it, idx) => [
        idx,
        Object.fromEntries(it.statements.map((st) => [st.id, st.correctAnswer === 'TRUE' ? 'T' : 'F'])),
      ])
    ),
    part2Clusters: mathMock.part2Clusters.map((c) => ({
      tf: {},
      mcq: Object.fromEntries(c.mcq.map((q) => [q.id, q.correctAnswer])),
    })),
    part3: Object.fromEntries(
      mathMock.part3Items.map((it, idx) => [
        idx,
        Object.fromEntries(it.prompts.map((p) => [p.id, p.correctAnswer])),
      ])
    ),
    part4: Object.fromEntries(
      (mathMock.part4Item?.blanks || math001.parts.part4[0].blanks).map((b, idx) => {
        const raw = String(b.correctAnswer);
        const formatted = idx % 2 === 0 ? ` ${raw.replace('.', ',')} ` : raw;
        return [b.id, formatted];
      })
    ),
  };
  const mathGraded = gradeMockExam(mathMock, mathPerfectAnswers);
  assert.equal(mathGraded.maxScore, 150);
  assert.equal(mathGraded.totalScore, 150);
  assert.equal(mathGraded.partBreakdown[0].maxScore, 54);
  assert.equal(mathGraded.partBreakdown[1].maxScore, 36);
  assert.equal(mathGraded.partBreakdown[2].maxScore, 30);
  assert.equal(mathGraded.partBreakdown[3].maxScore, 30);

  // End-to-end 60-min / 150-point Chemistry mock exam grading on DE_VSAT_HOA_HOC_001.json
  const chem001 = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public', 'exams', 'hoa-hoc', 'DE_VSAT_HOA_HOC_001.json'), 'utf8')
  );
  const chemMock = pickFullMockExam([chem001], chem001.id);
  assert.equal(chemMock.durationSeconds, 3600, 'Chemistry mock exam must be 60 minutes (3600s)');
  const chemPerfectAnswers = {
    part1: Object.fromEntries(
      chemMock.part1Items.map((it, idx) => [
        idx,
        Object.fromEntries(it.statements.map((st) => [st.id, st.correctAnswer === 'TRUE' ? 'T' : 'F'])),
      ])
    ),
    part2Clusters: chemMock.part2Clusters.map((c) => ({
      tf: {},
      mcq: Object.fromEntries(c.mcq.map((q) => [q.id, q.correctAnswer])),
    })),
    part3: Object.fromEntries(
      chemMock.part3Items.map((it, idx) => [
        idx,
        Object.fromEntries(it.prompts.map((p) => [p.id, p.correctAnswer])),
      ])
    ),
    part4: Object.fromEntries(
      (chemMock.part4Item?.blanks || chem001.parts.part4[0].blanks).map((b, idx) => {
        const raw = String(b.correctAnswer);
        const formatted = idx % 2 === 0 ? ` ${raw.replace('.', ',')} ` : raw;
        return [b.id, formatted];
      })
    ),
  };
  const chemGraded = gradeMockExam(chemMock, chemPerfectAnswers);
  assert.equal(chemGraded.maxScore, 150);
  assert.equal(chemGraded.totalScore, 150);
  assert.equal(chemGraded.partBreakdown[0].maxScore, 54);
  assert.equal(chemGraded.partBreakdown[1].maxScore, 36);
  assert.equal(chemGraded.partBreakdown[2].maxScore, 30);
  assert.equal(chemGraded.partBreakdown[3].maxScore, 30);

  // End-to-end 60-min / 150-point Biology mock exam grading on DE_VSAT_SINH_HOC_001.json
  const bio001 = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public', 'exams', 'sinh-hoc', 'DE_VSAT_SINH_HOC_001.json'), 'utf8')
  );
  const bioMock = pickFullMockExam([bio001], bio001.id);
  assert.equal(bioMock.durationSeconds, 3600, 'Biology mock exam must be 60 minutes (3600s)');
  const bioPerfectAnswers = {
    part1: Object.fromEntries(
      bioMock.part1Items.map((it, idx) => [
        idx,
        Object.fromEntries(it.statements.map((st) => [st.id, st.correctAnswer === 'TRUE' ? 'T' : 'F'])),
      ])
    ),
    part2Clusters: bioMock.part2Clusters.map((c) => ({
      tf: {},
      mcq: Object.fromEntries(c.mcq.map((q) => [q.id, q.correctAnswer])),
    })),
    part3: Object.fromEntries(
      bioMock.part3Items.map((it, idx) => [
        idx,
        Object.fromEntries(it.prompts.map((p) => [p.id, p.correctAnswer])),
      ])
    ),
    part4: Object.fromEntries(
      (bioMock.part4Item?.blanks || bio001.parts.part4[0].blanks).map((b, idx) => {
        const raw = String(b.correctAnswer);
        const formatted = idx % 2 === 0 ? ` ${raw.replace('.', ',')} ` : raw;
        return [b.id, formatted];
      })
    ),
  };
  const bioGraded = gradeMockExam(bioMock, bioPerfectAnswers);
  assert.equal(bioGraded.maxScore, 150);
  assert.equal(bioGraded.totalScore, 150);
  assert.equal(bioGraded.partBreakdown[0].maxScore, 54);
  assert.equal(bioGraded.partBreakdown[1].maxScore, 36);
  assert.equal(bioGraded.partBreakdown[2].maxScore, 30);
  assert.equal(bioGraded.partBreakdown[3].maxScore, 30);

  console.log('PASS Test 8: shortAnswerGrader (comma/dot, spaces, negative, tolerance, integer) & 150pt Physics/Math/Chemistry/Biology scoring');
}

function testMathParserCurrencySafetyAndLatex() {
  // Pure currency strings must NOT trigger inline math
  const currencyCases = [
    'Free home delivery for orders over $25.',
    'Admission: $6 for students, $10 for adults; free for children under 10.',
    'Giá vé từ $50 đến $100 mỗi người.',
    'Budget range: $50-$100 per night.',
    'Refundable $20 deposit ("$20 cash deposit").',
    'Rent is $1,100 per month.',
    'Giá chỉ \\$50 hôm nay.',
  ];

  for (const sample of currencyCases) {
    const segs = parseMathSegments(sample);
    assert.equal(
      segs.every((s) => s.type === 'text'),
      true,
      `Currency string falsely parsed as math: "${sample}" -> ${JSON.stringify(segs)}`
    );
  }

  // Inline + display math parsing
  const physicsSegs = parseMathSegments('Cho $m = 2\\text{ kg}$ và $$W_đ = \\frac{1}{2}mv^2$$ (J).');
  assert.equal(physicsSegs.filter((s) => s.type === 'inline').length, 1);
  assert.equal(physicsSegs.filter((s) => s.type === 'display').length, 1);
  assert.equal(physicsSegs.find((s) => s.type === 'inline').content, 'm = 2\\text{ kg}');
  assert.equal(physicsSegs.find((s) => s.type === 'display').content, 'W_đ = \\frac{1}{2}mv^2');

  // Mixed currency + genuine inline math in the same sentence
  const mixedSegs = parseMathSegments('Vé giá $6, tính $x = 4\\cos(2\\pi t)$ cm.');
  assert.equal(mixedSegs.filter((s) => s.type === 'inline').length, 1);
  assert.equal(mixedSegs.find((s) => s.type === 'inline').content, 'x = 4\\cos(2\\pi t)');
  assert.ok(mixedSegs[0].content.includes('$6'));

  // Verify mhchem & V-SAT Chemistry notation renders cleanly
  const chemNotationSamples = [
    '$\\ce{^{210}_{84}Po -> ^{4}_{2}He + ^{206}_{82}Pb}$',
    '$\\ce{CH3COOH + C2H5OH <=>[H2SO4\ đặc,\ t^\circ] CH3COOC2H5 + H2O}$',
    '$\\ce{2Al2O3 ->[đpnc,\ cryolite] 4Al + 3O2 ^}$',
    'Ion $\\ce{Fe^{2+}}$, phức chất $\\ce{[Cu(NH3)4](OH)2}$, $\\Delta_r H^\\circ_{298} = -890{,}4\\text{ kJ}$, $\\Delta_f H^\\circ_{298}$, $E^\\circ_{\\text{Zn}^{2+}/\\text{Zn}} = -0{,}763\\text{ V}$.',
  ];
  for (const sample of chemNotationSamples) {
    const segs = parseMathSegments(sample);
    const mathSegs = segs.filter((s) => s.type !== 'text');
    assert.ok(mathSegs.length >= 1, `Expected chemistry math segments in "${sample}"`);
    for (const seg of mathSegs) {
      const rendered = katex.renderToString(seg.content, {
        displayMode: seg.type === 'display',
        throwOnError: true,
        strict: 'ignore',
      });
      assert.ok(rendered.includes('katex'));
    }
  }

  // Verify V-SAT Math notation renders cleanly in KaTeX without breaking currency filtering
  const mathNotationSamples = [
    '$$\\begin{cases} x = 1 + 2t \\\\ y = -3 + t \\\\ z = 2 - 4t \\end{cases}$$',
    'Cho $x \\in \\mathbb{R}$, $n \\in \\mathbb{N}^*$, $\\vec{u} = (1; 2; -1)$, $\\overrightarrow{AB}$.',
    'Tính $C_n^k$, $\\int_a^b f(x)\\,\\mathrm{d}x$, $P(\\overline{A})$, $\\lim_{x\\to 1} f(x)$ và góc $60^\\circ$.',
  ];
  for (const sample of mathNotationSamples) {
    const segs = parseMathSegments(sample);
    const mathSegs = segs.filter((s) => s.type !== 'text');
    assert.ok(mathSegs.length >= 1, `Expected math segments in "${sample}"`);
    for (const seg of mathSegs) {
      const rendered = katex.renderToString(seg.content, {
        displayMode: seg.type === 'display',
        throwOnError: true,
        strict: 'ignore',
      });
      assert.ok(rendered.includes('katex'));
    }
  }

  console.log('PASS Test 9: MathText parser (currency safety for $50/$100 + inline/display Math LaTeX + mhchem)');
}

function testMockExamAssemblerAndAnalyzerAcrossAll5Subjects() {
  const subjectsToTest = [
    { id: 'english', expectedQuestions: 25, expectedDuration: 3600, minExams: 20, minDistinctSources: 4 },
    { id: 'literature', expectedQuestions: 21, expectedDuration: 5400, minExams: 20, minDistinctSources: 4 },
    { id: 'math', expectedQuestions: 25, expectedDuration: 5400, minExams: 20, minDistinctSources: 4 },
    { id: 'physics', expectedQuestions: 25, expectedDuration: 3600, minExams: 20, minDistinctSources: 4 },
    { id: 'chemistry', expectedQuestions: 25, expectedDuration: 3600, minExams: 20, minDistinctSources: 4 },
    { id: 'biology', expectedQuestions: 25, expectedDuration: 3600, minExams: 1, minDistinctSources: 1, minTopics: 4 },
  ];

  // Deterministic LCG RNG for reproducible testing
  let seed = 20270515;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (const spec of subjectsToTest) {
    const genPath = path.join(process.cwd(), 'public', 'generated', 'exams', `${spec.id}.json`);
    const payload = JSON.parse(fs.readFileSync(genPath, 'utf8'));
    const subjectConfig = SUBJECT_MAP[spec.id];
    assert.ok(payload.exams.length >= spec.minExams, `${spec.id} should have >= ${spec.minExams} exams`);

    const assembled = assembleUniqueMockExam(payload.exams, subjectConfig, { rng });
    assert.ok(assembled, `assembleUniqueMockExam returned null for ${spec.id}`);
    assert.equal(assembled.isAssembledMock, true);
    assert.ok(assembled.assemblyRecipe, `${spec.id} assembled exam must include assemblyRecipe`);
    assert.equal(assembled.totalQuestions, spec.expectedQuestions, `${spec.id} totalQuestions mismatch`);
    assert.equal(assembled.durationSeconds, spec.expectedDuration, `${spec.id} durationSeconds mismatch`);
    assert.ok(
      assembled.distinctSourceCount >= spec.minDistinctSources,
      `${spec.id} should combine at least ${spec.minDistinctSources} distinct source exams, got ${assembled.distinctSourceCount}`
    );

    // Verify 100% deterministic reconstruction from assemblyRecipe
    const rebuilt = buildMockExamFromRecipe(payload.exams, subjectConfig, assembled.assemblyRecipe);
    assert.ok(rebuilt, `buildMockExamFromRecipe returned null for ${spec.id}`);
    assert.deepEqual(rebuilt, assembled, `${spec.id} rebuilt exam must match assembled exam 100%`);

    // Check unique question IDs and sequential numbering 1..N
    const seenIds = new Set();
    const seenNumbers = [];
    const checkUniqueId = (id, ctx) => {
      assert.ok(id, `Missing id at ${spec.id} ${ctx}`);
      assert.equal(seenIds.has(id), false, `Duplicate id ${id} in ${spec.id} ${ctx}`);
      seenIds.add(id);
    };
    const checkSvgAssetExists = (obj, ctx) => {
      if (!obj || typeof obj !== 'object') return;
      if (typeof obj.image === 'string' && obj.image.startsWith('/')) {
        const diskPath = path.join(process.cwd(), 'public', obj.image.replace(/^\/+/, ''));
        assert.ok(fs.existsSync(diskPath), `Missing SVG in assembled ${spec.id} (${ctx}): ${obj.image}`);
      }
      if (Array.isArray(obj.images)) {
        for (const im of obj.images) {
          if (typeof im?.url === 'string' && im.url.startsWith('/')) {
            const diskPath = path.join(process.cwd(), 'public', im.url.replace(/^\/+/, ''));
            assert.ok(fs.existsSync(diskPath), `Missing SVG in assembled ${spec.id} (${ctx}): ${im.url}`);
          }
        }
      }
    };

    for (const q of assembled.part1Items) {
      checkUniqueId(q.id, `p1-q${q.number}`);
      checkSvgAssetExists(q, `p1-q${q.number}`);
      seenNumbers.push(q.number);
    }
    const p2List =
      assembled.part2Clusters && assembled.part2Clusters.length > 0
        ? assembled.part2Clusters
        : assembled.part2Item
          ? [assembled.part2Item]
          : [];
    for (const c of p2List) {
      checkUniqueId(c.id, 'p2-cluster');
      checkSvgAssetExists(c, 'p2-cluster');
      for (const g of c.tfGroups || []) {
        checkUniqueId(g.id, `p2-tf-${g.number}`);
        seenNumbers.push(g.number);
      }
      for (const m of c.mcq || []) {
        checkUniqueId(m.id, `p2-mcq-${m.number}`);
        checkSvgAssetExists(m, `p2-mcq-${m.number}`);
        seenNumbers.push(m.number);
      }
    }
    for (const q of assembled.part3Items) {
      checkUniqueId(q.id, `p3-q${q.number}`);
      checkSvgAssetExists(q, `p3-q${q.number}`);
      seenNumbers.push(q.number);
    }
    assert.ok(assembled.part4Item, `${spec.id} missing part4Item`);
    checkUniqueId(assembled.part4Item.id, 'p4');
    checkSvgAssetExists(assembled.part4Item, 'p4');
    if (assembled.part4Item.type === 'essay') {
      seenNumbers.push(assembled.part4Item.number);
      assert.ok(assembled.part4Item.rubric, 'Literature assembled exam must preserve rubric');
    } else {
      for (const b of assembled.part4Item.blanks || []) {
        checkSvgAssetExists(b, `p4-q${b.number}`);
        seenNumbers.push(b.number);
      }
    }

    const expectedSeq = Array.from({ length: spec.expectedQuestions }, (_, i) => i + 1);
    assert.deepEqual(seenNumbers, expectedSeq, `${spec.id} question numbers must be sequential 1..${spec.expectedQuestions}`);

    // Simulate realistic mixed student answers (including 3/4 T/F traps in Part 1)
    const answers = createEmptyMockAnswers(spec.id, assembled);
    assembled.part1Items.forEach((item, idx) => {
      answers.part1[idx] = {};
      (item.statements || []).forEach((st, sIdx) => {
        const correct = String(st.correctAnswer || st.answer).toUpperCase().startsWith('T') ? 'T' : 'F';
        // Make first 3 items 4/4, next 2 items 3/4 (trap!), rest wrong
        if (idx < 3 || (idx < 5 && sIdx < 3)) {
          answers.part1[idx][st.id] = correct;
        } else {
          answers.part1[idx][st.id] = correct === 'T' ? 'F' : 'T';
        }
      });
    });

    const graded = gradeMockExam(assembled, answers);
    assert.equal(graded.maxScore, 150, `${spec.id} maxScore must be 150`);
    assert.ok(graded.totalScore >= 0 && graded.totalScore <= 150);

    const analysis = analyzeSubjectMockPerformance({
      exam: assembled,
      answers,
      result: graded,
      subjectConfig,
      elapsedSeconds: Math.round(spec.expectedDuration * 0.72),
      durationSeconds: spec.expectedDuration,
    });

    assert.equal(analysis.maxScore, 150);
    assert.equal(analysis.part1Distribution.full4, 3, `${spec.id} should detect 3 full 4/4 Part 1 items`);
    assert.equal(analysis.part1Distribution.threeOf4, 2, `${spec.id} should detect 2 three-of-4 Part 1 items`);
    assert.ok(
      analysis.topicStats.length >= (spec.minTopics || 2),
      `${spec.id} should classify >= ${spec.minTopics || 2} distinct topics, got ${analysis.topicStats.length}`
    );
    assert.ok(analysis.strengths.length >= 2, `${spec.id} should produce >= 2 specific strengths`);
    assert.ok(analysis.weaknesses.length >= 2, `${spec.id} should produce >= 2 specific weaknesses`);
    assert.ok(analysis.recommendations.length >= 3, `${spec.id} should produce >= 3 actionable recommendations`);
  }

  console.log('PASS Test 10: MockExamAssembler (unique 4-part assembly) & ExamAnalyzer verified across all 6 unlocked subjects');
}

function testChatMarkdownRendererAndKatexMhchem() {
  const stressInput = [
    '### Giải bài Pin điện hóa',
    '',
    'Tính suất điện động chuẩn: \\(E^{\\circ}_{\\text{pin}} = 1,593\\ \\text{V}\\) và **Đáp án $E^{\\circ}_{\\text{pin}} = 1,593\\ \\text{V}$:** hoàn toàn chính xác.',
    '',
    '\\[\\ce{Zn^{2+} + 2e- -> Zn(s)}\\]',
    '',
    'Số mol electron trao đổi:<br>Theo đề bài $\\frac{0,04}{2} = 0,02$ mol và biểu thức trần \\frac{0,04}{2} cũng được chuẩn hóa.',
    '',
    '> Lưu ý: $E^{\\circ}_{\\text{pin}} > 0$ nên phản ứng tự xảy ra.',
    '',
    '| Cực | Bán phản ứng |',
    '| --- | --- |',
    '| Cathode | \\(\\ce{Ag+ + e- -> Ag}\\)<br>Quá trình khử |',
    '| Anode | $\\ce{Zn -> Zn^{2+} + 2e-}$<br>Quá trình oxi hóa |',
    '',
    'Học phí ưu đãi từ $25 đến $100 (khoảng $50-$100 mỗi khóa).',
  ].join('\n');

  const html = renderChatMarkdownToHtml(stressInput);
  assert.ok(html.includes('class="katex"'), 'Rendered HTML must contain KaTeX elements');
  assert.ok(html.includes('class="katex-display"'), 'Rendered HTML must contain KaTeX display equation');
  assert.ok(html.includes('<blockquote>'), 'Rendered HTML must include blockquote');
  assert.ok(html.includes('<table>'), 'Rendered HTML must include table');
  assert.ok(html.includes('<br />'), 'Table cells & line breaks should render as clean <br /> tags');

  // Verify zero raw LaTeX delimiters or raw <br> text leaks in visible HTML (excluding KaTeX's internal <annotation>)
  const visibleHtml = html.replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/g, '');
  for (const forbidden of ['\\(', '\\)', '\\[', '\\]', '\\ce{', '\\frac{', '&lt;br']) {
    assert.equal(
      visibleHtml.includes(forbidden),
      false,
      `Rendered visible HTML leaked raw token "${forbidden}": ${visibleHtml}`
    );
  }

  // Verify currency safety ($25, $100, $50-$100 remain plain text, not math)
  const currencyTokens = parseInlineTokens('Học phí từ $25 đến $100 (từ $50-$100).');
  assert.equal(
    currencyTokens.every((tok) => tok.type === 'text'),
    true,
    `Currency tokens falsely parsed as math: ${JSON.stringify(currencyTokens)}`
  );
  assert.ok(html.includes('$25') && html.includes('$100') && html.includes('$50-$100'));

  // Verify multi-line normalization & block structure
  const blocks = parseChatBlocks(stressInput);
  assert.ok(blocks.some((b) => b.type === 'math-block'), 'Expected math-block from \\[...\\]');
  assert.ok(blocks.some((b) => b.type === 'blockquote'), 'Expected blockquote block');
  assert.ok(blocks.some((b) => b.type === 'table'), 'Expected table block');
  assert.equal(normalizeChatMarkdown('A<br/>B').includes('<br'), false);

  console.log('PASS Test 11: ChatMessageRenderer (KaTeX + mhchem, \\[...\\], \\(...\\), \\frac, <br>, blockquote, table & currency safety)');
}

function testMultiSubjectTutorPrompts() {
  const allSubjects = [
    'tieng-anh',
    'toan',
    'vat-ly',
    'hoa-hoc',
    'ngu-van',
    'sinh-hoc',
    'lich-su',
    'dia-li',
    'english',
    'math',
    'physics',
    'chemistry',
    'literature',
  ];

  for (const subj of allSubjects) {
    const prompt = buildTutorSystemPrompt(subj, {
      mode: 'explain',
      displayName: 'Minh Anh',
      exercise: { code: 'demo_01', item: { text: 'Sample' } },
    });

    const isEnglish = subj === 'tieng-anh' || subj === 'english';
    assert.equal(
      prompt.includes('Dịch sát nghĩa'),
      isEnglish,
      `Subject "${subj}" translation rule mismatch (expected isEnglish=${isEnglish})`
    );

    assert.ok(prompt.includes('Trợ lý ảo'), `Subject "${subj}" missing Trợ lý ảo identity`);
    assert.ok(prompt.includes('"mình"') && prompt.includes('"bạn"'), `Subject "${subj}" missing mình–bạn voice`);
    assert.ok(prompt.includes('$ ... $') && prompt.includes('$$ ... $$'), `Subject "${subj}" missing math formatting rules`);
    assert.ok(prompt.includes('<br>') && prompt.includes('bảng Markdown'), `Subject "${subj}" missing HTML/table rules`);

    for (const banned of ['Seonghyeon', 'CORTIS', 'anh Seonghyeon', 'trợ giảng']) {
      assert.equal(
        prompt.toLowerCase().includes(banned.toLowerCase()),
        false,
        `Subject "${subj}" prompt still contains banned term "${banned}"`
      );
    }
  }

  const chemPrompt = buildTutorSystemPrompt('hoa-hoc', { mode: 'explain', exercise: { code: 'hh1_e001_01', item: { text: 'Pin' } } });
  assert.ok(chemPrompt.includes('24,79 L/mol') && chemPrompt.includes('IUPAC') && chemPrompt.includes('\\ce{'));

  const mathPrompt = buildTutorSystemPrompt('toan', { mode: 'explain', exercise: { code: 'toan1_e001_01', item: { text: 'Hàm số' } } });
  assert.ok(mathPrompt.includes('phương pháp giải') && mathPrompt.includes('điều kiện'));

  const physPrompt = buildTutorSystemPrompt('vat-ly', { mode: 'explain', exercise: { code: 'vl1_e001_01', item: { text: 'Dao động' } } });
  assert.ok(physPrompt.includes('SI') && physPrompt.includes('đơn vị'));

  const litPrompt = buildTutorSystemPrompt('ngu-van', { mode: 'explain', exercise: { code: 'vtf_e001_01', item: { text: 'Thơ' } } });
  assert.ok(litPrompt.includes('NLXH 200 chữ') && litPrompt.includes('ngữ liệu'));

  const bioPrompt = buildTutorSystemPrompt('sinh-hoc', { mode: 'explain', exercise: { code: 'sh1_e001_01', item: { text: 'Di truyền' } } });
  assert.ok(
    bioPrompt.includes('quy ước gene') &&
      bioPrompt.includes('kiểu gene') &&
      bioPrompt.includes('tần số allele') &&
      !bioPrompt.includes('Dịch sát nghĩa')
  );

  const histPrompt = buildTutorSystemPrompt('lich-su', { mode: 'explain', exercise: { code: 'ls1_e001_01', item: { text: 'Lịch sử' } } });
  assert.ok(
    histPrompt.includes('bối cảnh lịch sử') &&
      histPrompt.includes('SGK GDPT 2018') &&
      histPrompt.includes('từ khóa trọng tâm') &&
      !histPrompt.includes('Dịch sát nghĩa')
  );

  const geoPrompt = buildTutorSystemPrompt('dia-li', { mode: 'explain', exercise: { code: 'dl1_e001_01', item: { text: 'Địa lí' } } });
  assert.ok(
    geoPrompt.includes('vùng địa lí') &&
      geoPrompt.includes('mật độ dân số') &&
      geoPrompt.includes('cách đọc biểu đồ') &&
      !geoPrompt.includes('Dịch sát nghĩa')
  );

  // Default explain user messages must only ask to translate for English
  assert.ok(buildDefaultExplainUserMessage('tieng-anh', 'tf_e001_01').includes('dịch sát nghĩa'));
  for (const nonEng of ['hoa-hoc', 'toan', 'vat-ly', 'ngu-van', 'sinh-hoc', 'lich-su', 'dia-li']) {
    const msg = buildDefaultExplainUserMessage(nonEng, 'test_01');
    assert.equal(msg.toLowerCase().includes('dịch'), false, `${nonEng} default user message must not ask to translate`);
  }

  console.log('PASS Test 12: Multi-subject buildTutorSystemPrompt & mình–bạn identity verified across all 8 subjects');
}

function testAssistantPreferenceLazyMigration() {
  // 1. resolveAssistantEnabled priority: assistantEnabled ?? seonghyeonEnabled ?? true
  assert.equal(resolveAssistantEnabled({ assistantEnabled: false, seonghyeonEnabled: true }), false);
  assert.equal(resolveAssistantEnabled({ assistantEnabled: true, seonghyeonEnabled: false }), true);
  assert.equal(resolveAssistantEnabled({ seonghyeonEnabled: false }), false);
  assert.equal(resolveAssistantEnabled({ seonghyeonEnabled: true }), true);
  assert.equal(resolveAssistantEnabled({}), true);
  assert.equal(resolveAssistantEnabled(undefined), true);

  // 2. localStorage lazy migration & cleanup
  const store = new Map([
    ['vsat_seonghyeon_enabled', 'false'],
    ['vsat_other_seonghyeon_cache', 'true'],
  ]);
  const mockStorage = {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };

  const prevWindow = globalThis.window;
  globalThis.window = { localStorage: mockStorage };
  try {
    const loaded = loadAssistantEnabled();
    assert.equal(loaded, false, 'loadAssistantEnabled must preserve legacy disabled state');
    assert.equal(store.get('vsat_assistant_enabled'), 'false');
    assert.equal(store.has('vsat_seonghyeon_enabled'), false);
    assert.equal(store.has('vsat_other_seonghyeon_cache'), false);

    store.set('vsat_seonghyeon_enabled', 'false');
    saveAssistantEnabled(true);
    assert.equal(store.get('vsat_assistant_enabled'), 'true');
    assert.equal(store.has('vsat_seonghyeon_enabled'), false);
    assert.equal(loadAssistantEnabled(), true);
  } finally {
    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
  }

  console.log('PASS Test 13: assistantEnabled preference fallback & localStorage lazy migration verified');
}

function testStudyStreakSystem() {
  // 1. UTC+7 boundary check: 16:59:59Z -> same day VN, 17:00:00Z -> next day VN
  assert.equal(getVietnamDateKey('2026-12-09T16:59:59.000Z'), '2026-12-09');
  assert.equal(getVietnamDateKey('2026-12-09T17:00:00.000Z'), '2026-12-10');

  // 2. Day 1 -> Day 2 -> Day 3 (unlock at 3 days) + same-day deduplication
  let state = createEmptyStreak();
  const day1Morning = new Date('2026-12-01T08:00:00+07:00');
  const day1Evening = new Date('2026-12-01T22:30:00+07:00');
  const day2 = new Date('2026-12-02T19:00:00+07:00');
  const day3 = new Date('2026-12-03T10:00:00+07:00');

  let r1 = recordStreakActivity(state, day1Morning);
  state = r1.streak;
  assert.equal(state.currentStreak, 1);
  assert.equal(r1.justUnlocked, false);
  let status1 = getEffectiveStreakStatus(state, day1Morning);
  assert.equal(status1.isUnlocked, false);
  assert.equal(status1.daysToUnlock, 2);

  // Another submission on Day 1 must keep streak at 1
  const r1Again = recordStreakActivity(state, day1Evening);
  state = r1Again.streak;
  assert.equal(r1Again.changed, false);
  assert.equal(state.currentStreak, 1);

  // Day 2 -> 2 (still locked)
  const r2 = recordStreakActivity(state, day2);
  state = r2.streak;
  assert.equal(r2.changed, true);
  assert.equal(state.currentStreak, 2);
  assert.equal(getEffectiveStreakStatus(state, day2).isUnlocked, false);
  assert.equal(getEffectiveStreakStatus(state, day2).daysToUnlock, 1);

  // Day 3 -> 3 (unlocked Tier 1 Ice Crystal!)
  const r3 = recordStreakActivity(state, day3);
  state = r3.streak;
  assert.equal(state.currentStreak, 3);
  assert.equal(r3.justUnlocked, true);
  assert.equal(r3.nextTier?.id, 'ice');
  const status3 = getEffectiveStreakStatus(state, day3);
  assert.equal(status3.isUnlocked, true);
  assert.equal(status3.tier?.id, 'ice');
  assert.equal(status3.nextTier?.id, 'cobalt');

  // 3. Tier thresholds (3, 7, 14, 30, 60)
  assert.equal(STREAK_TIERS.length, 5);
  assert.equal(getStreakTier(2), null);
  assert.equal(getStreakTier(3)?.id, 'ice');
  assert.equal(getStreakTier(6)?.id, 'ice');
  assert.equal(getStreakTier(7)?.id, 'cobalt');
  assert.equal(getStreakTier(13)?.id, 'cobalt');
  assert.equal(getStreakTier(14)?.id, 'emerald');
  assert.equal(getStreakTier(29)?.id, 'emerald');
  assert.equal(getStreakTier(30)?.id, 'gold');
  assert.equal(getStreakTier(59)?.id, 'gold');
  assert.equal(getStreakTier(60)?.id, 'prismatic');
  assert.equal(getStreakTier(120)?.id, 'prismatic');
  assert.equal(getNextStreakTier(60), null);

  // 4. Missed 1 full day (Day 4 missed, opened on Day 5) -> effectiveStreak resets to 0, bestStreak kept
  const day5 = new Date('2026-12-05T09:00:00+07:00');
  const brokenStatus = getEffectiveStreakStatus(state, day5);
  assert.equal(brokenStatus.effectiveStreak, 0);
  assert.equal(brokenStatus.isUnlocked, false);
  assert.equal(brokenStatus.bestStreak, 3);

  const resetRes = recordStreakActivity(state, day5);
  assert.equal(resetRes.streak.currentStreak, 1);
  assert.equal(resetRes.streak.bestStreak, 3);

  // 5. History derivation + disqualified proctored session exclusion
  const refNow = new Date('2026-12-09T18:00:00+07:00');
  const derived = deriveStreakFromHistory(
    {
      subjects: {
        english: {
          mock_history: [
            { submittedAt: '2026-12-06T20:00:00+07:00', score: 120 },
            { submittedAt: '2026-12-07T21:00:00+07:00', score: 130 },
          ],
        },
        math: {
          mock_history: [{ submittedAt: '2026-12-08T10:00:00+07:00', score: 110 }],
        },
      },
      proctoredHistory: [
        // Completed on Dec 9 -> extends streak to 4
        { status: 'completed', completedAt: '2026-12-09T11:00:00+07:00' },
        // Disqualified on Dec 10 (or Dec 5) must NOT count
        { status: 'disqualified', completedAt: '2026-12-05T11:00:00+07:00' },
      ],
    },
    refNow
  );
  assert.equal(derived.currentStreak, 4);
  assert.equal(derived.bestStreak, 4);
  assert.equal(derived.lastActiveDate, '2026-12-09');

  // Disqualified only -> streak remains 0
  const dqOnly = deriveStreakFromHistory(
    {
      subjects: {},
      proctoredHistory: [{ status: 'disqualified', completedAt: '2026-12-09T11:00:00+07:00' }],
    },
    refNow
  );
  assert.equal(dqOnly.currentStreak, 0);
  assert.equal(dqOnly.bestStreak, 0);

  // 6. Merge preserves bestStreak & fresher active streak
  const merged = mergeStreakData(
    { currentStreak: 2, bestStreak: 10, lastActiveDate: '2026-12-08' },
    { currentStreak: 4, bestStreak: 6, lastActiveDate: '2026-12-09' },
    refNow
  );
  assert.equal(merged.currentStreak, 4);
  assert.equal(merged.bestStreak, 10);
  assert.equal(merged.lastActiveDate, '2026-12-09');

  console.log('PASS Test 14: UTC+7 Streak system, 5 diamond tiers, reset & disqualified-mock exclusion verified');
}

function testUniversityCutoffsDataAndFiltering() {
  const expectedCodes = extractVsatUniversityCodesFromView();
  assert.equal(expectedCodes.length, 16);
  assert.equal(Object.keys(VSAT_UNIVERSITY_CUTOFFS).length, 16);

  const report = validateUniversityCutoffs(VSAT_UNIVERSITY_CUTOFFS, { expectedCodes });
  assert.equal(
    report.valid,
    true,
    `Cutoff validation failed: ${JSON.stringify(report.errors, null, 2)}`
  );
  assert.equal(report.errors.length, 0);

  for (const code of expectedCodes) {
    const entry = getUniversityCutoffByCode(code);
    assert.ok(entry, `Missing university cutoff entry for ${code}`);
    assert.deepEqual(entry.years, CUTOFF_YEARS);
    assert.equal(entry.scaleLabel, DEFAULT_SCALE_LABEL);
    assert.ok(typeof entry.methodNote === 'string' && entry.methodNote.length >= 20, `${code} missing methodNote`);
    assert.ok(Array.isArray(entry.sources) && entry.sources.length >= 1, `${code} missing sources`);
    assert.ok(Array.isArray(entry.majors) && entry.majors.length >= 9, `${code} should have >= 9 majors`);
    for (const major of entry.majors) {
      assert.ok(/^\d{7}$/.test(major.code), `${code} invalid major code ${major.code}`);
      assert.ok(typeof major.name === 'string' && major.name.trim().length > 0);
      assert.ok(Array.isArray(major.combinations) && major.combinations.length >= 1);
      for (const y of CUTOFF_YEARS) {
        const score = major.scores?.[y];
        assert.ok(
          score === null || (typeof score === 'number' && Number.isFinite(score) && score >= 10 && score <= 30),
          `${code} ${major.code} invalid 30-point score for ${y}: ${score}`
        );
      }
    }
  }

  // Verify accent-insensitive search on CTU & HUB
  assert.equal(stripVietnameseAccents('Công nghệ thông tin — ĐH Cần Thơ'), 'cong nghe thong tin — dh can tho');
  const ctuMajors = getUniversityCutoffByCode('CTU').majors;
  const itMatches = filterAndSortUniversityMajors(ctuMajors, { query: 'cong nghe thong tin' });
  assert.ok(itMatches.some((m) => m.code === '7480201'));

  const codeMatches = filterAndSortUniversityMajors(ctuMajors, { query: '7340120' });
  assert.equal(codeMatches.length, 1);
  assert.equal(codeMatches[0].code, '7340120');

  // Verify combination filter + sort order with 30-point scores & null values pushed last
  const combos = getUniversityCombinations(ctuMajors);
  assert.ok(combos.includes('A00'));
  const sortedDesc = filterAndSortUniversityMajors(ctuMajors, {
    combination: 'A00',
    sortBy: 'score-desc',
  });
  assert.ok(sortedDesc.length >= 2);
  const getEffectiveLatest = (m) => m.scores?.[2026] ?? m.scores?.[2025] ?? m.scores?.[2024] ?? null;
  for (let i = 1; i < sortedDesc.length; i += 1) {
    const prev = getEffectiveLatest(sortedDesc[i - 1]);
    const curr = getEffectiveLatest(sortedDesc[i]);
    if (prev !== null && curr !== null) {
      assert.ok(prev >= curr, `Expected ${prev} >= ${curr}`);
    }
  }

  // Verify MOET major group classification, fallback rules, filtering, and zero-slice modal
  assert.equal(MAJOR_GROUPS.length, 12);
  assert.equal(getMajorGroupId({ code: '7140209' }), 'su-pham');
  assert.equal(getMajorGroupId({ code: '7480201' }), 'cntt');
  assert.equal(getMajorGroupId({ code: '7340120' }), 'kinh-te');
  assert.equal(getMajorGroupId({ code: '7310101' }), 'kinh-te');
  assert.equal(getMajorGroupId({ code: '7310401' }), 'luat-xh');
  assert.equal(getMajorGroupId({ code: '7510303' }), 'ky-thuat');
  assert.equal(getMajorGroupId({ code: '7580101' }), 'kien-truc');
  assert.equal(getMajorGroupId({ code: '7380107' }), 'luat-xh');
  assert.equal(getMajorGroupId({ code: '7220201' }), 'ngon-ngu');
  assert.equal(getMajorGroupId({ code: '7720101' }), 'y-duoc');
  assert.equal(getMajorGroupId({ code: '7620109' }), 'nong-sinh');
  assert.equal(getMajorGroupId({ code: '7810103' }), 'du-lich');
  assert.equal(getMajorGroupId({ code: '7210403' }), 'nghe-thuat');
  assert.equal(getMajorGroupId({ code: '7460101' }), 'khac');
  assert.equal(getMajorGroupId({ code: '7510605' }), 'kinh-te');
  assert.equal(getMajorGroupId({ code: '7460108' }), 'cntt');
  assert.equal(getMajorGroupId({ code: '7310630' }), 'ngon-ngu');
  assert.equal(getMajorGroupId({ code: '7440102', group: 'khac' }), 'khac');
  assert.equal(getMajorGroupInfo('cntt').shortLabel, 'CNTT');

  // Verify multi-disciplinary universities exceed 10 majors and all majors resolve to valid groups
  assert.ok(ctuMajors.length > 40, `Expected CTU > 40 majors, got ${ctuMajors.length}`);
  assert.ok(getUniversityCutoffByCode('SGU').majors.length > 30);
  assert.ok(getUniversityCutoffByCode('HCMUTE').majors.length > 30);
  assert.ok(getUniversityCutoffByCode('UEH').majors.length > 30);
  assert.ok(getUniversityCutoffByCode('VLU').majors.length > 45);
  for (const code of expectedCodes) {
    const entry = getUniversityCutoffByCode(code);
    for (const major of entry.majors) {
      assert.ok(VALID_MAJOR_GROUP_IDS.has(getMajorGroupId(major)), `${code} ${major.code} invalid group`);
    }
    const uniGroups = getUniversityMajorGroups(entry.majors);
    assert.ok(uniGroups.length >= 1);
    assert.ok(uniGroups.every((g) => g.count > 0));
  }

  const ctuPedagogy = filterAndSortUniversityMajors(ctuMajors, { group: 'su-pham' });
  assert.ok(ctuPedagogy.length >= 15);
  assert.ok(ctuPedagogy.every((m) => getMajorGroupId(m) === 'su-pham'));
  const ctuGroupSearch = filterAndSortUniversityMajors(ctuMajors, { query: 'su pham' });
  assert.ok(ctuGroupSearch.length >= 15);
  const ctuCnttSearch = filterAndSortUniversityMajors(ctuMajors, { query: 'cntt' });
  assert.ok(ctuCnttSearch.some((m) => m.code === '7480201'));
  const groupedCtu = groupMajorsByCategory(ctuMajors);
  assert.equal(
    groupedCtu.reduce((acc, g) => acc + g.majors.length, 0),
    ctuMajors.length
  );
  assert.equal(verifyNoMajorSliceLimit(), true, 'UniversityCutoffModal.jsx must not contain .slice()');

  const withNullSort = filterAndSortUniversityMajors(
    [
      { code: '1', name: 'A', combinations: ['A00'], scores: { 2024: null, 2025: null, 2026: null } },
      { code: '2', name: 'B', combinations: ['A00'], scores: { 2024: 24.5, 2025: 22.8, 2026: 23.1 } },
      { code: '3', name: 'C', combinations: ['A00'], scores: { 2024: 26.2, 2025: 25.4, 2026: 25.9 } },
    ],
    { sortBy: 'score-asc' }
  );
  assert.deepEqual(
    withNullSort.map((m) => m.code),
    ['2', '3', '1']
  );

  // Verify trend computation on 30-point scale (including trailing null like UEH 2026)
  assert.deepEqual(getMajorTrend({ 2024: 26.36, 2025: 23.6, 2026: 24.53 }), {
    latestYear: 2026,
    latestScore: 24.53,
    prevYear: 2025,
    prevScore: 23.6,
    delta: 0.93,
    direction: 'up',
  });
  assert.deepEqual(getMajorTrend({ 2024: 27.1, 2025: 27.7, 2026: null }), {
    latestYear: 2025,
    latestScore: 27.7,
    prevYear: 2024,
    prevScore: 27.1,
    delta: 0.6,
    direction: 'up',
  });
  assert.equal(getMajorTrend({ 2024: 26.8, 2025: 26.5, 2026: null }).direction, 'down');
  assert.equal(getMajorTrend({ 2024: 15, 2025: 15, 2026: 15 }).direction, 'same');
  assert.equal(getMajorTrend({ 2024: null, 2025: null, 2026: 25.48 }).direction, 'none');

  // Negative tests: validator MUST catch 450/40-scale scores, <10 scores, bad/missing sources & fake interpolation
  const makeSyntheticEntry = (majors, overrides = {}) => ({
    FAKE: {
      code: 'FAKE',
      scaleLabel: DEFAULT_SCALE_LABEL,
      methodNote: 'Phương thức xét tuyển chuẩn thang điểm 30 đối chiếu kiểm thử.',
      sources: [{ label: 'Nguồn kiểm thử', url: 'https://example.edu.vn/tuyensinh' }],
      years: CUTOFF_YEARS,
      majors,
      ...overrides,
    },
  });

  const baseMajors = Array.from({ length: 8 }, (_, idx) => ({
    code: `734010${idx}`,
    name: `Ngành ${idx}`,
    combinations: ['A00'],
    scores: { 2024: 20 + idx * 0.25, 2025: 20.5 + idx * 0.25, 2026: 21 + idx * 0.25 },
  }));

  // 1. Constant-step interpolation (+0.5 every year across all 8 majors)
  const interpReport = validateUniversityCutoffs(makeSyntheticEntry(baseMajors), { expectedCodes: ['FAKE'] });
  assert.equal(interpReport.valid, false);
  assert.ok(interpReport.errors.some((e) => e.rule === 'CONSTANT_STEP_INTERPOLATION'));

  // 2. Artificial monotonic +5/+6 fake rise (even on 30-point scale e.g. +1.0 / +1.2)
  const monoMajors = Array.from({ length: 8 }, (_, idx) => ({
    code: `734020${idx}`,
    name: `Ngành mono ${idx}`,
    combinations: ['A00'],
    scores: {
      2024: 18 + idx * 0.3,
      2025: 19.2 + idx * 0.3 + (idx % 2 === 0 ? 0.1 : 0),
      2026: 20.5 + idx * 0.3,
    },
  }));
  const monoReport = validateUniversityCutoffs(makeSyntheticEntry(monoMajors), { expectedCodes: ['FAKE'] });
  assert.equal(monoReport.valid, false);
  assert.ok(monoReport.errors.some((e) => e.rule === 'ARTIFICIAL_UNIFORM_RISE'));

  // 3. 450-scale, 40-scale, <10 scores, and proxy/non-https sources
  const badScoresAndSources = makeSyntheticEntry(
    [
      { code: '7340301', name: 'A', combinations: ['A00'], scores: { 2024: 345, 2025: 25, 2026: 24 } },
      { code: '7340302', name: 'B', combinations: ['A00'], scores: { 2024: 34.5, 2025: 25, 2026: 24 } },
      { code: '7340303', name: 'C', combinations: ['A00'], scores: { 2024: 8.5, 2025: 22, 2026: 21 } },
      { code: '7340304', name: 'D', combinations: ['A00'], scores: { 2024: 24, 2025: 22, 2026: 23 } },
      { code: '7340305', name: 'E', combinations: ['A00'], scores: { 2024: 24, 2025: 22, 2026: 23 } },
      { code: '7340306', name: 'F', combinations: ['A00'], scores: { 2024: 24, 2025: 22, 2026: 23 } },
      { code: '7340307', name: 'G', combinations: ['A00'], scores: { 2024: 24, 2025: 22, 2026: 23 } },
      { code: '7340308', name: 'H', combinations: ['A00'], scores: { 2024: 24, 2025: 22, 2026: 23 } },
    ],
    {
      sources: [
        { label: 'Http', url: 'http://example.edu.vn' },
        { label: 'Redirect', url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc' },
      ],
    }
  );
  const badReport = validateUniversityCutoffs(badScoresAndSources, { expectedCodes: ['FAKE'] });
  assert.equal(badReport.valid, false);
  const badRules = new Set(badReport.errors.map((e) => e.rule));
  assert.ok(badRules.has('SCORE_OUT_OF_30_SCALE'));
  assert.ok(badRules.has('INVALID_SOURCE_URL'));
  assert.ok(badRules.has('PROXY_SOURCE_URL'));

  const badGroupEntry = makeSyntheticEntry(
    baseMajors.map((m, i) => ({
      ...m,
      group: i === 0 ? 'non-existent-group' : 'kinh-te',
      scores: { 2024: 20 + i * 0.2, 2025: 22 - i * 0.1, 2026: 21 + i * 0.15 },
    }))
  );
  const badGroupReport = validateUniversityCutoffs(badGroupEntry, { expectedCodes: ['FAKE'] });
  assert.equal(badGroupReport.valid, false);
  assert.ok(badGroupReport.errors.some((e) => e.rule === 'INVALID_MAJOR_GROUP'));

  console.log('PASS Test 15: 16/16 V-SAT university cutoffs (full catalogs, major groups, 30-point scale, 2024–2026) verified');
}

async function testDailyVisitTrackerUtc7AndSessionDedupe() {
  // 2026-12-10T17:30:00Z = 2026-12-11T00:30:00+07:00 (đã sang ngày mới ở Việt Nam)
  const utcLateEvening = Date.parse('2026-12-10T17:30:00.000Z');
  const utcBeforeMidnightVn = Date.parse('2026-12-10T16:59:59.000Z');

  assert.equal(getTodayVisitDateKey(utcBeforeMidnightVn), '2026-12-10');
  assert.equal(getTodayVisitDateKey(utcLateEvening), '2026-12-11');
  assert.equal(getVisitSessionStorageKey('2026-12-10'), 'vsat_visit_counted_2026-12-10');

  assert.equal(parseDailyVisitCount(null), 0);
  assert.equal(parseDailyVisitCount({ count: -5 }), 0);
  assert.equal(parseDailyVisitCount({ count: '42' }), 42);
  assert.equal(parseDailyVisitCount({ count: 17.9 }), 17);

  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
  };

  let writeCalls = 0;
  const writtenKeys = [];
  const writer = async (dateKey) => {
    writeCalls += 1;
    writtenKeys.push(dateKey);
  };

  // Lượt mở tab đầu tiên trong ngày 2026-12-10
  const r1 = await runSessionVisitTrack({
    nowMs: utcBeforeMidnightVn,
    storage: mockStorage,
    writeVisit: writer,
  });
  assert.equal(r1.counted, true);
  assert.equal(r1.dateKey, '2026-12-10');
  assert.equal(writeCalls, 1);

  // Bấm F5 nhiều lần trong cùng phiên & cùng ngày -> không tăng ảo
  const r2 = await runSessionVisitTrack({
    nowMs: utcBeforeMidnightVn,
    storage: mockStorage,
    writeVisit: writer,
  });
  assert.equal(r2.counted, false);
  assert.equal(r2.skipped, true);
  assert.equal(writeCalls, 1);

  // Sang ngày mới UTC+7 (00:30 VN) -> tính lượt mới
  const r3 = await runSessionVisitTrack({
    nowMs: utcLateEvening,
    storage: mockStorage,
    writeVisit: writer,
  });
  assert.equal(r3.counted, true);
  assert.equal(r3.dateKey, '2026-12-11');
  assert.equal(writeCalls, 2);
  assert.deepEqual(writtenKeys, ['2026-12-10', '2026-12-11']);

  // Fail-safe khi writeVisit lỗi (mất mạng / thiếu quyền rules) -> không throw, không gắn cờ đã đếm
  const rErr = await runSessionVisitTrack({
    nowMs: Date.parse('2026-12-12T05:00:00.000Z'),
    storage: mockStorage,
    writeVisit: async () => {
      throw new Error('permission-denied');
    },
  });
  assert.equal(rErr.counted, false);
  assert.equal(rErr.error, 'permission-denied');
  assert.equal(mockStorage.getItem('vsat_visit_counted_2026-12-12'), null);

  console.log('PASS Test 16: Daily visit tracker UTC+7 date boundary & session deduplication verified');
}

function testAdminOnlineUsersListAndNormalization() {
  const nowMs = Date.parse('2026-12-10T12:00:00.000Z');

  // 1. 0 user online -> onlineUsers === 0 và onlineList rỗng
  const emptyMetrics = computeUserMetrics(
    [
      { id: 'u-off', isOnline: false, lastActiveAt: nowMs - 10_000, displayName: 'Offline' },
      { id: 'u-stale', isOnline: true, lastActiveAt: nowMs - 6 * 60_000, displayName: 'Stale' },
      { id: 'u-no-ts', isOnline: true, displayName: 'NoTimestamp' },
    ],
    nowMs
  );
  assert.equal(emptyMetrics.totalUsers, 3);
  assert.equal(emptyMetrics.onlineUsers, 0);
  assert.deepEqual(emptyMetrics.onlineList, []);

  // 2. Fallback tên hiển thị: profile.name -> profile.displayName -> displayName -> profile.username -> username -> email prefix -> Người dùng ẩn danh
  assert.equal(
    normalizeOnlineUserDisplayName({
      profile: { name: '  Nguyễn Văn Đạt  ', displayName: 'Ignore', username: 'dat' },
      displayName: 'Ignore2',
      email: 'dat@vsat.local',
    }),
    'Nguyễn Văn Đạt'
  );
  assert.equal(
    normalizeOnlineUserDisplayName({
      profile: { name: '   ', displayName: 'Trần Minh Anh', username: 'minhanh' },
    }),
    'Trần Minh Anh'
  );
  assert.equal(
    normalizeOnlineUserDisplayName({
      profile: { displayName: 'undefined' },
      displayName: 'Lê Hoàng',
      username: 'hoang',
    }),
    'Lê Hoàng'
  );
  assert.equal(
    normalizeOnlineUserDisplayName({
      profile: { username: 'khoa_admin' },
      email: 'khoa@vsat.local',
    }),
    'khoa_admin'
  );
  assert.equal(
    normalizeOnlineUserDisplayName({
      username: 'hocsinh01',
      email: 'hocsinh01@vsat.local',
    }),
    'hocsinh01'
  );
  assert.equal(
    normalizeOnlineUserDisplayName({
      email: 'guest.user@gmail.com',
    }),
    'guest.user'
  );
  assert.equal(normalizeOnlineUserDisplayName({ displayName: '  ', email: '' }), 'Người dùng ẩn danh');

  // 3. Nhãn gói bản quyền
  assert.equal(resolveOnlineUserPlan({}, nowMs).label, 'Miễn phí');
  assert.equal(
    resolveOnlineUserPlan(
      { license: { plan: '1y', expiresAt: nowMs + 86_400_000 } },
      nowMs
    ).label,
    '1 năm'
  );
  assert.equal(
    resolveOnlineUserPlan({ license: { plan: 'lifetime', isLifetime: true } }, nowMs).label,
    'Trọn đời'
  );
  assert.equal(
    resolveOnlineUserPlan(
      { license: { plan: 'lifetime', isLifetime: true, planLabel: 'Vĩnh viễn' } },
      nowMs
    ).label,
    'Vĩnh viễn'
  );
  assert.equal(
    resolveOnlineUserPlan(
      { license: { plan: '1m', planLabel: '1 tháng', expiresAt: nowMs - 1000 } },
      nowMs
    ).label,
    'Hết hạn'
  );

  // 4. Thời gian hoạt động tương đối
  assert.equal(formatRelativeActiveTime(nowMs + 5000, nowMs), 'Vừa xong');
  assert.equal(formatRelativeActiveTime(nowMs - 30_000, nowMs), 'Vừa xong');
  assert.equal(formatRelativeActiveTime(nowMs - 60_000, nowMs), '1 phút trước');
  assert.equal(formatRelativeActiveTime(nowMs - 3 * 60_000 - 20_000, nowMs), '3 phút trước');

  // 5. Lọc online, sắp xếp mới nhất lên đầu và tìm kiếm không dấu
  const docs = [
    {
      id: 'u-older',
      isOnline: true,
      lastActiveAt: nowMs - 3 * 60_000,
      email: 'anh@vsat.local',
      profile: { displayName: 'Trần Minh Anh', username: 'minhanh' },
      license: { plan: '1y', planLabel: '1 năm', expiresAt: nowMs + 10_000_000 },
    },
    {
      id: 'u-newest',
      isOnline: true,
      lastActiveAt: nowMs - 20_000,
      email: 'khoa@vsat.local',
      isAdmin: true,
      profile: { name: 'Nguyễn Văn Đạt', username: 'khoa' },
      license: { plan: 'lifetime', isLifetime: true, planLabel: 'Vĩnh viễn' },
    },
    {
      id: 'u-noname',
      isOnline: true,
      lastActiveAt: nowMs - 90_000,
    },
    {
      id: 'u-offline',
      isOnline: false,
      lastActiveAt: nowMs - 10_000,
      displayName: 'Offline User',
    },
  ];

  const metrics = computeUserMetrics(docs, nowMs);
  assert.equal(metrics.totalUsers, 4);
  assert.equal(metrics.onlineUsers, 3);
  assert.deepEqual(
    metrics.onlineList.map((u) => u.id),
    ['u-newest', 'u-noname', 'u-older']
  );
  assert.equal(metrics.onlineList[0].lastActiveLabel, 'Vừa xong');
  assert.equal(metrics.onlineList[0].isAdmin, true);
  assert.equal(metrics.onlineList[0].planLabel, 'Vĩnh viễn');
  assert.equal(metrics.onlineList[1].displayName, 'Người dùng ẩn danh');
  assert.equal(metrics.onlineList[1].planLabel, 'Miễn phí');
  assert.equal(metrics.onlineList[1].lastActiveLabel, '1 phút trước');
  assert.equal(metrics.onlineList[2].secondaryLabel, '@minhanh · anh@vsat.local');
  assert.equal(metrics.onlineList[2].lastActiveLabel, '3 phút trước');

  const searchByVietnamese = filterOnlineUsers(metrics.onlineList, 'nguyen van dat');
  assert.deepEqual(
    searchByVietnamese.map((u) => u.id),
    ['u-newest']
  );
  const searchByEmail = filterOnlineUsers(metrics.onlineList, 'khoa@vsat');
  assert.deepEqual(
    searchByEmail.map((u) => u.id),
    ['u-newest']
  );

  console.log('PASS Test 17: Admin online users list, name normalization, sorting & search verified');
}

function testUpdateNoticePopupOnceAndNoAccumulation() {
  const store = new Map();
  const mockLocalStorage = {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(String(k), String(v));
    },
    removeItem(k) {
      store.delete(String(k));
    },
  };

  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: mockLocalStorage,
    dispatchEvent: () => true,
  };

  try {
    // 1. Version normalization & single source of truth
    assert.equal(normalizeVersion('V1.01'), '1.01');
    assert.equal(normalizeVersion('  v1.03 '), '1.03');
    assert.equal(normalizeVersion('1.00'), '1.00');
    assert.equal(normalizeVersion(null), '');
    assert.equal(formatVersionLabel('v1.03'), 'V1.03');
    assert.equal(
      getLatestChangelogVersion({
        currentVersion: 'V1.03',
        releases: [{ version: '1.02' }],
      }),
      '1.03'
    );
    assert.equal(
      getLatestChangelogVersion({
        releases: [{ version: 'v1.02' }, { version: '1.01' }],
      }),
      '1.02'
    );

    // 2. Do not auto-open before Firebase Auth provides a valid uid
    assert.equal(shouldAutoShowUpdatePopup('1.01', null), false);
    assert.equal(shouldAutoShowUpdatePopup('1.01', ''), false);

    // 3. Shown once per uid even if user closes tab right away & cloudSync purges vsat_* keys
    assert.equal(shouldAutoShowUpdatePopup('1.01', 'uid_A'), true);
    // Simulate auto-open immediately marking version as seen before user clicks Close
    saveLastSeenVersion('V1.01', 'uid_A');
    assert.equal(loadLastSeenVersion('uid_A'), '1.01');

    // Simulate reload + cloudSync hydration wiping non-preserved vsat_* keys
    mockLocalStorage.setItem('vsat_english_db', '{"completedCodes":[]}');
    mockLocalStorage.setItem('vsat_cloud_owner_uid', 'uid_A');
    purgeNonPreservedVsatKeys(mockLocalStorage);

    assert.equal(mockLocalStorage.getItem('vsat_english_db'), null);
    assert.equal(mockLocalStorage.getItem(getLastSeenVersionKey('uid_A')), '1.01');
    assert.equal(shouldAutoShowUpdatePopup('1.01', 'uid_A'), false);
    assert.equal(shouldAutoShowUpdatePopup('V1.01', 'uid_A'), false);

    // 4. Separate uids & legacy hide preference fallback
    assert.equal(shouldAutoShowUpdatePopup('1.01', 'uid_B'), true);
    mockLocalStorage.setItem(HIDE_UPDATE_POPUP_KEY, 'true');
    purgeNonPreservedVsatKeys(mockLocalStorage);
    assert.equal(mockLocalStorage.getItem(HIDE_UPDATE_POPUP_KEY), 'true');
    assert.equal(loadHideUpdatePopup('uid_C'), true);
    assert.equal(shouldAutoShowUpdatePopup('1.01', 'uid_C'), false);
    saveHideUpdatePopup(false, 'uid_C');
    assert.equal(mockLocalStorage.getItem(getHideUpdatePopupKey('uid_C')), 'false');
    assert.equal(loadHideUpdatePopup('uid_C'), false);
    assert.equal(shouldAutoShowUpdatePopup('1.01', 'uid_C'), true);

    // 5. No accumulation across multiple pushes (1.00 -> 1.03 jumps straight to 1.03 once)
    mockLocalStorage.removeItem(HIDE_UPDATE_POPUP_KEY);
    const multiReleaseChangelog = {
      currentVersion: '1.03',
      releases: [
        { version: '1.03', highlights: ['Tính năng 1.03'] },
        { version: '1.02', highlights: ['Tính năng 1.02'] },
        { version: '1.01', highlights: ['Tính năng 1.01'] },
        { version: '1.00', highlights: ['Tính năng 1.00'] },
      ],
    };
    saveLastSeenVersion('1.00', 'uid_A');
    const latest = getLatestChangelogVersion(multiReleaseChangelog);
    assert.equal(latest, '1.03');
    assert.equal(shouldAutoShowUpdatePopup(latest, 'uid_A'), true);
    saveLastSeenVersion(latest, 'uid_A');
    assert.equal(loadLastSeenVersion('uid_A'), '1.03');
    assert.equal(shouldAutoShowUpdatePopup(latest, 'uid_A'), false);
    // Ensure legacy global key does not leak across uids when owner changed
    mockLocalStorage.setItem(LAST_SEEN_VERSION_KEY, '1.03');
    assert.equal(loadLastSeenVersion('uid_D'), null);

    console.log('PASS Test 18: UpdateNoticeModal once-per-version & no-accumulation verified');
  } finally {
    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
  }
}

async function testApiEndpointsAuthRateLimitAndValidation() {
  const createMockRes = () => {
    const res = {
      statusCode: 200,
      headers: {},
      body: null,
      ended: false,
      setHeader(k, v) {
        this.headers[String(k).toLowerCase()] = String(v);
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        this.ended = true;
        return this;
      },
      end() {
        this.ended = true;
        return this;
      },
    };
    return res;
  };

  const makeThrowingBodyReq = (method = 'POST', headers = {}) => {
    const req = { method, headers };
    Object.defineProperty(req, 'body', {
      enumerable: true,
      get() {
        throw new SyntaxError('Unexpected end of JSON input');
      },
    });
    return req;
  };

  const endpoints = [
    { name: '/api/chat', handler: chatHandler },
    { name: '/api/grade-essay', handler: gradeEssayHandler },
    { name: '/api/admin-user', handler: adminUserHandler },
  ];

  // 1. All 3 endpoints reject missing / malformed / fake tokens with 401 before touching req.body
  const badHeaders = [
    {},
    { authorization: '' },
    { authorization: 'Basic dXNlcjpwYXNz' },
    { authorization: 'Bearer   ' },
    { authorization: 'Bearer fake-token' },
    { authorization: 'Bearer a.b.c' },
  ];

  for (const ep of endpoints) {
    // OPTIONS -> 204
    const optRes = createMockRes();
    await ep.handler({ method: 'OPTIONS', headers: {} }, optRes);
    assert.equal(optRes.statusCode, 204, `${ep.name} OPTIONS should return 204`);

    // GET -> 405
    const getRes = createMockRes();
    await ep.handler({ method: 'GET', headers: {} }, getRes);
    assert.equal(getRes.statusCode, 405, `${ep.name} GET should return 405`);

    for (const headers of badHeaders) {
      // Empty body
      const rEmpty = createMockRes();
      await ep.handler({ method: 'POST', headers, body: undefined }, rEmpty);
      assert.equal(rEmpty.statusCode, 401, `${ep.name} missing/bad auth (empty body) must return 401`);

      // Valid body
      const rValid = createMockRes();
      await ep.handler({ method: 'POST', headers, body: { action: 'status' } }, rValid);
      assert.equal(rValid.statusCode, 401, `${ep.name} missing/bad auth (valid body) must return 401`);

      // Throwing req.body getter (simulates Vercel @vercel/node crash on empty/invalid JSON)
      const rThrow = createMockRes();
      await ep.handler(makeThrowingBodyReq('POST', headers), rThrow);
      assert.equal(rThrow.statusCode, 401, `${ep.name} missing/bad auth (throwing req.body) must return 401, not 500`);
    }
  }

  // 2. /api/admin-user role & body checks via mocked verifyTokenFn
  const nonAdminRes = await handleAdminUserRequest(
    { action: 'status' },
    {
      authorizationHeader: 'Bearer valid-student-tok',
      verifyTokenFn: async () => ({ uid: 'student-1', email: 'student@vsat.local' }),
      adminDbOverride: {
        collection: () => ({
          doc: () => ({
            get: async () => ({ exists: true, data: () => ({ isAdmin: false }) }),
          }),
        }),
      },
    }
  );
  assert.equal(nonAdminRes.status, 403, 'Non-admin user must receive 403 Forbidden');

  const emptyBodyAdminRes = await handleAdminUserRequest(
    {},
    {
      authorizationHeader: 'Bearer valid-admin-tok',
      verifyTokenFn: async () => ({ uid: 'admin-1', email: 'khoa@vsat.local' }),
    }
  );
  assert.equal(emptyBodyAdminRes.status, 400, 'Admin with empty body must receive 400');

  const okAdminRes = await handleAdminUserRequest(
    { action: 'status' },
    {
      authorizationHeader: 'Bearer valid-admin-tok',
      verifyTokenFn: async () => ({ uid: 'admin-1', email: 'khoa@vsat.local' }),
    }
  );
  assert.equal(okAdminRes.status, 200);
  assert.equal(okAdminRes.data.ok, true);
  assert.equal(okAdminRes.data.configured, true);

  // 3. In-memory UID rate limiter (20/min)
  resetRateLimitStore();
  try {
    const baseNow = 1_700_000_000_000;
    for (let i = 0; i < 20; i += 1) {
      const check = checkUidRateLimit('uid-spam-test', {
        bucket: 'chat',
        maxRequests: 20,
        windowMs: 60_000,
        now: baseNow + i,
      });
      assert.equal(check.allowed, true, `Request #${i + 1} should be allowed`);
    }
    const blocked = checkUidRateLimit('uid-spam-test', {
      bucket: 'chat',
      maxRequests: 20,
      windowMs: 60_000,
      now: baseNow + 25,
    });
    assert.equal(blocked.allowed, false, '21st request within 60s must be rate-limited');
    assert.ok(blocked.retryAfterSeconds >= 1);

    const otherUser = checkUidRateLimit('uid-other-user', {
      bucket: 'chat',
      maxRequests: 20,
      windowMs: 60_000,
      now: baseNow + 25,
    });
    assert.equal(otherUser.allowed, true, 'Different UID should remain unaffected');
  } finally {
    resetRateLimitStore();
  }

  // 4. Input size/empty validation on handleChatRequest & handleGradeEssayRequest
  const emptyChatRes = await handleChatRequest({ messages: [] }, { geminiApiKey: 'dummy' });
  assert.equal(emptyChatRes.status, 400);

  const longChatRes = await handleChatRequest(
    { messages: [{ role: 'user', content: 'a'.repeat(4500) }] },
    { geminiApiKey: 'dummy' }
  );
  assert.equal(longChatRes.status, 400);

  const emptyEssayRes = await handleGradeEssayRequest({ essayText: '   ' }, { geminiApiKey: 'dummy' });
  assert.equal(emptyEssayRes.status, 400);

  const hugeEssayRes = await handleGradeEssayRequest(
    { essayText: 'x'.repeat(13000) },
    { geminiApiKey: 'dummy' }
  );
  assert.equal(hugeEssayRes.status, 400);

  console.log('PASS Test 19: API endpoint auth (401/403/400), rate limit (429), and input validation verified');
}

async function testClientAuthFetchRetry() {
  const prevFetch = globalThis.fetch;
  try {
    // 1. No logged-in user -> authFailed without firing network call
    registerFirebaseAuth({ currentUser: null });
    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      return new Response('{}', { status: 200 });
    };
    const noUserRes = await fetchWithFirebaseAuth('/api/chat', { method: 'POST' });
    assert.equal(noUserRes.authFailed, true);
    assert.equal(noUserRes.status, 401);
    assert.equal(noUserRes.errorMessageVi, AUTH_EXPIRED_MESSAGE_VI);
    assert.equal(fetchCalls, 0);

    // 2. Normal token attached + 401 once triggers getIdToken(true) and retries once -> 200
    const tokenCalls = [];
    const authHeadersSeen = [];
    registerFirebaseAuth({
      currentUser: {
        async getIdToken(forceRefresh) {
          tokenCalls.push(Boolean(forceRefresh));
          return forceRefresh ? 'fresh-token-2' : 'stale-token-1';
        },
      },
    });

    let attempt = 0;
    globalThis.fetch = async (_url, init) => {
      attempt += 1;
      authHeadersSeen.push(init?.headers?.Authorization || '');
      if (attempt === 1) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
      }
      return new Response(JSON.stringify({ reply: 'OK' }), { status: 200 });
    };

    const retryOk = await fetchWithFirebaseAuth('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(retryOk.ok, true);
    assert.equal(retryOk.authFailed, false);
    assert.equal(retryOk.status, 200);
    assert.deepEqual(tokenCalls, [false, true]);
    assert.deepEqual(authHeadersSeen, ['Bearer stale-token-1', 'Bearer fresh-token-2']);

    // 3. Double 401 stops after 1 refresh retry and returns friendly errorMessageVi
    let double401Calls = 0;
    globalThis.fetch = async () => {
      double401Calls += 1;
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    };
    const doubleFail = await fetchWithFirebaseAuth('/api/grade-essay', { method: 'POST' });
    assert.equal(doubleFail.authFailed, true);
    assert.equal(doubleFail.status, 401);
    assert.equal(doubleFail.errorMessageVi, AUTH_EXPIRED_MESSAGE_VI);
    assert.equal(double401Calls, 2);

    console.log('PASS Test 20: Client Firebase ID Token attachment & single 401 refresh-retry verified');
  } finally {
    registerFirebaseAuth(null);
    globalThis.fetch = prevFetch;
  }
}

function testEnglishPart2AscendingOrder() {
  // 1. All 50 generated English exams must have strictly sequential Part 2 numbers [8..15]
  const genEng = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public', 'generated', 'exams', 'english.json'), 'utf8')
  );
  for (const ex of genEng.exams) {
    const nums = [];
    for (const c of ex.parts?.part2 || []) {
      for (const g of c.tfGroups || []) nums.push(Number(g.number));
      for (const q of c.mcq || []) nums.push(Number(q.number));
    }
    assert.deepEqual(nums, [8, 9, 10, 11, 12, 13, 14, 15], `${ex.id} Part 2 numbers out of order: ${nums}`);
  }

  // 2. Intentionally scrambled Part 2 order is sorted at normalize, preview, UI entry, and grading layers
  const scrambledExam = {
    id: 'tieng-anh-scrambled',
    subjectId: 'english',
    subjectSlug: 'tieng-anh',
    title: 'Scrambled Part 2 Test',
    parts: {
      part1: [],
      part2: [
        {
          id: 'p2-scrambled',
          paragraphs: ['Passage'],
          tfGroups: [
            {
              id: 'q11',
              number: 11,
              paragraph: 2,
              statements: [{ id: 1, index: 1, text: 'S1', correctAnswer: 'TRUE', explanationVi: 'OK' }],
            },
            {
              id: 'q10',
              number: 10,
              paragraph: 1,
              statements: [{ id: 1, index: 1, text: 'S2', correctAnswer: 'FALSE', explanationVi: 'OK' }],
            },
          ],
          mcq: [
            { id: 'q15', number: 15, type: 'detail', question: 'Q15', options: { A: 'A', B: 'B', C: 'C', D: 'D' }, correctAnswer: 'D', explanationVi: 'OK' },
            { id: 'q8', number: 8, type: 'detail', question: 'Q8', options: { A: 'A', B: 'B', C: 'C', D: 'D' }, correctAnswer: 'A', explanationVi: 'OK' },
            { id: 'q12', number: 12, type: 'detail', question: 'Q12', options: { A: 'A', B: 'B', C: 'C', D: 'D' }, correctAnswer: 'B', explanationVi: 'OK' },
            { id: 'q9', number: 9, type: 'detail', question: 'Q9', options: { A: 'A', B: 'B', C: 'C', D: 'D' }, correctAnswer: 'C', explanationVi: 'OK' },
          ],
        },
      ],
      part3: [],
      part4: [],
    },
  };

  // Raw UI ordered entries on un-normalized scrambled cluster
  const rawEntries = getOrderedPart2Entries(scrambledExam.parts.part2[0]);
  assert.deepEqual(
    rawEntries.map((e) => Number(e.number)),
    [8, 9, 10, 11, 12, 15]
  );

  // Preview sections sorted ascending
  const previewSections = buildExamPreviewSections(scrambledExam, SUBJECT_MAP.english);
  const p2PreviewSection = previewSections.find((s) => s.title.includes('PART 2'));
  assert.deepEqual(
    p2PreviewSection.questions.map((q) => Number(q.number)),
    [8, 9, 10, 11, 12, 15]
  );

  // normalizeExamJsonRecord sorts tfGroups and mcq ascending
  const normalized = normalizeExamJsonRecord(scrambledExam, { fileName: 'DE_VSAT_TIENG_ANH_999.json' });
  assert.deepEqual(
    normalized.parts.part2[0].tfGroups.map((g) => g.number),
    [10, 11]
  );
  assert.deepEqual(
    normalized.parts.part2[0].mcq.map((q) => q.number),
    [8, 9, 12, 15]
  );

  // Grading remains keyed by id regardless of order
  const part2Grade = gradePart2(normalized.parts.part2[0], {
    tf: { q10: { 1: 'F' }, q11: { 1: 'T' } },
    mcq: { q8: 'A', q9: 'C', q12: 'B', q15: 'D' },
  });
  assert.equal(part2Grade.correct, 6);
  assert.equal(part2Grade.total, 6);

  console.log('PASS Test 21: English Part 2 ascending order & order-safe grading verified');
}

async function main() {
  testEnglishJsonSchemaAndValidator();
  testScienceJsonWithMediaAndShortAnswer();
  testLiteratureMatrixExtensionsAndRubric();
  testStrictValidatorCatchesDefects();
  await testJsonFirstWorkspaceSync();
  testRealRepoDataIntegrity();
  testWordCountAndAiGradeHardCaps();
  testShortAnswerGraderAndPhysicsScoring();
  testMathParserCurrencySafetyAndLatex();
  testMockExamAssemblerAndAnalyzerAcrossAll5Subjects();
  testChatMarkdownRendererAndKatexMhchem();
  testMultiSubjectTutorPrompts();
  testAssistantPreferenceLazyMigration();
  testStudyStreakSystem();
  testUniversityCutoffsDataAndFiltering();
  await testDailyVisitTrackerUtc7AndSessionDedupe();
  testAdminOnlineUsersListAndNormalization();
  testUpdateNoticePopupOnceAndNoAccumulation();
  await testApiEndpointsAuthRateLimitAndValidation();
  await testClientAuthFetchRetry();
  testEnglishPart2AscendingOrder();
  console.log('\nALL JSON-FIRST SCHEMA, VALIDATOR & SYNC TESTS PASSED!');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exitCode = 1;
});
