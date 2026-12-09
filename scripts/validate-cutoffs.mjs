import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  CUTOFF_YEARS,
  DEFAULT_SCALE_LABEL,
  VSAT_UNIVERSITY_CUTOFFS,
} from '../src/data/vsatUniversityCutoffs.js';
import {
  VALID_MAJOR_GROUP_IDS,
  getMajorGroupId,
  getUniversityMajorGroups,
} from '../src/utils/majorGroups.js';

const BLOCKED_SOURCE_HOSTS = new Set(['vertexaisearch.cloud.google.com']);

function round2(value) {
  return Math.round(value * 100) / 100;
}

function hasAtMostTwoDecimals(value) {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6;
}

export function extractVsatUniversityCodesFromView(
  viewPath = path.join(process.cwd(), 'src', 'components', 'VsatInfoView.jsx')
) {
  const source = fs.readFileSync(viewPath, 'utf8');
  const startMatch = source.match(/const VSAT_UNIVERSITIES = \[/);
  if (!startMatch || startMatch.index === undefined) {
    throw new Error(`Could not locate VSAT_UNIVERSITIES array in ${viewPath}`);
  }
  const tail = source.slice(startMatch.index);
  const endIndex = tail.indexOf('];');
  if (endIndex === -1) {
    throw new Error(`Could not locate end of VSAT_UNIVERSITIES array in ${viewPath}`);
  }
  const block = tail.slice(0, endIndex);
  const codes = [];
  const regex = /code:\s*'([^']+)'/g;
  let match;
  while ((match = regex.exec(block)) !== null) {
    codes.push(match[1]);
  }
  return codes;
}

export function verifyNoMajorSliceLimit(
  modalPath = path.join(process.cwd(), 'src', 'components', 'UniversityCutoffModal.jsx')
) {
  const source = fs.readFileSync(modalPath, 'utf8');
  return !/\.slice\s*\(/.test(source);
}

export function validateUniversityCutoffs(cutoffsMap, { expectedCodes = [] } = {}) {
  const errors = [];
  const warnings = [];
  const stats = {};

  if (!cutoffsMap || typeof cutoffsMap !== 'object' || Array.isArray(cutoffsMap)) {
    return {
      valid: false,
      errors: [{ code: '*', rule: 'INVALID_MAP', message: 'VSAT_UNIVERSITY_CUTOFFS must be an object map' }],
      warnings,
      stats,
    };
  }

  const mapKeys = Object.keys(cutoffsMap);

  for (const code of expectedCodes) {
    if (!Object.prototype.hasOwnProperty.call(cutoffsMap, code) || !cutoffsMap[code]) {
      errors.push({
        code,
        rule: 'MISSING_UNIVERSITY_ENTRY',
        message: `Missing cutoff record for university ${code} listed in VsatInfoView.jsx`,
      });
    }
  }

  for (const key of mapKeys) {
    if (expectedCodes.length > 0 && !expectedCodes.includes(key)) {
      warnings.push({
        code: key,
        rule: 'EXTRA_UNIVERSITY_ENTRY',
        message: `University ${key} in cutoffsMap is not present in VsatInfoView.jsx`,
      });
    }
  }

  const codesToValidate = expectedCodes.length > 0
    ? [...new Set([...expectedCodes, ...mapKeys])]
    : mapKeys;

  for (const code of codesToValidate) {
    const entry = cutoffsMap[code];
    if (!entry) continue;

    if (entry.code !== code) {
      errors.push({
        code,
        rule: 'CODE_MISMATCH',
        message: `Entry key "${code}" does not match entry.code "${entry.code}"`,
      });
    }

    if (entry.scaleLabel !== DEFAULT_SCALE_LABEL) {
      errors.push({
        code,
        rule: 'INVALID_SCALE_LABEL',
        message: `${code} scaleLabel must be "${DEFAULT_SCALE_LABEL}", got "${entry.scaleLabel}"`,
      });
    }

    if (typeof entry.methodNote !== 'string' || entry.methodNote.trim().length < 20) {
      errors.push({
        code,
        rule: 'MISSING_METHOD_NOTE',
        message: `${code} must include a descriptive methodNote (>= 20 chars)`,
      });
    }

    if (
      !Array.isArray(entry.years) ||
      entry.years.length !== CUTOFF_YEARS.length ||
      entry.years.some((y, idx) => y !== CUTOFF_YEARS[idx])
    ) {
      errors.push({
        code,
        rule: 'INVALID_YEARS',
        message: `${code} years must match ${JSON.stringify(CUTOFF_YEARS)}`,
      });
    }

    if (!Array.isArray(entry.sources) || entry.sources.length < 1) {
      errors.push({
        code,
        rule: 'MISSING_SOURCES',
        message: `${code} must include at least 1 verified source link`,
      });
    } else {
      for (const src of entry.sources) {
        if (!src || typeof src.label !== 'string' || src.label.trim().length === 0) {
          errors.push({
            code,
            rule: 'INVALID_SOURCE_LABEL',
            message: `${code} has a source with missing/empty label`,
          });
        }
        if (typeof src?.url !== 'string' || !src.url.startsWith('https://')) {
          errors.push({
            code,
            rule: 'INVALID_SOURCE_URL',
            message: `${code} source URL must start with https://, got "${src?.url}"`,
          });
          continue;
        }
        try {
          const parsed = new URL(src.url);
          if (BLOCKED_SOURCE_HOSTS.has(parsed.hostname)) {
            errors.push({
              code,
              rule: 'PROXY_SOURCE_URL',
              message: `${code} source URL uses blocked redirect host: ${src.url}`,
            });
          }
        } catch {
          errors.push({
            code,
            rule: 'MALFORMED_SOURCE_URL',
            message: `${code} source URL is malformed: "${src.url}"`,
          });
        }
      }
    }

    if (!Array.isArray(entry.majors) || entry.majors.length < 8) {
      errors.push({
        code,
        rule: 'INSUFFICIENT_MAJORS',
        message: `${code} must contain at least 8 majors, got ${entry.majors?.length || 0}`,
      });
      continue;
    }

    const seenMajorCodes = new Set();
    let nonNullScoreCount = 0;
    let nullScoreCount = 0;
    let minScore = Infinity;
    let maxScore = -Infinity;

    for (const major of entry.majors) {
      if (!major || typeof major.code !== 'string' || !/^\d{7}$/.test(major.code)) {
        errors.push({
          code,
          rule: 'INVALID_MAJOR_CODE',
          message: `${code} has invalid 7-digit MOET code "${major?.code}"`,
        });
      } else if (seenMajorCodes.has(major.code)) {
        errors.push({
          code,
          rule: 'DUPLICATE_MAJOR_CODE',
          message: `${code} has duplicate major code ${major.code}`,
        });
      } else {
        seenMajorCodes.add(major.code);
      }

      if (typeof major?.name !== 'string' || major.name.trim().length === 0) {
        errors.push({
          code,
          rule: 'EMPTY_MAJOR_NAME',
          message: `${code} ${major?.code || '?'} missing major name`,
        });
      }

      if (
        major?.group !== undefined &&
        (typeof major.group !== 'string' || !VALID_MAJOR_GROUP_IDS.has(major.group))
      ) {
        errors.push({
          code,
          rule: 'INVALID_MAJOR_GROUP',
          message: `${code} ${major?.code || '?'} has invalid major group "${major?.group}"`,
        });
      }

      const resolvedGroupId = getMajorGroupId(major);
      if (!VALID_MAJOR_GROUP_IDS.has(resolvedGroupId)) {
        errors.push({
          code,
          rule: 'UNMAPPED_MAJOR_GROUP',
          message: `${code} ${major?.code || '?'} could not be mapped to a valid major group`,
        });
      }

      if (
        !Array.isArray(major?.combinations) ||
        major.combinations.length === 0 ||
        major.combinations.some((c) => typeof c !== 'string' || c.trim().length === 0)
      ) {
        errors.push({
          code,
          rule: 'INVALID_COMBINATIONS',
          message: `${code} ${major?.code || '?'} must have non-empty valid combinations`,
        });
      }

      let majorNonNullCount = 0;
      for (const year of CUTOFF_YEARS) {
        const val = major?.scores?.[year];
        if (val === null) {
          nullScoreCount += 1;
          continue;
        }
        if (
          typeof val !== 'number' ||
          !Number.isFinite(val) ||
          val < 10 ||
          val > 30 ||
          !hasAtMostTwoDecimals(val)
        ) {
          errors.push({
            code,
            rule: 'SCORE_OUT_OF_30_SCALE',
            message: `${code} ${major?.code || '?'} (${year}) invalid 30-point score: ${val}`,
          });
        } else {
          majorNonNullCount += 1;
          nonNullScoreCount += 1;
          if (val < minScore) minScore = val;
          if (val > maxScore) maxScore = val;
        }
      }

      if (majorNonNullCount === 0) {
        errors.push({
          code,
          rule: 'ALL_NULL_MAJOR_SCORES',
          message: `${code} ${major?.code || '?'} has null scores for all years`,
        });
      }
    }

    // Anti-interpolation Rule A: identical non-zero delta across >= 4 majors in consecutive years
    for (let i = 0; i < CUTOFF_YEARS.length - 1; i += 1) {
      const y1 = CUTOFF_YEARS[i];
      const y2 = CUTOFF_YEARS[i + 1];
      const deltas = [];
      for (const major of entry.majors) {
        const s1 = major?.scores?.[y1];
        const s2 = major?.scores?.[y2];
        if (typeof s1 === 'number' && Number.isFinite(s1) && typeof s2 === 'number' && Number.isFinite(s2)) {
          deltas.push(round2(s2 - s1));
        }
      }
      if (deltas.length >= 4) {
        const unique = new Set(deltas);
        if (unique.size === 1) {
          const [onlyDelta] = unique;
          if (onlyDelta !== 0) {
            errors.push({
              code,
              rule: 'CONSTANT_STEP_INTERPOLATION',
              message: `${code} (${y1}->${y2}) has identical non-zero delta ${onlyDelta} across all ${deltas.length} majors`,
            });
          }
        }
      }
    }

    // Anti-interpolation Rule B: 100% strictly increasing across all 3 years AND >= 80% nearly equal step sizes
    const triYearDeltas = [];
    for (const major of entry.majors) {
      const s24 = major?.scores?.[2024];
      const s25 = major?.scores?.[2025];
      const s26 = major?.scores?.[2026];
      if (
        typeof s24 === 'number' && Number.isFinite(s24) &&
        typeof s25 === 'number' && Number.isFinite(s25) &&
        typeof s26 === 'number' && Number.isFinite(s26)
      ) {
        triYearDeltas.push({ d1: round2(s25 - s24), d2: round2(s26 - s25) });
      }
    }
    if (triYearDeltas.length >= 5) {
      const allStrictlyRising = triYearDeltas.every(({ d1, d2 }) => d1 > 0 && d2 > 0);
      const nearlyEqualCount = triYearDeltas.filter(({ d1, d2 }) => Math.abs(d1 - d2) <= 1).length;
      if (allStrictlyRising && nearlyEqualCount / triYearDeltas.length >= 0.8) {
        errors.push({
          code,
          rule: 'ARTIFICIAL_UNIFORM_RISE',
          message: `${code} exhibits artificial uniform monotonic rise across ${triYearDeltas.length} majors`,
        });
      }
    }

    const groups = getUniversityMajorGroups(entry.majors);
    stats[code] = {
      majorsCount: entry.majors.length,
      groupsCount: groups.length,
      groups,
      nonNullScoreCount,
      nullScoreCount,
      minScore: Number.isFinite(minScore) ? minScore : null,
      maxScore: Number.isFinite(maxScore) ? maxScore : null,
      sourcesCount: Array.isArray(entry.sources) ? entry.sources.length : 0,
    };
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats,
  };
}

const isCliEntry =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  const expectedCodes = extractVsatUniversityCodesFromView();
  const report = validateUniversityCutoffs(VSAT_UNIVERSITY_CUTOFFS, { expectedCodes });
  const noSliceLimit = verifyNoMajorSliceLimit();

  let grandTotalMajors = 0;
  console.log(`Validated ${expectedCodes.length} V-SAT universities on 30-point scale:`);
  for (const code of expectedCodes) {
    const s = report.stats[code];
    if (!s) {
      console.log(`  - ${code}: MISSING`);
    } else {
      grandTotalMajors += s.majorsCount;
      const groupSummary = s.groups.map((g) => `${g.shortLabel} (${g.count})`).join(', ');
      console.log(
        `  - ${code}: ${s.majorsCount} majors | ${s.groupsCount} groups [${groupSummary}] | ${s.nonNullScoreCount} verified (${s.nullScoreCount} null) | range [${s.minScore}, ${s.maxScore}] | ${s.sourcesCount} sources`
      );
    }
  }
  console.log(`\nTotal majors across ${expectedCodes.length} universities: ${grandTotalMajors}`);
  console.log(`UniversityCutoffModal.jsx has 0 .slice() limits: ${noSliceLimit}`);

  if (report.warnings.length > 0) {
    console.warn('\nWarnings:');
    for (const w of report.warnings) {
      console.warn(`  [${w.rule}] ${w.message}`);
    }
  }

  if (!report.valid || !noSliceLimit) {
    console.error('\nValidation FAILED:');
    if (!noSliceLimit) {
      console.error('  [SLICE_LIMIT_FOUND] UniversityCutoffModal.jsx still contains .slice()');
    }
    for (const e of report.errors) {
      console.error(`  [${e.rule}] ${e.message}`);
    }
    process.exitCode = 1;
  } else {
    console.log('\nPASS: All 16 universities strictly verified on [10, 30] scale, major groups mapped, and 0 .slice() limits.');
  }
}
