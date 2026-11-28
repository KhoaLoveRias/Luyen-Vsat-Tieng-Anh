import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CHUNKS_DIR = path.join(ROOT, 'src', 'data', 'chunks');
const OUT_FILE = path.join(ROOT, 'src', 'data', 'vsatBank.json');

const CHUNK_MAP = {
  part1: [
    'p1_extracted_04_05.json',
    'p1_extracted_06_07.json',
    'p1_new.json',
    'p1_new_2.json',
    'p1_new_3.json',
    'p1_new_4.json',
  ],
  part2: [
    'p2_extracted.json',
    'p2_new_1.json',
    'p2_new_2.json',
    'p2_new_3.json',
    'p2_new_4.json',
    'p2_new_5.json',
    'p2_new_6.json',
    'p2_new_7.json',
    'p2_new_8.json',
    'p2_new_9.json',
  ],
  part3: [
    'p3_extracted_04_05.json',
    'p3_extracted_06_07.json',
    'p3_new.json',
    'p3_new_2.json',
    'p3_new_3.json',
  ],
  part4: [
    'p4_extracted.json',
    'p4_new_1.json',
    'p4_new_2.json',
    'p4_new_3.json',
    'p4_new_4.json',
  ],
};

const VALID_P1_KINDS = new Set([
  'notice',
  'advertisement',
  'schedule',
  'rental',
  'email',
  'announcement',
]);

const VALID_P2_MCQ_TYPES = new Set([
  'vocabulary',
  'reference',
  'insertion',
  'detail',
  'not-mentioned',
  'paragraph-summary',
  'inference',
  'passage-summary',
]);

const VALID_P3_CATEGORIES = new Set([
  'social',
  'cause-effect',
  'inversion-conditional',
  'relative-clause',
  'cleft',
]);

function assert(cond, msg) {
  if (!cond) {
    throw new Error(msg);
  }
}

function isNonEmptyStr(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function countWords(text) {
  return text
    .replace(/\[(?:I|II|III|IV)\]/g, ' ')
    .replace(/\{\{\d+\}\}/g, ' word ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function validatePart1Item(item, seenIds) {
  const ctx = `[Part 1 | ${item?.id ?? 'unknown'}]`;
  assert(item && typeof item === 'object', `${ctx} Item must be an object`);
  assert(isNonEmptyStr(item.id), `${ctx} Missing id`);
  assert(!seenIds.has(item.id), `${ctx} Duplicate id`);
  seenIds.add(item.id);

  assert(isNonEmptyStr(item.source), `${ctx} Missing source`);
  assert(VALID_P1_KINDS.has(item.kind), `${ctx} Invalid kind: ${item.kind}`);
  assert(isNonEmptyStr(item.title), `${ctx} Missing title`);
  assert(isNonEmptyStr(item.text), `${ctx} Missing text`);
  assert(Array.isArray(item.statements) && item.statements.length === 4, `${ctx} Must have 4 statements`);

  item.statements.forEach((st, idx) => {
    const sCtx = `${ctx} statement #${idx + 1}`;
    assert(st.id === idx + 1, `${sCtx} Expected id ${idx + 1}, got ${st.id}`);
    assert(isNonEmptyStr(st.text), `${sCtx} Missing text`);
    assert(st.answer === 'T' || st.answer === 'F', `${sCtx} Invalid answer: ${st.answer}`);
    assert(isNonEmptyStr(st.hint), `${sCtx} Missing Vietnamese hint`);
    assert(isNonEmptyStr(st.explanation), `${sCtx} Missing Vietnamese explanation`);
  });
}

function validatePart2Item(item, seenIds, warnings) {
  const ctx = `[Part 2 | ${item?.id ?? 'unknown'}]`;
  assert(item && typeof item === 'object', `${ctx} Item must be an object`);
  assert(isNonEmptyStr(item.id), `${ctx} Missing id`);
  assert(!seenIds.has(item.id), `${ctx} Duplicate id`);
  seenIds.add(item.id);

  assert(isNonEmptyStr(item.source), `${ctx} Missing source`);
  assert(isNonEmptyStr(item.title), `${ctx} Missing title`);
  assert(Array.isArray(item.paragraphs) && item.paragraphs.length >= 3, `${ctx} Must have at least 3 paragraphs`);
  item.paragraphs.forEach((p, idx) => {
    assert(isNonEmptyStr(p), `${ctx} Paragraph ${idx + 1} is empty`);
  });

  const fullText = item.paragraphs.join(' ');
  for (const marker of ['[I]', '[II]', '[III]', '[IV]']) {
    assert(fullText.includes(marker), `${ctx} Passage missing insertion marker ${marker}`);
  }

  const wc = countWords(fullText);
  if (item.source === 'Biên soạn mới' && (wc < 285 || wc > 420)) {
    warnings.push(`${ctx} Word count ${wc} is outside recommended 300–400 range`);
  }

  assert(Array.isArray(item.tfGroups) && item.tfGroups.length === 2, `${ctx} Must have 2 tfGroups`);
  item.tfGroups.forEach((grp, gIdx) => {
    const gCtx = `${ctx} tfGroup #${gIdx + 1}`;
    assert(isNonEmptyStr(grp.id), `${gCtx} Missing id`);
    assert(typeof grp.number === 'number', `${gCtx} Missing numeric number`);
    assert(
      Number.isInteger(grp.paragraph) && grp.paragraph >= 1 && grp.paragraph <= item.paragraphs.length,
      `${gCtx} Invalid paragraph index ${grp.paragraph}`
    );
    assert(Array.isArray(grp.statements) && grp.statements.length === 4, `${gCtx} Must have 4 statements`);
    grp.statements.forEach((st, sIdx) => {
      assert(st.id === sIdx + 1, `${gCtx} Statement id mismatch`);
      assert(isNonEmptyStr(st.text), `${gCtx} Statement ${sIdx + 1} missing text`);
      assert(st.answer === 'T' || st.answer === 'F', `${gCtx} Statement ${sIdx + 1} invalid answer`);
      assert(isNonEmptyStr(st.hint), `${gCtx} Statement ${sIdx + 1} missing hint`);
      assert(isNonEmptyStr(st.explanation), `${gCtx} Statement ${sIdx + 1} missing explanation`);
    });
  });

  assert(Array.isArray(item.mcq) && item.mcq.length === 6, `${ctx} Must have 6 mcq questions`);
  item.mcq.forEach((q, qIdx) => {
    const qCtx = `${ctx} mcq #${qIdx + 1}`;
    assert(isNonEmptyStr(q.id), `${qCtx} Missing id`);
    assert(q.number === 10 + qIdx, `${qCtx} Expected number ${10 + qIdx}, got ${q.number}`);
    assert(VALID_P2_MCQ_TYPES.has(q.type), `${qCtx} Invalid type: ${q.type}`);
    assert(isNonEmptyStr(q.question), `${qCtx} Missing question text`);
    assert(q.options && typeof q.options === 'object', `${qCtx} Missing options`);
    for (const key of ['A', 'B', 'C', 'D']) {
      assert(isNonEmptyStr(q.options[key]), `${qCtx} Missing option ${key}`);
    }
    assert(['A', 'B', 'C', 'D'].includes(q.answer), `${qCtx} Invalid answer ${q.answer}`);
    assert(isNonEmptyStr(q.hint), `${qCtx} Missing hint`);
    assert(isNonEmptyStr(q.explanation), `${qCtx} Missing explanation`);
  });
}

function validatePart3Item(item, seenIds) {
  const ctx = `[Part 3 | ${item?.id ?? 'unknown'}]`;
  assert(item && typeof item === 'object', `${ctx} Item must be an object`);
  assert(isNonEmptyStr(item.id), `${ctx} Missing id`);
  assert(!seenIds.has(item.id), `${ctx} Duplicate id`);
  seenIds.add(item.id);

  assert(isNonEmptyStr(item.source), `${ctx} Missing source`);
  assert(VALID_P3_CATEGORIES.has(item.category), `${ctx} Invalid category: ${item.category}`);
  assert(isNonEmptyStr(item.instruction), `${ctx} Missing instruction`);
  assert(item.options && typeof item.options === 'object', `${ctx} Missing options`);
  const optKeys = ['A', 'B', 'C', 'D', 'E', 'F'];
  for (const key of optKeys) {
    assert(isNonEmptyStr(item.options[key]), `${ctx} Missing option ${key}`);
  }

  assert(Array.isArray(item.prompts) && item.prompts.length === 4, `${ctx} Must have 4 prompts`);
  const usedAnswers = new Set();
  item.prompts.forEach((p, idx) => {
    const pCtx = `${ctx} prompt #${idx + 1}`;
    assert(p.id === idx + 1, `${pCtx} Expected id ${idx + 1}, got ${p.id}`);
    assert(isNonEmptyStr(p.text), `${pCtx} Missing text`);
    assert(optKeys.includes(p.answer), `${pCtx} Invalid answer ${p.answer}`);
    assert(!usedAnswers.has(p.answer), `${pCtx} Duplicate answer letter ${p.answer}`);
    usedAnswers.add(p.answer);
    assert(isNonEmptyStr(p.hint), `${pCtx} Missing hint`);
    assert(isNonEmptyStr(p.explanation), `${pCtx} Missing explanation`);
  });

  assert(isNonEmptyStr(item.distractors), `${ctx} Missing distractors explanation`);
}

function validatePart4Item(item, seenIds, warnings) {
  const ctx = `[Part 4 | ${item?.id ?? 'unknown'}]`;
  assert(item && typeof item === 'object', `${ctx} Item must be an object`);
  assert(isNonEmptyStr(item.id), `${ctx} Missing id`);
  assert(!seenIds.has(item.id), `${ctx} Duplicate id`);
  seenIds.add(item.id);

  assert(isNonEmptyStr(item.source), `${ctx} Missing source`);
  assert(isNonEmptyStr(item.title), `${ctx} Missing title`);
  assert(isNonEmptyStr(item.text), `${ctx} Missing text`);

  const wc = countWords(item.text);
  if (item.source === 'Biên soạn mới' && (wc < 110 || wc > 165)) {
    warnings.push(`${ctx} Word count ${wc} is outside recommended 120–150 range`);
  }

  assert(Array.isArray(item.blanks) && item.blanks.length === 5, `${ctx} Must have 5 blanks`);
  item.blanks.forEach((b, idx) => {
    const bCtx = `${ctx} blank #${idx + 1}`;
    assert(b.id === idx + 1, `${bCtx} Expected id ${idx + 1}, got ${b.id}`);
    assert(item.text.includes(`{{${b.id}}}`), `${bCtx} Text missing placeholder {{${b.id}}}`);
    assert(isNonEmptyStr(b.answer) && !/\s/.test(b.answer.trim()), `${bCtx} Answer must be ONE word: "${b.answer}"`);
    assert(Array.isArray(b.accept) && b.accept.length >= 1, `${bCtx} accept must be non-empty array`);
    const lowerAccept = b.accept.map((a) => String(a).trim().toLowerCase());
    assert(lowerAccept.includes(b.answer.trim().toLowerCase()), `${bCtx} accept must include answer`);
    for (const a of lowerAccept) {
      assert(!/\s/.test(a), `${bCtx} accept entry must be single word: "${a}"`);
    }
    assert(isNonEmptyStr(b.focus), `${bCtx} Missing focus`);
    assert(isNonEmptyStr(b.hint), `${bCtx} Missing hint`);
    for (const ansWord of lowerAccept) {
      const escaped = ansWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const leakRe = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'iu');
      assert(!leakRe.test(b.hint), `${bCtx} Hint leaks answer word "${ansWord}": ${b.hint}`);
    }
    assert(isNonEmptyStr(b.explanation), `${bCtx} Missing explanation`);
  });
}

const CODE_PREFIXES = {
  part1: 'tf',
  part2: 'rd',
  part3: 'af',
  part4: 'wrt',
};

function validateBank(bank) {
  const seenIds = new Set();
  const seenCodes = new Set();
  const warnings = [];

  for (const partKey of ['part1', 'part2', 'part3', 'part4']) {
    assert(Array.isArray(bank[partKey]), `${partKey} must be an array`);
    assert(bank[partKey].length >= 15, `${partKey} has only ${bank[partKey].length} items (minimum 15 required)`);

    const prefix = CODE_PREFIXES[partKey];
    bank[partKey].forEach((item, idx) => {
      const expectedCode = `${prefix}${idx + 1}`;
      assert(item.code === expectedCode, `${partKey}[${idx}] (${item.id}) must have code "${expectedCode}", got "${item.code}"`);
      assert(!seenCodes.has(item.code), `Duplicate code: ${item.code}`);
      seenCodes.add(item.code);
    });
  }

  bank.part1.forEach((item) => validatePart1Item(item, seenIds));
  bank.part2.forEach((item) => validatePart2Item(item, seenIds, warnings));
  bank.part3.forEach((item) => validatePart3Item(item, seenIds));
  bank.part4.forEach((item) => validatePart4Item(item, seenIds, warnings));

  return warnings;
}

function main() {
  const checkOnly = process.argv.includes('--check');

  if (checkOnly) {
    assert(fs.existsSync(OUT_FILE), `Cannot find ${OUT_FILE}`);
    const bank = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
    const warnings = validateBank(bank);
    console.log('Validated existing vsatBank.json:', bank.meta?.counts);
    if (warnings.length) {
      console.warn('Warnings:\n' + warnings.map((w) => '  - ' + w).join('\n'));
    }
    return;
  }

  const bankData = {
    meta: {
      version: '1.0.0',
      counts: {},
    },
    part1: [],
    part2: [],
    part3: [],
    part4: [],
  };

  for (const [partKey, files] of Object.entries(CHUNK_MAP)) {
    for (const file of files) {
      const filePath = path.join(CHUNKS_DIR, file);
      assert(fs.existsSync(filePath), `Missing chunk file: ${filePath}`);
      const items = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      assert(Array.isArray(items), `Chunk ${file} must contain a JSON array`);
      bankData[partKey].push(...items);
    }
    const prefix = CODE_PREFIXES[partKey];
    bankData[partKey] = bankData[partKey].map((item, idx) => ({
      code: `${prefix}${idx + 1}`,
      ...item,
    }));
    bankData.meta.counts[partKey] = bankData[partKey].length;
  }

  const warnings = validateBank(bankData);
  fs.writeFileSync(OUT_FILE, JSON.stringify(bankData, null, 2) + '\n', 'utf8');
  console.log('Successfully built and validated src/data/vsatBank.json');
  console.log('Counts:', bankData.meta.counts);
  if (warnings.length) {
    console.warn('Warnings:\n' + warnings.map((w) => '  - ' + w).join('\n'));
  }
}

main();
