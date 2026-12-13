import { SUBJECTS } from '../config/subjects.js';
import { registerDynamicExercises } from './exerciseLookup.js';

export const EMPTY_PRACTICE_BANK = {
  part1: [],
  part2: [],
  part3: [],
  part4: [],
};

export const EXAM_STORE_EVENT = 'vsat-exams-store-updated';

const cacheBySubject = new Map();
const inflightBySubject = new Map();
let manifestCache = null;
let manifestInflight = null;

export function normalizeTfValue(val) {
  if (val === true) return 'T';
  if (val === false) return 'F';
  if (val === null || val === undefined) return null;
  const s = String(val).trim().toUpperCase();
  if (s === 'T' || s === 'TRUE' || s === 'Đ' || s === 'ĐÚNG') return 'T';
  if (s === 'F' || s === 'FALSE' || s === 'S' || s === 'SAI') return 'F';
  return null;
}

export function getStatementAnswer(st) {
  return normalizeTfValue(st?.correctAnswer ?? st?.answer);
}

export function getExplanationVi(obj) {
  return obj?.explanationVi || obj?.explanation || '';
}

export function getPassageBodyText(item) {
  return item?.content ?? item?.text ?? item?.passage ?? '';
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

function getPart2ClusterMinNumber(cluster) {
  const nums = [
    ...(Array.isArray(cluster?.tfGroups) ? cluster.tfGroups : []),
    ...(Array.isArray(cluster?.mcq) ? cluster.mcq : []),
  ]
    .map((q) => Number(q?.number))
    .filter((n) => Number.isFinite(n));
  return nums.length > 0 ? Math.min(...nums) : null;
}

function sortPart2ClusterList(part2List = []) {
  if (!Array.isArray(part2List)) return [];
  return part2List
    .map((cluster, idx) => {
      if (!cluster || typeof cluster !== 'object') return { cluster, idx, minNum: null };
      const sortedCluster = {
        ...cluster,
        paragraphs: cleanPart2Paragraphs(cluster?.paragraphs, cluster?.content),
        ...(Array.isArray(cluster.tfGroups)
          ? { tfGroups: sortByQuestionNumber(cluster.tfGroups) }
          : {}),
        ...(Array.isArray(cluster.mcq) ? { mcq: sortByQuestionNumber(cluster.mcq) } : {}),
      };
      return {
        cluster: sortedCluster,
        idx,
        minNum: getPart2ClusterMinNumber(sortedCluster),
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

export function getOrderedPart2Entries(cluster) {
  if (!cluster || typeof cluster !== 'object') return [];
  const entries = [];
  let tieOrder = 0;

  for (const grp of Array.isArray(cluster.tfGroups) ? cluster.tfGroups : []) {
    if (!grp) continue;
    entries.push({
      kind: 'tf',
      item: grp,
      number: grp.number,
      tieOrder,
    });
    tieOrder += 1;
  }

  for (const q of Array.isArray(cluster.mcq) ? cluster.mcq : []) {
    if (!q) continue;
    entries.push({
      kind: 'mcq',
      item: q,
      number: q.number,
      tieOrder,
    });
    tieOrder += 1;
  }

  return entries.sort((a, b) => {
    const na = Number(a.number);
    const nb = Number(b.number);
    const aValid = Number.isFinite(na);
    const bValid = Number.isFinite(nb);
    if (aValid && bValid && na !== nb) return na - nb;
    if (aValid !== bValid) return aValid ? -1 : 1;
    return a.tieOrder - b.tieOrder;
  });
}

const PART2_CLUSTER_LABEL_RE =
  /^\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?\d+|Ngữ\s*liệu\s*\d+)\s*(?:[.:–—-]\s*)?$/i;

const PART2_CLUSTER_PREFIX_RE =
  /^\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?\d+|Ngữ\s*liệu\s*\d+)\b(?:\s*[•·–—:\-.]\s*|\s+(?=Đọc\b))?/i;

const PART2_LEAD_IN_RE =
  /^\s*Đọc\s+(?:đoạn\s+trích|văn\s+bản|ngữ\s+liệu|bài\s+viết|bài\s+thơ|đoạn\s+thơ|đoạn\s+văn)(?:\s+sau)?(?:\s+và\s+trả\s+lời[^:]{0,220}:|\s*[:.])\s*/i;

export function cleanPart2Paragraphs(rawParagraphs = [], fallbackContent = '') {
  const sourceList =
    Array.isArray(rawParagraphs) && rawParagraphs.length > 0
      ? rawParagraphs
      : typeof fallbackContent === 'string' && fallbackContent.trim()
        ? [fallbackContent]
        : [];
  if (sourceList.length === 0) return [];
  return sourceList
    .map((p) => {
      let text = String(p || '').trim();
      let prev = null;
      while (prev !== text) {
        prev = text;
        text = text
          .replace(/^\s*(?:PHẦN|PART)\s*(?:II|2)\b[^\n]*\n*/i, '')
          .replace(/^\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?\d+|Ngữ\s*liệu\s*\d+)\s*(?:[.:–—-]\s*)?(?:\n+|$)/i, '')
          .replace(PART2_CLUSTER_PREFIX_RE, '')
          .replace(PART2_LEAD_IN_RE, '')
          .trim();
      }
      return text;
    })
    .filter((p) => p && !PART2_CLUSTER_LABEL_RE.test(p));
}

export function buildExamPreviewSections(exam, subject = null) {
  if (!exam) return [];
  if (Array.isArray(exam.sections) && exam.sections.length > 0) {
    return exam.sections;
  }
  const parts = exam.parts;
  if (!parts) return [];

  const isEnglish = (exam.subjectId || subject?.id) === 'english';
  const isLiterature = (exam.subjectId || subject?.id) === 'literature';
  const pm = subject?.partMeta || {};
  const sections = [];

  if (Array.isArray(parts.part1) && parts.part1.length > 0) {
    sections.push({
      title: pm.part1?.mockTitle || (isEnglish ? 'PART 1. SHORT NOTICES & MESSAGES' : 'PHẦN I. ĐÚNG / SAI'),
      description: pm.part1?.subtitle || '',
      questions: parts.part1.map((it, idx) => ({
        number: it.number ?? idx + 1,
        type: 'tf',
        instruction: it.instruction || '',
        prompt: it.title || '',
        passageTitle: it.title || '',
        intro: it.intro || '',
        passage: getPassageBodyText(it),
        source: it.source || '',
        notes: it.notes,
        image: it.image,
        imageCaption: it.imageCaption,
        images: it.images,
        tables: it.tables,
        statements: (it.statements || []).map((st, sIdx) => ({
          label: st.label || String.fromCharCode(97 + sIdx),
          text: st.text,
          answer: getStatementAnswer(st) === 'T',
          explanationVi: getExplanationVi(st),
        })),
        explanation: (it.statements || [])
          .map((st, sIdx) => `${st.label || String.fromCharCode(97 + sIdx)}) ${getExplanationVi(st)}`)
          .filter(Boolean)
          .join('\n'),
      })),
    });
  }

  if (Array.isArray(parts.part2) && parts.part2.length > 0) {
    const p2Questions = [];
    for (const cluster of parts.part2) {
      for (const grp of cluster.tfGroups || []) {
        p2Questions.push({
          number: grp.number,
          type: 'tf',
          prompt: `Câu ${grp.number} (Đúng / Sai)`,
          statements: (grp.statements || []).map((st, sIdx) => ({
            label: st.label || String.fromCharCode(97 + sIdx),
            text: st.text,
            answer: getStatementAnswer(st) === 'T',
            explanationVi: getExplanationVi(st),
          })),
          explanation: (grp.statements || [])
            .map((st, sIdx) => `${st.label || String.fromCharCode(97 + sIdx)}) ${getExplanationVi(st)}`)
            .filter(Boolean)
            .join('\n'),
        });
      }
      for (const q of cluster.mcq || []) {
        p2Questions.push({
          number: q.number,
          type: 'mcq',
          instruction: q.instruction || '',
          passageTitle: q.title || '',
          intro: q.intro || '',
          prompt: q.question,
          passage: q.content || q.passage || q.quote || '',
          source: q.source || '',
          notes: q.notes,
          image: q.image,
          imageCaption: q.imageCaption,
          images: q.images,
          tables: q.tables,
          options: q.options,
          answer: q.correctAnswer ?? q.answer,
          explanation: getExplanationVi(q),
        });
      }
    }

    const passageEntries = parts.part2
      .map((c, idx) => {
        const cleaned = cleanPart2Paragraphs(c.paragraphs, c.content);
        const hasMedia = Boolean(
          c.image ||
            (Array.isArray(c.images) && c.images.length > 0) ||
            (Array.isArray(c.tables) && c.tables.length > 0)
        );
        if (cleaned.length === 0 && !hasMedia) return null;
        return {
          label: parts.part2.length > 1 ? `Cụm ${idx + 1}` : '',
          instruction: c.instruction || '',
          title: c.title || '',
          intro: c.intro || '',
          content: cleaned.join('\n\n'),
          paragraphs: cleaned,
          source: c.source || '',
          notes: c.notes,
          image: c.image,
          imageCaption: c.imageCaption,
          images: c.images,
          tables: c.tables,
        };
      })
      .filter(Boolean);

    const passageJoined = passageEntries
      .map((entry) => {
        const notesText = Array.isArray(entry.notes)
          ? entry.notes.filter(Boolean).join('\n')
          : typeof entry.notes === 'string' && entry.notes.trim()
            ? entry.notes.trim()
            : '';
        const body = notesText ? `${entry.content}\n\nChú thích:\n${notesText}` : entry.content;
        return entry.label ? `[${entry.label}] ${body}` : body;
      })
      .filter(Boolean)
      .join('\n\n');

    sections.push({
      title: pm.part2?.mockTitle || (isEnglish ? 'PART 2. ACADEMIC READING' : 'PHẦN II. TRẮC NGHIỆM 4 LỰA CHỌN'),
      description: pm.part2?.subtitle || '',
      passage: passageJoined,
      passages: passageEntries,
      questions: sortByQuestionNumber(p2Questions),
    });
  }

  if (Array.isArray(parts.part3) && parts.part3.length > 0) {
    sections.push({
      title: pm.part3?.mockTitle || (isEnglish ? 'PART 3. MATCHING 4×6' : 'PHẦN III. GHÉP NỐI 4×6'),
      description: pm.part3?.subtitle || '',
      questions: parts.part3.map((it, idx) => ({
        number: it.number ?? 16 + idx,
        type: 'matching',
        prompt: it.instruction,
        passageTitle: it.passageTitle || '',
        intro: it.intro || '',
        passage: it.content ?? it.passage ?? '',
        source: it.source || '',
        notes: it.notes,
        image: it.image,
        imageCaption: it.imageCaption,
        images: it.images,
        tables: it.tables,
        leftItems: (it.prompts || []).map((p) => ({ id: p.id, text: p.text })),
        rightOptions: it.options || {},
        answer: Object.fromEntries((it.prompts || []).map((p) => [p.id, p.correctAnswer ?? p.answer])),
        explanation: (it.prompts || [])
          .map((p) => `${p.id} → ${p.correctAnswer ?? p.answer}: ${getExplanationVi(p)}`)
          .join('\n'),
      })),
    });
  }

  if (Array.isArray(parts.part4) && parts.part4.length > 0) {
    const p4 = parts.part4[0];
    if (p4?.type === 'essay') {
      sections.push({
        title: pm.part4?.mockTitle || 'PHẦN IV. TỰ LUẬN VIẾT VĂN',
        description: pm.part4?.subtitle || '',
        questions: [
          {
            number: p4.number ?? 21,
            type: 'essay',
            instruction: p4.instruction || '',
            passageTitle: p4.title || '',
            intro: p4.intro || '',
            passage: p4.content || p4.leadInQuote || p4.passage || '',
            source: p4.source || p4.leadInSource || p4.quoteSource || '',
            notes: p4.notes,
            prompt: p4.prompt,
          },
        ],
      });
    } else if (p4) {
      sections.push({
        title: pm.part4?.mockTitle || (isEnglish ? 'PART 4. OPEN CLOZE' : 'PHẦN IV. TRẢ LỜI NGẮN'),
        description: pm.part4?.subtitle || '',
        passage: p4.content ?? p4.text ?? '',
        image: p4.image,
        imageCaption: p4.imageCaption,
        images: p4.images,
        tables: p4.tables,
        questions: (p4.blanks || []).map((b, idx) => ({
          number: b.number ?? 21 + idx,
          type: 'short',
          prompt: b.prompt || `Blank (${b.number ?? 21 + idx})`,
          unit: b.unit || '',
          image: b.image,
          imageCaption: b.imageCaption,
          images: b.images,
          tables: b.tables,
          notes: b.notes,
          answer:
            b.correctAnswer !== undefined && b.correctAnswer !== null
              ? `${b.correctAnswer}${b.unit ? ` ${b.unit}` : ''}`
              : b.answer ?? '—',
          explanation: getExplanationVi(b),
        })),
      });
    }
  }

  if (isLiterature && sections.length === 0) return [];
  return sections;
}

function createEmptySubjectData(subjectId) {
  return {
    subjectId,
    examCount: 0,
    exams: [],
    practice: {
      part1: [],
      part2: [],
      part3: [],
      part4: [],
    },
  };
}

function derivePracticeFromExams(exams = []) {
  const practice = {
    part1: [],
    part2: [],
    part3: [],
    part4: [],
  };
  for (const exam of exams) {
    const parts = exam?.parts;
    if (!parts) continue;
    if (Array.isArray(parts.part1)) practice.part1.push(...parts.part1);
    if (Array.isArray(parts.part2)) practice.part2.push(...parts.part2);
    if (Array.isArray(parts.part3)) practice.part3.push(...parts.part3);
    if (Array.isArray(parts.part4)) practice.part4.push(...parts.part4);
  }
  return practice;
}

function normalizeExamPart2(exam) {
  if (!exam?.parts || !Array.isArray(exam.parts.part2)) return exam;
  return {
    ...exam,
    parts: {
      ...exam.parts,
      part2: sortPart2ClusterList(exam.parts.part2),
    },
  };
}

function normalizeSubjectPayload(subjectId, raw) {
  if (!raw || typeof raw !== 'object') {
    return createEmptySubjectData(subjectId);
  }
  const exams = (Array.isArray(raw.exams) ? raw.exams : []).map(normalizeExamPart2);
  const hasCanonicalParts = exams.some((e) => e?.parts && typeof e.parts === 'object');
  const rawPractice = raw.practice || {};
  const practice = hasCanonicalParts
    ? derivePracticeFromExams(exams)
    : {
        part1: Array.isArray(rawPractice.part1) ? rawPractice.part1 : [],
        part2: sortPart2ClusterList(rawPractice.part2),
        part3: Array.isArray(rawPractice.part3) ? rawPractice.part3 : [],
        part4: Array.isArray(rawPractice.part4) ? rawPractice.part4 : [],
      };

  return {
    subjectId: raw.subjectId || subjectId,
    examCount: Number.isFinite(Number(raw.examCount)) ? Number(raw.examCount) : exams.length,
    exams,
    practice,
  };
}

export function getCachedExamManifest() {
  return manifestCache;
}

export function hasSubjectExamDataLoaded(subjectId) {
  return cacheBySubject.has(subjectId);
}

export async function loadExamManifest({ force = false } = {}) {
  if (!force && manifestCache) {
    return manifestCache;
  }

  if (!force && manifestInflight) {
    return manifestInflight;
  }

  const promise = (async () => {
    try {
      const res = await fetch('/generated/manifest.json', { cache: 'no-store' });
      if (!res.ok) {
        return manifestCache;
      }
      const json = await res.json().catch(() => null);
      if (!json || typeof json !== 'object' || !json.subjects || typeof json.subjects !== 'object') {
        return manifestCache;
      }
      manifestCache = json;
      return manifestCache;
    } catch {
      return manifestCache;
    } finally {
      manifestInflight = null;
    }
  })();

  manifestInflight = promise;
  return promise;
}

export function getCachedSubjectExamData(subjectId) {
  return cacheBySubject.get(subjectId) || createEmptySubjectData(subjectId);
}

export async function loadSubjectExamData(subjectId, { force = false } = {}) {
  if (!subjectId) return createEmptySubjectData('');

  if (!force && cacheBySubject.has(subjectId)) {
    return cacheBySubject.get(subjectId);
  }

  if (!force && inflightBySubject.has(subjectId)) {
    return inflightBySubject.get(subjectId);
  }

  if (
    !force &&
    manifestCache?.subjects?.[subjectId] &&
    Number(manifestCache.subjects[subjectId].examCount) === 0
  ) {
    const empty = createEmptySubjectData(subjectId);
    cacheBySubject.set(subjectId, empty);
    registerDynamicExercises(subjectId, empty.practice, { replace: true });
    return empty;
  }

  const promise = (async () => {
    try {
      const res = await fetch(`/generated/exams/${encodeURIComponent(subjectId)}.json`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        return cacheBySubject.get(subjectId) || createEmptySubjectData(subjectId);
      }
      const json = await res.json().catch(() => null);
      if (!json || typeof json !== 'object' || Array.isArray(json)) {
        return cacheBySubject.get(subjectId) || createEmptySubjectData(subjectId);
      }
      const normalized = normalizeSubjectPayload(subjectId, json);
      cacheBySubject.set(subjectId, normalized);
      registerDynamicExercises(subjectId, normalized.practice, { replace: true });
      return normalized;
    } catch {
      return cacheBySubject.get(subjectId) || createEmptySubjectData(subjectId);
    } finally {
      inflightBySubject.delete(subjectId);
    }
  })();

  inflightBySubject.set(subjectId, promise);
  return promise;
}

export async function loadAllActiveSubjectsData({ force = false } = {}) {
  const activeSubjects = SUBJECTS.filter((s) => !s.locked || Boolean(s.examFolder));
  const results = await Promise.all(
    activeSubjects.map((s) => loadSubjectExamData(s.id, { force }))
  );
  const map = {};
  for (const data of results) {
    if (data?.subjectId) {
      map[data.subjectId] = data;
    }
  }
  return map;
}

export function subscribeExamsUpdated(callback) {
  if (typeof callback !== 'function') return () => {};

  const handleCustomEvent = () => callback();
  if (typeof window !== 'undefined') {
    window.addEventListener(EXAM_STORE_EVENT, handleCustomEvent);
  }

  let hmrHandler = null;
  if (import.meta?.hot) {
    hmrHandler = () => {
      cacheBySubject.clear();
      manifestCache = null;
      callback();
    };
    import.meta.hot.on('vsat:exams-updated', hmrHandler);
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(EXAM_STORE_EVENT, handleCustomEvent);
    }
    if (import.meta?.hot && hmrHandler && typeof import.meta.hot.off === 'function') {
      import.meta.hot.off('vsat:exams-updated', hmrHandler);
    }
  };
}
