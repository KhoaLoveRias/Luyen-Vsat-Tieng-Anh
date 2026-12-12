import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { EVIDENCE_TAGS, normalizeVietnameseText } from '../src/utils/evidenceSearch.js';

const CANONICAL_TAG_SET = new Set(EVIDENCE_TAGS);
const FORBIDDEN_PLACEHOLDERS = ['todo', 'tbd', 'lorem', 'đang cập nhật', '...'];

function countWords(text) {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function countSentences(text) {
  let cleaned = String(text || '').trim();
  // Strip common abbreviations & decimal numbers so periods inside them aren't counted as sentence endings
  cleaned = cleaned
    .replace(/\b(TP|GS|TS|PGS|ThS|BS|Mr|Mrs|Ms|Dr|St|P|Q)\./gi, '$1')
    .replace(/\d\.\d/g, '0')
    .replace(/\.\.\./g, '');
  const matches = cleaned.match(/[.!?]+(?=\s|$|[”"'])/g);
  return matches ? matches.length : 0;
}

function getWordTokens(normText) {
  return normText ? normText.split(' ').filter(Boolean) : [];
}

function buildShingles(tokens, n = 4) {
  const set = new Set();
  if (tokens.length < n) {
    if (tokens.length > 0) set.add(tokens.join(' '));
    return set;
  }
  for (let i = 0; i <= tokens.length - n; i += 1) {
    set.add(tokens.slice(i, i + n).join(' '));
  }
  return set;
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  const [smaller, larger] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
  for (const val of smaller) {
    if (larger.has(val)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function validateLiteratureEvidence(items) {
  const errors = [];
  const warnings = [];

  if (!Array.isArray(items)) {
    return {
      valid: false,
      errors: [{ id: '*', rule: 'NOT_ARRAY', message: 'Root JSON must be an array' }],
      warnings,
      stats: null,
    };
  }

  if (EVIDENCE_TAGS.length !== 24) {
    errors.push({
      id: '*',
      rule: 'INVALID_CANONICAL_TAG_COUNT',
      message: `Expected 24 canonical tags, found ${EVIDENCE_TAGS.length}`,
    });
  }

  if (items.length < 600) {
    errors.push({
      id: '*',
      rule: 'INSUFFICIENT_COUNT',
      message: `Expected at least 600 entries, found ${items.length}`,
    });
  }

  const seenIds = new Set();
  const seenTitles = new Set();
  const seenEntities = new Set();
  const seenContents = new Set();
  const tagCounts = Object.fromEntries(EVIDENCE_TAGS.map((t) => [t, 0]));
  const openingPrefixCounts = new Map();

  let nlxhCount = 0;
  let nlvhCount = 0;
  let minWords = Infinity;
  let maxWords = -Infinity;
  let totalWords = 0;

  const shingleRecords = [];
  const unigramRecords = [];

  items.forEach((item, index) => {
    const expectedId = `dc-${String(index + 1).padStart(3, '0')}`;
    const itemId = item?.id || `#${index + 1}`;

    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push({ id: itemId, rule: 'INVALID_ENTRY', message: `Item at index ${index} is not an object` });
      return;
    }

    if (typeof item.id !== 'string' || !/^dc-\d{3}$/.test(item.id) || item.id !== expectedId) {
      errors.push({
        id: itemId,
        rule: 'INVALID_ID',
        message: `Expected contiguous id "${expectedId}", got "${item.id}"`,
      });
    } else if (seenIds.has(item.id)) {
      errors.push({ id: item.id, rule: 'DUPLICATE_ID', message: `Duplicate id "${item.id}"` });
    } else {
      seenIds.add(item.id);
    }

    // Title checks
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!title || !title.includes('—') || title.length < 15 || title.length > 120) {
      errors.push({
        id: itemId,
        rule: 'INVALID_TITLE',
        message: `Title must contain "—" and be 15..120 chars (got length ${title.length}): "${title}"`,
      });
    } else {
      const normTitle = normalizeVietnameseText(title);
      if (seenTitles.has(normTitle)) {
        errors.push({ id: itemId, rule: 'DUPLICATE_TITLE', message: `Duplicate title "${title}"` });
      } else {
        seenTitles.add(normTitle);
      }

      const entityPart = title.split('—')[0].trim();
      const normEntity = normalizeVietnameseText(entityPart);
      if (!normEntity) {
        errors.push({ id: itemId, rule: 'EMPTY_ENTITY', message: `Empty entity prefix in "${title}"` });
      } else if (seenEntities.has(normEntity)) {
        errors.push({
          id: itemId,
          rule: 'DUPLICATE_ENTITY',
          message: `Duplicate subject/entity prefix "${entityPart}" in "${title}"`,
        });
      } else {
        seenEntities.add(normEntity);
      }
    }

    // Content checks
    const content = typeof item.content === 'string' ? item.content.trim() : '';
    const lowerContent = content.toLowerCase();
    for (const ph of FORBIDDEN_PLACEHOLDERS) {
      if (lowerContent.includes(ph)) {
        errors.push({
          id: itemId,
          rule: 'PLACEHOLDER_TEXT',
          message: `Content contains forbidden placeholder "${ph}"`,
        });
      }
    }

    const wc = countWords(content);
    if (wc < 45 || wc > 95) {
      errors.push({
        id: itemId,
        rule: 'WORD_COUNT_OUT_OF_RANGE',
        message: `Content word count ${wc} outside [45, 95]: "${title}"`,
      });
    }
    if (wc < minWords) minWords = wc;
    if (wc > maxWords) maxWords = wc;
    totalWords += wc;

    const sc = countSentences(content);
    if (sc < 2 || sc > 4) {
      errors.push({
        id: itemId,
        rule: 'SENTENCE_COUNT_OUT_OF_RANGE',
        message: `Content sentence count ${sc} outside [2, 4]: "${title}"`,
      });
    }

    const normContent = normalizeVietnameseText(content);
    if (seenContents.has(normContent)) {
      errors.push({ id: itemId, rule: 'DUPLICATE_CONTENT', message: `Duplicate content for "${title}"` });
    } else {
      seenContents.add(normContent);
    }

    const tokens = getWordTokens(normContent);
    if (tokens.length >= 5) {
      const opening5 = tokens.slice(0, 5).join(' ');
      openingPrefixCounts.set(opening5, (openingPrefixCounts.get(opening5) || 0) + 1);
    }
    shingleRecords.push({ id: itemId, set: buildShingles(tokens, 4) });
    unigramRecords.push({ id: itemId, set: new Set(tokens) });

    // Tags checks
    if (!Array.isArray(item.tags) || item.tags.length < 2 || item.tags.length > 4) {
      errors.push({
        id: itemId,
        rule: 'INVALID_TAG_COUNT',
        message: `Expected 2..4 tags, got ${Array.isArray(item.tags) ? item.tags.length : 'non-array'}`,
      });
    } else {
      const uniqueTags = new Set(item.tags);
      if (uniqueTags.size !== item.tags.length) {
        errors.push({ id: itemId, rule: 'DUPLICATE_TAG_ON_ITEM', message: `Duplicate tags on ${itemId}` });
      }
      for (const tag of uniqueTags) {
        if (!CANONICAL_TAG_SET.has(tag)) {
          errors.push({ id: itemId, rule: 'UNKNOWN_TAG', message: `Non-canonical tag "${tag}"` });
        } else {
          tagCounts[tag] += 1;
        }
      }
    }

    // Keywords checks
    if (!Array.isArray(item.keywords) || item.keywords.length < 4 || item.keywords.length > 8) {
      errors.push({
        id: itemId,
        rule: 'INVALID_KEYWORD_COUNT',
        message: `Expected 4..8 keywords, got ${Array.isArray(item.keywords) ? item.keywords.length : 'non-array'}`,
      });
    } else {
      const uniqueKw = new Set();
      for (const kw of item.keywords) {
        if (typeof kw !== 'string' || !/^[a-z0-9][a-z0-9\s-]*$/.test(kw)) {
          errors.push({
            id: itemId,
            rule: 'INVALID_KEYWORD_FORMAT',
            message: `Keyword must be lowercase ASCII without diacritics: "${kw}"`,
          });
        } else if (uniqueKw.has(kw)) {
          errors.push({
            id: itemId,
            rule: 'DUPLICATE_KEYWORD',
            message: `Duplicate keyword "${kw}" on ${itemId}`,
          });
        } else {
          uniqueKw.add(kw);
        }
      }
    }

    // Type checks
    if (item.type === 'nlxh') {
      nlxhCount += 1;
    } else if (item.type === 'nlvh') {
      nlvhCount += 1;
    } else {
      errors.push({ id: itemId, rule: 'INVALID_TYPE', message: `Type must be nlxh or nlvh, got "${item.type}"` });
    }
  });

  // Coverage checks
  if (nlxhCount < 450) {
    errors.push({ id: '*', rule: 'LOW_NLXH_COUNT', message: `Expected nlxh >= 450, got ${nlxhCount}` });
  }
  if (nlvhCount < 100) {
    errors.push({ id: '*', rule: 'LOW_NLVH_COUNT', message: `Expected nlvh >= 100, got ${nlvhCount}` });
  }
  for (const tag of EVIDENCE_TAGS) {
    if (tagCounts[tag] < 20) {
      errors.push({
        id: '*',
        rule: 'LOW_TAG_COVERAGE',
        message: `Tag "${tag}" appears in only ${tagCounts[tag]} items (minimum 20)`,
      });
    }
  }

  // Opening prefix boilerplate check
  for (const [prefix, count] of openingPrefixCounts.entries()) {
    if (count > 4) {
      errors.push({
        id: '*',
        rule: 'BOILERPLATE_OPENING',
        message: `Opening 5-word phrase "${prefix}" repeats ${count} times (> 4)`,
      });
    }
  }

  // Pairwise similarity check
  let max4GramSim = 0;
  let maxUnigramSim = 0;
  for (let i = 0; i < shingleRecords.length; i += 1) {
    const shA = shingleRecords[i];
    const ugA = unigramRecords[i];
    for (let j = i + 1; j < shingleRecords.length; j += 1) {
      const shB = shingleRecords[j];
      const shSim = jaccardSimilarity(shA.set, shB.set);
      if (shSim > max4GramSim) max4GramSim = shSim;
      if (shSim > 0.3) {
        errors.push({
          id: `${shA.id}/${shB.id}`,
          rule: 'HIGH_4GRAM_SIMILARITY',
          message: `Pair ${shA.id} & ${shB.id} 4-gram Jaccard ${shSim.toFixed(3)} > 0.30`,
        });
      }

      const ugB = unigramRecords[j];
      const ugSim = jaccardSimilarity(ugA.set, ugB.set);
      if (ugSim > maxUnigramSim) maxUnigramSim = ugSim;
      if (ugSim > 0.6) {
        errors.push({
          id: `${shA.id}/${shB.id}`,
          rule: 'HIGH_UNIGRAM_SIMILARITY',
          message: `Pair ${shA.id} & ${shB.id} unigram Jaccard ${ugSim.toFixed(3)} > 0.60`,
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      total: items.length,
      nlxhCount,
      nlvhCount,
      minWords: Number.isFinite(minWords) ? minWords : 0,
      avgWords: items.length > 0 ? Math.round((totalWords / items.length) * 10) / 10 : 0,
      maxWords: Number.isFinite(maxWords) ? maxWords : 0,
      max4GramSim: Math.round(max4GramSim * 1000) / 1000,
      maxUnigramSim: Math.round(maxUnigramSim * 1000) / 1000,
      tagCounts,
    },
  };
}

const isCliEntry =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  const dataPath = path.resolve(process.cwd(), 'src/data/literatureEvidence.json');
  if (!fs.existsSync(dataPath)) {
    console.error(`File not found: ${dataPath}`);
    process.exit(1);
  }
  const raw = fs.readFileSync(dataPath, 'utf8');
  const data = JSON.parse(raw);
  const report = validateLiteratureEvidence(data);

  if (report.stats) {
    const s = report.stats;
    console.log(`Literature Evidence Summary (${s.total} entries, ${EVIDENCE_TAGS.length} canonical tags):`);
    console.log(`  Types: nlxh = ${s.nlxhCount}, nlvh = ${s.nlvhCount}`);
    console.log(`  Words: min = ${s.minWords}, avg = ${s.avgWords}, max = ${s.maxWords}`);
    console.log(
      `  Max similarity: 4-gram Jaccard = ${s.max4GramSim}, unigram Jaccard = ${s.maxUnigramSim}`
    );
    console.log('  Tag coverage:');
    for (const tag of EVIDENCE_TAGS) {
      console.log(`    - ${tag}: ${s.tagCounts[tag]}`);
    }
  }

  if (!report.valid) {
    console.error(`\nValidation FAILED with ${report.errors.length} error(s):`);
    for (const err of report.errors.slice(0, 40)) {
      console.error(`  [${err.rule}] (${err.id}) ${err.message}`);
    }
    if (report.errors.length > 40) {
      console.error(`  ... and ${report.errors.length - 40} more errors`);
    }
    process.exitCode = 1;
  } else {
    console.log('\nPASS: All literature evidence entries meet quality and uniqueness criteria.');
  }
}
