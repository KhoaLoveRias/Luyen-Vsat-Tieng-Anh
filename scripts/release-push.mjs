import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_CHANGELOG_PATH,
  formatVersionLabel,
  hasPendingChangelogUpdate,
  runBumpVersion,
} from './bump-version.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const SENSITIVE_PATTERNS = [
  /(^|\/)\.env($|\.)/i,
  /serviceAccount.*\.json$/i,
  /\.pem$/i,
  /\.key$/i,
  /(^|\/)config\.local\.json$/i,
];

function gitOut(args) {
  return execFileSync('git', args, {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function findSensitiveFiles(porcelainOutput) {
  const blocked = [];
  for (const line of porcelainOutput.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let filePath = line.slice(3).trim();
    const arrowIdx = filePath.indexOf(' -> ');
    if (arrowIdx !== -1) filePath = filePath.slice(arrowIdx + 4).trim();
    if (filePath.endsWith('.env.example')) continue;
    if (SENSITIVE_PATTERNS.some((re) => re.test(filePath))) {
      blocked.push(filePath);
    }
  }
  return blocked;
}

const rawArgs = process.argv.slice(2);
let notes = '';
for (let i = 0; i < rawArgs.length; i += 1) {
  const arg = rawArgs[i];
  if (arg === '--notes' || arg === '-n') {
    notes = rawArgs[i + 1] ?? '';
    i += 1;
  } else if (arg.startsWith('--notes=')) {
    notes = arg.slice('--notes='.length);
  } else if (!arg.startsWith('-')) {
    notes = notes ? `${notes}; ${arg}` : arg;
  }
}

const porcelain = gitOut(['status', '--porcelain']);
const blocked = findSensitiveFiles(porcelain);
if (blocked.length > 0) {
  console.error('🛑 Phát hiện file nhạy cảm trong working tree, hủy push:');
  for (const f of blocked) console.error(`  - ${f}`);
  process.exit(1);
}

let aheadCount = 0;
try {
  aheadCount = Number.parseInt(gitOut(['rev-list', '--count', '@{u}..HEAD']), 10) || 0;
} catch {
  aheadCount = 0;
}

if (!porcelain && aheadCount === 0) {
  console.log('ℹ️ Working tree sạch và không có commit mới cần push.');
  process.exit(0);
}

let versionLabel = formatVersionLabel(
  JSON.parse(fs.readFileSync(DEFAULT_CHANGELOG_PATH, 'utf8')).currentVersion
);

if (!hasPendingChangelogUpdate(repoRoot)) {
  const bumped = runBumpVersion({
    cwd: repoRoot,
    notes,
  });
  versionLabel = bumped.nextLabel;
  console.log(`🏷 Đã tăng phiên bản: ${bumped.previousLabel} → ${bumped.nextLabel}`);
} else {
  console.log(`🏷 Giữ nguyên phiên bản đã cập nhật sẵn: ${versionLabel}`);
}

execFileSync('git', ['add', '.'], { cwd: repoRoot, stdio: 'inherit' });

const hasStaged = spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: repoRoot }).status !== 0;
if (hasStaged) {
  const commitMsg = notes.trim()
    ? `chore(release): ${versionLabel} - ${notes.trim()}`
    : `chore(release): release ${versionLabel}`;
  execFileSync('git', ['commit', '-m', commitMsg], { cwd: repoRoot, stdio: 'inherit' });
}

const pushRes = spawnSync('git', ['push'], {
  cwd: repoRoot,
  stdio: 'inherit',
  env: {
    ...process.env,
    SKIP_VERSION_BUMP: '1',
  },
});

if (pushRes.status !== 0) {
  process.exit(pushRes.status || 1);
}

console.log(`✅ Đã đẩy phiên bản ${versionLabel} lên remote thành công.`);
