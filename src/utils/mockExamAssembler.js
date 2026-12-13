import { LITERATURE_MOCK_DURATION_SECONDS, MOCK_DURATION_SECONDS } from './mockExam.js';
import { sortByQuestionNumber } from './examStore.js';

const SUBJECT_CODE_MAP = {
  english: 'ANH',
  literature: 'VAN',
  math: 'TOAN',
  physics: 'LY',
  chemistry: 'HOA',
  biology: 'SINH',
  history: 'SU',
  geography: 'DIA',
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function shuffleWithRng(list, rng = Math.random) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateRandomCode(subjectId, rng = Math.random) {
  const prefix = SUBJECT_CODE_MAP[subjectId] || 'VSAT';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(rng() * chars.length)];
  }
  return `VSAT-${prefix}-${suffix}`;
}

function isCompleteExam(exam) {
  const p = exam?.parts;
  if (!p || typeof p !== 'object') return false;
  return (
    Array.isArray(p.part1) &&
    p.part1.length > 0 &&
    Array.isArray(p.part2) &&
    p.part2.length > 0 &&
    Array.isArray(p.part3) &&
    p.part3.length > 0 &&
    Array.isArray(p.part4) &&
    p.part4.length > 0
  );
}

function normalizeClusterTitle(title, clusterIndex) {
  if (typeof title !== 'string' || !title.trim()) return title;
  return title.replace(/^\s*Cụm\s*\d+\s*([:.\-–—])/i, `Cụm ${clusterIndex + 1}$1`);
}

function updateEnglishPart1Title(title, newNumber, assembledCode) {
  if (typeof title !== 'string' || !title.trim()) return `Câu ${newNumber}`;
  if (/^Question\s+\d+/i.test(title)) {
    return `Question ${newNumber} (${assembledCode})`;
  }
  return title;
}

function findExamByIdentifier(exams, identifier) {
  if (!identifier || !Array.isArray(exams)) return null;
  return (
    exams.find((e) => e && e.id === identifier) ||
    exams.find((e) => e && e.code === identifier) ||
    null
  );
}

/**
 * Shared deterministic builder used by both assembleUniqueMockExam and buildMockExamFromRecipe
 * so reconstructed history exams have bit-for-bit identical question IDs, numbering, media, and rubrics.
 */
function assembleFromSelectedParts({
  subjectId,
  subjectConfig,
  examId,
  assembledCode,
  examP1,
  part2ClusterEntries, // [{ exam, clusterIndex, cluster }]
  examP3,
  examP4,
}) {
  const sourceIdSet = new Set([examP1.id, examP3.id, examP4.id]);
  const part2SourceCodes = [];
  const part2ClusterSpecs = [];

  for (const entry of part2ClusterEntries) {
    sourceIdSet.add(entry.exam.id);
    const code = entry.exam.code || entry.exam.id;
    if (part2SourceCodes[part2SourceCodes.length - 1] !== code) {
      part2SourceCodes.push(code);
    }
    part2ClusterSpecs.push({
      examId: entry.exam.id,
      clusterIndex: entry.clusterIndex,
    });
  }

  let qNum = 1;

  // Part 1: Renumber & assign unique IDs
  const part1Items = deepClone(examP1.parts.part1).map((item, idx) => {
    const number = qNum;
    qNum += 1;
    return {
      ...item,
      id: `${examId}-p1-q${number}`,
      number,
      title:
        subjectId === 'english'
          ? updateEnglishPart1Title(item.title, number, assembledCode)
          : item.title,
      statements: (item.statements || []).map((st, sIdx) => ({
        ...st,
        id: st.id ?? sIdx + 1,
        index: st.index ?? sIdx + 1,
      })),
      _sourceExamCode: examP1.code || examP1.id,
      _partIndex: idx,
    };
  });

  // Part 2: Renumber tfGroups + mcq sequentially & assign unique IDs
  const selectedPart2Clusters = part2ClusterEntries.map((entry) => deepClone(entry.cluster));
  const renumberedPart2 = selectedPart2Clusters.map((cluster, cIdx) => {
    const tfGroups = sortByQuestionNumber(cluster.tfGroups || []).map((grp, gIdx) => {
      const number = qNum;
      qNum += 1;
      return {
        ...grp,
        id: `${examId}-p2-c${cIdx + 1}-tf${gIdx + 1}-q${number}`,
        number,
        statements: (grp.statements || []).map((st, sIdx) => ({
          ...st,
          id: st.id ?? sIdx + 1,
          index: st.index ?? sIdx + 1,
        })),
      };
    });

    const mcq = sortByQuestionNumber(cluster.mcq || []).map((q, mIdx) => {
      const number = qNum;
      qNum += 1;
      return {
        ...q,
        id: `${examId}-p2-c${cIdx + 1}-mcq${mIdx + 1}-q${number}`,
        number,
      };
    });

    const title =
      selectedPart2Clusters.length > 1
        ? normalizeClusterTitle(cluster.title, cIdx)
        : subjectId === 'english'
          ? `Reading Passage (${assembledCode})`
          : cluster.title;

    const sourceExam = part2ClusterEntries[cIdx]?.exam;
    return {
      ...cluster,
      id: `${examId}-p2-c${cIdx + 1}`,
      title,
      tfGroups,
      mcq,
      _sourceExamCode: sourceExam?.code || sourceExam?.id || '',
    };
  });

  // Part 3: Renumber & assign unique IDs
  const part3Items = deepClone(examP3.parts.part3).map((item, idx) => {
    const number = qNum;
    qNum += 1;
    return {
      ...item,
      id: `${examId}-p3-q${number}`,
      number,
      prompts: (item.prompts || []).map((p, pIdx) => ({
        ...p,
        id: p.id ?? pIdx + 1,
        index: p.index ?? pIdx + 1,
      })),
      _sourceExamCode: examP3.code || examP3.id,
      _partIndex: idx,
    };
  });

  // Part 4: Essay (Literature) or Cloze / Short Answer (5 blanks)
  const rawPart4 = deepClone(examP4.parts.part4[0]);
  let part4Item = null;
  if (rawPart4) {
    if (rawPart4.type === 'essay') {
      const number = qNum;
      qNum += 1;
      part4Item = {
        ...rawPart4,
        id: `${examId}-p4-q${number}`,
        number,
        _sourceExamCode: examP4.code || examP4.id,
      };
    } else {
      const blanks = (rawPart4.blanks || []).map((b, bIdx) => {
        const number = qNum;
        qNum += 1;
        return {
          ...b,
          // Keep b.id (1..5) stable for Cloze {{1}}..{{5}} placeholders and answer keying
          id: b.id ?? bIdx + 1,
          index: b.index ?? bIdx + 1,
          number,
        };
      });
      part4Item = {
        ...rawPart4,
        id: `${examId}-p4`,
        blanks,
        _sourceExamCode: examP4.code || examP4.id,
      };
    }
  }

  const totalQuestions = qNum - 1;
  const useClusters = renumberedPart2.length > 1 || subjectId === 'literature';
  const defaultDuration =
    subjectConfig?.mockDurationSeconds ||
    examP1.durationSeconds ||
    (subjectId === 'literature' || subjectId === 'math'
      ? LITERATURE_MOCK_DURATION_SECONDS
      : MOCK_DURATION_SECONDS);

  const assemblyRecipe = {
    v: 1,
    subjectId,
    examId,
    assembledCode,
    part1ExamId: examP1.id,
    part2ClusterSpecs,
    part3ExamId: examP3.id,
    part4ExamId: examP4.id,
  };

  return {
    id: examId,
    subjectId,
    isAssembledMock: true,
    assembledCode,
    assemblyRecipe,
    sourceExamId: examId,
    sourceExamCode: assembledCode,
    sourceExamTitle: `Đề thi thử tổng hợp (${assembledCode})`,
    partSources: {
      part1: examP1.code || examP1.id,
      part2: part2SourceCodes.join(' + '),
      part3: examP3.code || examP3.id,
      part4: examP4.code || examP4.id,
    },
    distinctSourceCount: sourceIdSet.size,
    totalQuestions,
    durationSeconds: defaultDuration,
    part1Items,
    ...(useClusters
      ? { part2Clusters: renumberedPart2, part2Item: null }
      : { part2Item: renumberedPart2[0] || null, part2Clusters: [] }),
    part3Items,
    part4Item,
  };
}

/**
 * Assemble a unique proctored mock exam by independently picking each of the 4 parts
 * from distinct source exams in the subject's bank (when >= 4 exams exist).
 * Preserves all media (SVG paths, images, tables, notes), KaTeX/mhchem, rubrics,
 * renumbers questions sequentially, guarantees unique React/DOM IDs, and returns
 * a compact assemblyRecipe for 100% exact history reconstruction.
 */
export function assembleUniqueMockExam(exams = [], subjectConfig = null, options = {}) {
  const rng = typeof options.rng === 'function' ? options.rng : Math.random;
  const validExams = (Array.isArray(exams) ? exams : []).filter(isCompleteExam);
  if (validExams.length === 0) return null;

  const subjectId =
    subjectConfig?.id || validExams[0]?.subjectId || 'english';
  const assembledCode = generateRandomCode(subjectId, rng);
  const uniqueSuffix = `${Date.now().toString(36)}-${Math.floor(rng() * 1e6).toString(36)}`;
  const examId = `proctored-${subjectId}-${assembledCode.toLowerCase()}-${uniqueSuffix}`;

  const shuffled = shuffleWithRng(validExams, rng);
  const pickAt = (idx) => shuffled[idx % shuffled.length];

  const examP1 = pickAt(0);
  const examP2Primary = pickAt(1);
  const examP3 = pickAt(2);
  const examP4 = pickAt(3);

  const primaryPart2 = examP2Primary.parts.part2;
  let part2ClusterEntries;

  if (primaryPart2.length > 1 && shuffled.length >= 5) {
    const examP2Secondary = shuffled.find(
      (e, idx) => idx >= 4 && Array.isArray(e.parts?.part2) && e.parts.part2.length >= 2
    );
    if (examP2Secondary) {
      part2ClusterEntries = [
        { exam: examP2Primary, clusterIndex: 0, cluster: primaryPart2[0] },
        { exam: examP2Secondary, clusterIndex: 1, cluster: examP2Secondary.parts.part2[1] },
      ];
    } else {
      part2ClusterEntries = primaryPart2.map((cluster, clusterIndex) => ({
        exam: examP2Primary,
        clusterIndex,
        cluster,
      }));
    }
  } else {
    part2ClusterEntries = primaryPart2.map((cluster, clusterIndex) => ({
      exam: examP2Primary,
      clusterIndex,
      cluster,
    }));
  }

  return assembleFromSelectedParts({
    subjectId,
    subjectConfig,
    examId,
    assembledCode,
    examP1,
    part2ClusterEntries,
    examP3,
    examP4,
  });
}

/**
 * Reconstruct 100% identically a previously assembled mock exam from static JSON exams
 * using the compact assemblyRecipe saved in proctored exam history.
 */
export function buildMockExamFromRecipe(exams = [], subjectConfig = null, recipe = null) {
  if (!recipe || typeof recipe !== 'object') return null;
  const validExams = (Array.isArray(exams) ? exams : []).filter(isCompleteExam);
  if (validExams.length === 0) return null;

  const examP1 = findExamByIdentifier(validExams, recipe.part1ExamId);
  const examP3 = findExamByIdentifier(validExams, recipe.part3ExamId);
  const examP4 = findExamByIdentifier(validExams, recipe.part4ExamId);
  if (!examP1 || !examP3 || !examP4) return null;

  const clusterSpecs = Array.isArray(recipe.part2ClusterSpecs) ? recipe.part2ClusterSpecs : [];
  if (clusterSpecs.length === 0) return null;

  const part2ClusterEntries = [];
  for (const spec of clusterSpecs) {
    const sourceExam = findExamByIdentifier(validExams, spec?.examId);
    const cIdx = Number.isInteger(spec?.clusterIndex) ? spec.clusterIndex : 0;
    const cluster = sourceExam?.parts?.part2?.[cIdx];
    if (!sourceExam || !cluster) return null;
    part2ClusterEntries.push({
      exam: sourceExam,
      clusterIndex: cIdx,
      cluster,
    });
  }

  const subjectId = recipe.subjectId || subjectConfig?.id || examP1.subjectId || 'english';
  const assembledCode =
    typeof recipe.assembledCode === 'string' && recipe.assembledCode.trim()
      ? recipe.assembledCode.trim()
      : `VSAT-${SUBJECT_CODE_MAP[subjectId] || 'VSAT'}-REV`;
  const examId =
    typeof recipe.examId === 'string' && recipe.examId.trim()
      ? recipe.examId.trim()
      : `proctored-${subjectId}-${assembledCode.toLowerCase()}`;

  return assembleFromSelectedParts({
    subjectId,
    subjectConfig,
    examId,
    assembledCode,
    examP1,
    part2ClusterEntries,
    examP3,
    examP4,
  });
}
