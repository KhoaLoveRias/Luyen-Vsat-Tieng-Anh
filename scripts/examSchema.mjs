import fs from 'node:fs';
import path from 'node:path';

export const EXAM_SCHEMA_VERSION = '2.0';

export const VALID_SUBJECT_SLUGS = [
  'tieng-anh',
  'ngu-van',
  'toan',
  'vat-ly',
  'vat-li',
  'hoa-hoc',
  'sinh-hoc',
  'lich-su',
  'dia-li',
];

export const VALID_TF_ANSWERS = ['TRUE', 'FALSE'];
export const VALID_MCQ_ANSWERS = ['A', 'B', 'C', 'D'];
export const VALID_MATCHING_ANSWERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function naturalSortFileNames(names = []) {
  return [...names].sort((a, b) =>
    String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
  );
}

export function extractExamNumberFromFileName(fileName = '', fallbackIndex = 1) {
  const match =
    String(fileName).match(/(\d{1,4})(?=\.(?:json|pdf)$|$)/i) ||
    String(fileName).match(/(\d{1,4})/);
  if (match) {
    return Number(match[1]);
  }
  return fallbackIndex;
}

export function normalizeExamJsonRecord(
  rawExam,
  { fileName = '', subject = null, subjectDir = '', fallbackIndex = 1 } = {}
) {
  if (!rawExam || typeof rawExam !== 'object' || Array.isArray(rawExam)) {
    return rawExam;
  }

  const slug = subject?.slug || subject?.examFolder || rawExam.subjectSlug || '';
  const examNumber = Number.isFinite(Number(rawExam.examNumber))
    ? Number(rawExam.examNumber)
    : extractExamNumberFromFileName(fileName, fallbackIndex);

  const normalized = {
    ...rawExam,
    examNumber,
  };

  if (!normalized.code && Number.isFinite(examNumber)) {
    normalized.code = `Đề ${String(examNumber).padStart(3, '0')}`;
  }
  if (!normalized.subjectId && subject?.id) {
    normalized.subjectId = subject.id;
  }
  if (!normalized.subjectSlug && !normalized.subject && slug) {
    normalized.subjectSlug = slug;
  }
  if (!Number.isFinite(Number(normalized.durationSeconds)) && subject?.mockDurationSeconds) {
    normalized.durationSeconds = subject.mockDurationSeconds;
  }
  if (!Number.isFinite(Number(normalized.totalQuestions)) && subject?.mockQuestionCount) {
    normalized.totalQuestions = subject.mockQuestionCount;
  }

  // Attach paired PDF download link (prioritizing pdf/<stem>.pdf over legacy root pdfUrl)
  if (fileName && subjectDir && slug) {
    const basePdfName = fileName.replace(/\.json$/i, '.pdf');
    if (basePdfName !== fileName) {
      const nestedPdfPath = path.join(subjectDir, 'pdf', basePdfName);
      const rootPdfPath = path.join(subjectDir, basePdfName);
      if (fs.existsSync(nestedPdfPath)) {
        normalized.fileName = basePdfName;
        normalized.pdfUrl = `/exams/${encodeURIComponent(slug)}/pdf/${encodeURIComponent(basePdfName)}`;
      } else if (!normalized.pdfUrl && fs.existsSync(rootPdfPath)) {
        normalized.fileName = normalized.fileName || basePdfName;
        normalized.pdfUrl = `/exams/${encodeURIComponent(slug)}/${encodeURIComponent(basePdfName)}`;
      }
    }
  }

  return normalized;
}
