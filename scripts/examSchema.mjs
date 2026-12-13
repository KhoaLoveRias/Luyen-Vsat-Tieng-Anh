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

export function sortByQuestionNumber(items = []) {
  if (!Array.isArray(items) || items.length <= 1) {
    return Array.isArray(items) ? [...items] : [];
  }
  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const na = Number(a.item?.number);
      const nb = Number(b.item?.number);
      const aValid = Number.isFinite(na);
      const bValid = Number.isFinite(nb);
      if (aValid && bValid && na !== nb) return na - nb;
      if (aValid !== bValid) return aValid ? -1 : 1;
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

function getClusterMinQuestionNumber(cluster) {
  const nums = [
    ...(Array.isArray(cluster?.tfGroups) ? cluster.tfGroups : []),
    ...(Array.isArray(cluster?.mcq) ? cluster.mcq : []),
  ]
    .map((q) => Number(q?.number))
    .filter((n) => Number.isFinite(n));
  return nums.length > 0 ? Math.min(...nums) : null;
}

export function sortPart2Clusters(part2 = []) {
  if (!Array.isArray(part2)) return [];
  return part2
    .map((cluster, idx) => {
      if (!cluster || typeof cluster !== 'object') return { cluster, idx, minNum: null };
      const sortedCluster = {
        ...cluster,
        ...(Array.isArray(cluster.tfGroups)
          ? { tfGroups: sortByQuestionNumber(cluster.tfGroups) }
          : {}),
        ...(Array.isArray(cluster.mcq) ? { mcq: sortByQuestionNumber(cluster.mcq) } : {}),
      };
      return {
        cluster: sortedCluster,
        idx,
        minNum: getClusterMinQuestionNumber(sortedCluster),
      };
    })
    .sort((a, b) => {
      if (a.minNum !== null && b.minNum !== null && a.minNum !== b.minNum) {
        return a.minNum - b.minNum;
      }
      if ((a.minNum !== null) !== (b.minNum !== null)) {
        return a.minNum !== null ? -1 : 1;
      }
      return a.idx - b.idx;
    })
    .map((entry) => entry.cluster);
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

  if (Array.isArray(normalized.parts?.part2)) {
    normalized.parts = {
      ...normalized.parts,
      part2: sortPart2Clusters(normalized.parts.part2),
    };
  }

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
