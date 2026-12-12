import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..');
export const DEFAULT_CHANGELOG_PATH = path.join(DEFAULT_REPO_ROOT, 'src', 'data', 'changelog.json');
export const CHANGELOG_REL_PATH = 'src/data/changelog.json';
export const MAX_RELEASES = 20;
export const FALLBACK_HIGHLIGHT =
  'Cải thiện độ ổn định, hiệu năng và tối ưu trải nghiệm sử dụng.';

/**
 * Compute next version using integer math (+1 cent) to avoid floating-point drift.
 */
export function computeNextVersion(currentVersion) {
  const cleaned = String(currentVersion ?? '')
    .trim()
    .replace(/^[vV]/, '');
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`Invalid currentVersion: "${currentVersion}"`);
  }
  const cents = Math.round(parsed * 100);
  return ((cents + 1) / 100).toFixed(2);
}

/**
 * Format version with V prefix and 2 decimal places (e.g. V1.00, V1.01, V1.10).
 */
export function formatVersionLabel(version) {
  const cleaned = String(version ?? '')
    .trim()
    .replace(/^[vV]/, '');
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 'V1.00';
  }
  const cents = Math.round(parsed * 100);
  return `V${(cents / 100).toFixed(2)}`;
}

/**
 * Return YYYY-MM-DD in Vietnam timezone (UTC+7).
 */
export function getVietnamDateString(date = new Date()) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function dedupeStrings(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const clean = String(item || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

/**
 * Split user-provided notes by `;` or newline and normalize bullets.
 */
export function parseNotesInput(rawNotes) {
  if (!rawNotes || typeof rawNotes !== 'string') return [];
  const parts = rawNotes
    .split(/[;\r\n]+/)
    .map((part) => part.replace(/^\s*[-*•+]+\s*/, '').trim())
    .filter(Boolean)
    .map(capitalizeFirst);
  return dedupeStrings(parts);
}

/**
 * Extract user-friendly highlights from commit subjects, ignoring technical prefixes and release/default commits.
 */
export function extractHighlightsFromCommits(commitSubjects = []) {
  const results = [];
  for (const rawSubject of commitSubjects) {
    const subject = String(rawSubject || '').trim();
    if (!subject) continue;
    if (/^Merge\s+(branch|pull request)/i.test(subject)) continue;
    if (/bump version|update changelog|tăng phiên bản|release v?\d+\.\d+/i.test(subject)) continue;
    if (/^chore:\s*remote update via telegram bridge$/i.test(subject)) continue;
    if (/^(wip|update|fix|chore|init|initial commit)$/i.test(subject)) continue;

    const stripped = subject
      .replace(/^(feat|fix|ui|perf|refactor|docs|style|chore|build|ci|test)(\([^)]+\))?!?:\s*/i, '')
      .trim();
    if (!stripped) continue;
    if (/^(remote update via telegram bridge|minor fixes?|small fixes?)$/i.test(stripped)) continue;

    for (const part of parseNotesInput(stripped)) {
      const cleanPart = capitalizeFirst(
        part
          .replace(/^(feat|fix|ui|perf|refactor|docs|style|chore|build|ci|test)(\([^)]+\))?!?:\s*/i, '')
          .trim()
      );
      if (cleanPart) results.push(cleanPart);
    }
  }
  return dedupeStrings(results).slice(0, 6);
}

const FILE_GROUP_RULES = [
  {
    pattern: /(^|\/)(public\/exams|ExamBankView|syncExams|examStore)/i,
    text: 'Cập nhật và bổ sung dữ liệu kho đề luyện tập V-SAT.',
  },
  {
    pattern: /(literatureEvidence|LiteratureEvidenceView|LiteratureEssayView)/i,
    text: 'Cập nhật học liệu và kho dẫn chứng môn Ngữ văn.',
  },
  {
    pattern: /(vsatUniversityCutoffs|UniversityCutoffModal|majorGroups)/i,
    text: 'Cập nhật dữ liệu tra cứu điểm chuẩn đại học V-SAT.',
  },
  {
    pattern: /(MockExam|ProctoredMockRunner|mockExam)/i,
    text: 'Tối ưu giao diện và trải nghiệm phòng luyện đề V-SAT.',
  },
  {
    pattern: /(AssistantChatbox|tutorPrompt|chatMarkdown)/i,
    text: 'Cải tiến khả năng hỗ trợ giải bài của Trợ lý ảo.',
  },
  {
    pattern: /(Admin|api\/admin)/i,
    text: 'Nâng cấp công cụ quản trị và vận hành hệ thống.',
  },
  {
    pattern: /(^|\/)src\/(components|App\.jsx|index\.css)/i,
    text: 'Tinh chỉnh giao diện hiển thị và tối ưu trải nghiệm học tập.',
  },
];

/**
 * Infer friendly highlights from changed file paths when no readable commit messages exist.
 */
export function inferHighlightsFromFiles(changedFiles = []) {
  const relevant = changedFiles.filter(
    (file) => file && file.replace(/\\/g, '/') !== CHANGELOG_REL_PATH
  );
  const matched = [];
  for (const rule of FILE_GROUP_RULES) {
    if (relevant.some((file) => rule.pattern.test(file))) {
      matched.push(rule.text);
    }
  }
  const deduped = dedupeStrings(matched).slice(0, 4);
  return deduped.length > 0 ? deduped : [FALLBACK_HIGHLIGHT];
}

function tryGit(cwd, args) {
  try {
    return {
      ok: true,
      stdout: execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(),
    };
  } catch (err) {
    return {
      ok: false,
      stdout: err.stdout ? String(err.stdout).trim() : '',
    };
  }
}

/**
 * Resolve the commit range from upstream/origin to HEAD.
 */
export function resolveCommitRange(cwd, rangeOverride = '') {
  if (rangeOverride) return rangeOverride;

  const upstream = tryGit(cwd, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']);
  if (upstream.ok && upstream.stdout) {
    return `${upstream.stdout}..HEAD`;
  }

  const branchRes = tryGit(cwd, ['branch', '--show-current']);
  const branch = branchRes.ok && branchRes.stdout ? branchRes.stdout : 'main';
  const originBranch = `origin/${branch}`;
  if (tryGit(cwd, ['rev-parse', '--verify', originBranch]).ok) {
    return `${originBranch}..HEAD`;
  }
  if (tryGit(cwd, ['rev-parse', '--verify', 'origin/main']).ok) {
    return 'origin/main..HEAD';
  }
  return 'HEAD';
}

/**
 * Check whether src/data/changelog.json is already modified in working tree or in commits pending push.
 */
export function hasPendingChangelogUpdate(cwd = DEFAULT_REPO_ROOT, rangeOverride = '') {
  const statusRes = tryGit(cwd, ['status', '--porcelain', '--', CHANGELOG_REL_PATH]);
  if (statusRes.ok && statusRes.stdout.length > 0) {
    return true;
  }

  const range = resolveCommitRange(cwd, rangeOverride);
  if (range.includes('..')) {
    const diffRes = tryGit(cwd, ['diff', '--name-only', range, '--', CHANGELOG_REL_PATH]);
    if (diffRes.ok && diffRes.stdout.length > 0) {
      return true;
    }
    const baseRef = range.split('..')[0];
    const baseHasFile = tryGit(cwd, ['cat-file', '-e', `${baseRef}:${CHANGELOG_REL_PATH}`]).ok;
    const headHasFile = tryGit(cwd, ['cat-file', '-e', `HEAD:${CHANGELOG_REL_PATH}`]).ok;
    if (!baseHasFile && headHasFile) {
      return true;
    }
  }

  return false;
}

function getCommitsAndFiles(cwd, rangeOverride = '') {
  const range = resolveCommitRange(cwd, rangeOverride);
  const logRes = tryGit(cwd, ['log', range, '--format=%s']);
  const commitSubjects = logRes.ok && logRes.stdout ? logRes.stdout.split(/\r?\n/).filter(Boolean) : [];

  const fileSet = new Set();
  if (range.includes('..')) {
    const diffRes = tryGit(cwd, ['diff', '--name-only', range]);
    if (diffRes.ok && diffRes.stdout) {
      for (const f of diffRes.stdout.split(/\r?\n/)) {
        if (f.trim()) fileSet.add(f.trim());
      }
    }
  }

  const statusRes = tryGit(cwd, ['status', '--porcelain']);
  if (statusRes.ok && statusRes.stdout) {
    for (const line of statusRes.stdout.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let filePath = line.slice(3).trim();
      const arrowIdx = filePath.indexOf(' -> ');
      if (arrowIdx !== -1) filePath = filePath.slice(arrowIdx + 4).trim();
      if (filePath) fileSet.add(filePath);
    }
  }

  return {
    range,
    commitSubjects,
    changedFiles: Array.from(fileSet),
  };
}

/**
 * Pure transformation of changelog JSON data.
 */
export function bumpChangelogData(
  existingData,
  { notes = '', commitSubjects = [], changedFiles = [], date = getVietnamDateString(), fromVersion = '' } = {}
) {
  const baseData = existingData && typeof existingData === 'object' ? existingData : {};
  const previousVersion = String(fromVersion || baseData.currentVersion || '1.00').trim();
  const nextVersion = computeNextVersion(previousVersion);

  const parsedNotes = parseNotesInput(notes);
  const commitHighlights = parsedNotes.length > 0 ? [] : extractHighlightsFromCommits(commitSubjects);
  const highlights =
    parsedNotes.length > 0
      ? parsedNotes
      : commitHighlights.length > 0
        ? commitHighlights
        : inferHighlightsFromFiles(changedFiles);

  const prevReleases = Array.isArray(baseData.releases) ? baseData.releases : [];
  const nextRelease = {
    version: nextVersion,
    date,
    highlights,
  };

  const nextData = {
    currentVersion: nextVersion,
    releases: [nextRelease, ...prevReleases].slice(0, MAX_RELEASES),
  };

  return {
    previousVersion,
    previousLabel: formatVersionLabel(previousVersion),
    nextVersion,
    nextLabel: formatVersionLabel(nextVersion),
    date,
    highlights,
    nextData,
  };
}

export function runBumpVersion({
  filePath = DEFAULT_CHANGELOG_PATH,
  notes = '',
  dryRun = false,
  cwd = DEFAULT_REPO_ROOT,
  fromVersion = '',
  range = '',
} = {}) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const existingData = JSON.parse(raw);
  const { commitSubjects, changedFiles } = getCommitsAndFiles(cwd, range);
  const result = bumpChangelogData(existingData, {
    notes,
    commitSubjects,
    changedFiles,
    date: getVietnamDateString(),
    fromVersion,
  });

  if (!dryRun) {
    fs.writeFileSync(filePath, `${JSON.stringify(result.nextData, null, 2)}\n`, 'utf8');
  }

  return {
    ...result,
    dryRun,
    filePath,
  };
}

function parseCliArgs(argv) {
  const opts = {
    notes: '',
    dryRun: false,
    json: false,
    filePath: DEFAULT_CHANGELOG_PATH,
    fromVersion: '',
    range: '',
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--notes' || arg === '-n') {
      opts.notes = argv[i + 1] ?? '';
      i += 1;
    } else if (arg.startsWith('--notes=')) {
      opts.notes = arg.slice('--notes='.length);
    } else if (arg === '--file') {
      opts.filePath = path.resolve(argv[i + 1] || DEFAULT_CHANGELOG_PATH);
      i += 1;
    } else if (arg === '--from-version') {
      opts.fromVersion = argv[i + 1] ?? '';
      i += 1;
    } else if (arg === '--range') {
      opts.range = argv[i + 1] ?? '';
      i += 1;
    }
  }

  return opts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseCliArgs(process.argv.slice(2));
  const res = runBumpVersion(opts);
  if (opts.json) {
    console.log(
      JSON.stringify({
        previousVersion: res.previousVersion,
        previousLabel: res.previousLabel,
        nextVersion: res.nextVersion,
        nextLabel: res.nextLabel,
        date: res.date,
        highlights: res.highlights,
        dryRun: res.dryRun,
      })
    );
  } else {
    const modeTag = res.dryRun ? '[DRY-RUN] ' : '';
    console.log(`${modeTag}${res.previousLabel} -> ${res.nextLabel} (${res.date})`);
    for (const h of res.highlights) {
      console.log(`  - ${h}`);
    }
  }
}
