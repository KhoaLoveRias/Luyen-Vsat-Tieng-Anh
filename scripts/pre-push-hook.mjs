import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHANGELOG_REL_PATH,
  hasPendingChangelogUpdate,
  runBumpVersion,
} from './bump-version.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const ZERO_SHA = '0'.repeat(40);

function gitOut(args) {
  try {
    return execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return '';
  }
}

function readPushRefsFromStdin() {
  try {
    const raw = fs.readFileSync(0, 'utf8').trim();
    if (!raw) return [];
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim().split(/\s+/))
      .filter((parts) => parts.length >= 4)
      .map(([localRef, localSha, remoteRef, remoteSha]) => ({
        localRef,
        localSha,
        remoteRef,
        remoteSha,
      }));
  } catch {
    return [];
  }
}

if (process.env.SKIP_VERSION_BUMP === '1') {
  process.exit(0);
}

const remoteName = process.argv[2] || 'origin';
const refs = readPushRefsFromStdin();

if (refs.length > 0) {
  const pushableBranches = refs.filter(
    (r) =>
      r.localRef.startsWith('refs/heads/') &&
      r.localSha !== ZERO_SHA &&
      r.localSha !== r.remoteSha
  );
  if (pushableBranches.length === 0) {
    process.exit(0);
  }
}

const currentBranch = gitOut(['branch', '--show-current']);
if (!currentBranch) {
  process.exit(0);
}

let commitRange = '';
const branchRef = refs.find((r) => r.localRef === `refs/heads/${currentBranch}`);
if (branchRef && branchRef.remoteSha && branchRef.remoteSha !== ZERO_SHA) {
  const validRemote = gitOut(['cat-file', '-t', branchRef.remoteSha]);
  if (validRemote === 'commit') {
    commitRange = `${branchRef.remoteSha}..HEAD`;
  }
}

if (hasPendingChangelogUpdate(repoRoot, commitRange)) {
  process.exit(0);
}

const dirtyStatus = gitOut(['status', '--porcelain']);
if (dirtyStatus) {
  console.error(
    '\n[pre-push] Working tree đang có thay đổi chưa commit nên không thể tự động tăng phiên bản.\n' +
      'Vui lòng commit trước hoặc dùng: npm run push -- "Mô tả cập nhật"\n'
  );
  process.exit(1);
}

const bumped = runBumpVersion({
  cwd: repoRoot,
  range: commitRange,
});

execFileSync('git', ['add', CHANGELOG_REL_PATH], { cwd: repoRoot, stdio: 'inherit' });
execFileSync(
  'git',
  ['commit', '--no-verify', '-m', `chore(release): bump version to ${bumped.nextLabel}`],
  { cwd: repoRoot, stdio: 'inherit' }
);

const pushResult = spawnSync(
  'git',
  ['push', remoteName, `HEAD:refs/heads/${currentBranch}`],
  {
    cwd: repoRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      SKIP_VERSION_BUMP: '1',
    },
  }
);

if (pushResult.status !== 0) {
  process.exit(pushResult.status || 1);
}

console.log(`✅ Đã tự động tăng phiên bản lên ${bumped.nextLabel} và đẩy thành công lên remote`);
// Exit non-zero so the outer git push terminates without pushing the stale pre-bump SHA.
process.exit(1);
