import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { SUBJECTS } from '../src/config/subjects.js';
import { naturalSortFileNames, normalizeExamJsonRecord } from './examSchema.mjs';
import { parseDailyTasksForSubjectDir } from './parsers/dailyTaskParser.mjs';
import {
  formatValidationReport,
  stripInternalValidationMeta,
  validateExamRecord,
} from './validateExams.mjs';

export async function syncAllExams({
  rootDir = process.cwd(),
  quiet = false,
  strict = true,
} = {}) {
  const examsRoot = path.join(rootDir, 'public', 'exams');
  const outRoot = path.join(rootDir, 'public', 'generated', 'exams');

  fs.mkdirSync(examsRoot, { recursive: true });
  fs.mkdirSync(outRoot, { recursive: true });

  const validSubjectFileNames = new Set(['index.json', ...SUBJECTS.map((s) => `${s.id}.json`)]);
  for (const entry of fs.readdirSync(outRoot)) {
    if (!validSubjectFileNames.has(entry) && entry.endsWith('.json')) {
      fs.unlinkSync(path.join(outRoot, entry));
    }
  }

  const indexSummary = {
    generatedAt: new Date().toISOString(),
    pipeline: 'json-first',
    subjects: {},
    validation: {
      totalFiles: 0,
      passedFiles: 0,
      failedFiles: 0,
      failures: [],
    },
  };

  const allReports = [];

  for (const subject of SUBJECTS) {
    const slug = subject.slug || subject.examFolder;
    if (!slug) continue;

    const subjectDir = path.join(examsRoot, slug);
    if (!fs.existsSync(subjectDir)) {
      fs.mkdirSync(subjectDir, { recursive: true });
    }

    const jsonFiles = naturalSortFileNames(
      fs.readdirSync(subjectDir).filter((name) => /\.json$/i.test(name))
    );

    const exams = [];
    const seenExamIds = new Map();
    let part1Count = 0;
    let part2Count = 0;
    let part3Count = 0;
    let part4Count = 0;

    for (let i = 0; i < jsonFiles.length; i += 1) {
      const fileName = jsonFiles[i];
      const filePath = path.join(subjectDir, fileName);

      indexSummary.validation.totalFiles += 1;

      try {
        const rawText = fs.readFileSync(filePath, 'utf8');
        const rawExam = JSON.parse(rawText);
        const normalizedExam = normalizeExamJsonRecord(rawExam, {
          fileName,
          subject,
          subjectDir,
          fallbackIndex: i + 1,
        });

        const report = validateExamRecord(normalizedExam, { fileName, subjectSlug: slug });

        if (normalizedExam?.id) {
          const idKey = String(normalizedExam.id).trim();
          if (seenExamIds.has(idKey)) {
            report.errors.push({
              rule: 'DUPLICATE_EXAM_ID',
              location: fileName,
              message: `Trùng ID đề "${idKey}" với file ${seenExamIds.get(idKey)}.`,
            });
            report.valid = false;
          } else {
            seenExamIds.set(idKey, fileName);
          }
        }

        allReports.push(report);

        if (!report.valid) {
          indexSummary.validation.failedFiles += 1;
          indexSummary.validation.failures.push({
            fileName,
            subjectSlug: slug,
            errors: report.errors,
          });
          continue;
        }

        indexSummary.validation.passedFiles += 1;
        const cleanExam = stripInternalValidationMeta(normalizedExam);
        exams.push(cleanExam);
        part1Count += cleanExam.parts.part1.length;
        part2Count += cleanExam.parts.part2.length;
        part3Count += cleanExam.parts.part3.length;
        part4Count += cleanExam.parts.part4.length;
      } catch (err) {
        indexSummary.validation.failedFiles += 1;
        const errReport = {
          valid: false,
          fileName,
          subjectSlug: slug,
          errors: [
            {
              rule: 'JSON_PARSE_ERROR',
              location: fileName,
              message: err?.message || String(err),
            },
          ],
          warnings: [],
        };
        allReports.push(errReport);
        indexSummary.validation.failures.push({
          fileName,
          subjectSlug: slug,
          errors: errReport.errors,
        });
      }
    }

    const pdfCount = exams.filter((e) => Boolean(e.pdfUrl)).length;

    const subjectPayload = {
      subjectId: subject.id,
      subjectSlug: slug,
      folder: slug,
      generatedAt: indexSummary.generatedAt,
      examCount: exams.length,
      pdfCount,
      exams,
    };

    fs.writeFileSync(
      path.join(outRoot, `${subject.id}.json`),
      JSON.stringify(subjectPayload),
      'utf8'
    );

    indexSummary.subjects[subject.id] = {
      slug,
      folder: slug,
      examCount: exams.length,
      pdfCount,
      practiceCounts: {
        part1: part1Count,
        part2: part2Count,
        part3: part3Count,
        part4: part4Count,
      },
    };

    if (!quiet) {
      console.log(
        `[sync-exams] ${subject.id} (${slug}): ${exams.length} JSON(s) | ${pdfCount} PDF(s) -> P1:${part1Count} P2:${part2Count} P3:${part3Count} P4:${part4Count}`
      );
    }
  }

  fs.writeFileSync(path.join(outRoot, 'index.json'), JSON.stringify(indexSummary, null, 2), 'utf8');

  if (!quiet && allReports.length > 0) {
    console.log(formatValidationReport(allReports));
  }

  if (strict && indexSummary.validation.failedFiles > 0) {
    const err = new Error(
      `[sync-exams] Validation failed for ${indexSummary.validation.failedFiles} JSON file(s).`
    );
    err.validation = indexSummary.validation;
    throw err;
  }

  return indexSummary;
}

export async function syncAllDailyTasks({ rootDir = process.cwd(), quiet = false } = {}) {
  const dailyRoot = path.join(rootDir, 'public', 'daily-tasks');
  const outRoot = path.join(rootDir, 'public', 'generated', 'daily-tasks');

  fs.mkdirSync(dailyRoot, { recursive: true });
  fs.mkdirSync(outRoot, { recursive: true });

  const indexSummary = {
    generatedAt: new Date().toISOString(),
    subjects: {},
  };

  for (const subject of SUBJECTS) {
    const folderName = subject.dailyTaskFolder || subject.examFolder;
    if (!folderName) continue;

    const subjectDir = path.join(dailyRoot, folderName);
    if (!subject.locked && subject.hasDailyTask && !fs.existsSync(subjectDir)) {
      fs.mkdirSync(subjectDir, { recursive: true });
    }

    const prefix = String(subject.parserKey || folderName || subject.id).toLowerCase();
    const { sourceCount, items } = await parseDailyTasksForSubjectDir(subjectDir, {
      subjectId: subject.id,
      prefix,
    });

    const payload = {
      subjectId: subject.id,
      folder: folderName,
      generatedAt: indexSummary.generatedAt,
      sourceCount,
      itemCount: items.length,
      items,
    };

    fs.writeFileSync(
      path.join(outRoot, `${subject.id}.json`),
      JSON.stringify(payload),
      'utf8'
    );

    indexSummary.subjects[subject.id] = {
      folder: folderName,
      sourceCount,
      itemCount: items.length,
    };

    if (!quiet && (subject.hasDailyTask || sourceCount > 0 || items.length > 0)) {
      console.log(
        `[sync-daily-tasks] ${subject.id} (${folderName}): ${sourceCount} source(s) -> ${items.length} item(s)`
      );
    }
  }

  fs.writeFileSync(path.join(outRoot, 'index.json'), JSON.stringify(indexSummary, null, 2), 'utf8');
  return indexSummary;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  (async () => {
    await syncAllExams({ strict: true });
    await syncAllDailyTasks();
  })().catch((err) => {
    console.error('[sync-exams] Fatal error:', err?.message || err);
    process.exitCode = 1;
  });
}
