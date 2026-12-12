import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const gitDir = path.join(repoRoot, '.git');
const hookFile = path.join(repoRoot, '.githooks', 'pre-push');

if (!fs.existsSync(gitDir)) {
  console.log('[hooks:install] Không tìm thấy thư mục .git, bỏ qua cài đặt hook.');
  process.exit(0);
}

if (fs.existsSync(hookFile)) {
  fs.chmodSync(hookFile, 0o755);
}

execFileSync('git', ['config', 'core.hooksPath', '.githooks'], {
  cwd: repoRoot,
  stdio: 'inherit',
});

console.log('✅ Đã kích hoạt Git hooks tại .githooks (core.hooksPath=.githooks).');
