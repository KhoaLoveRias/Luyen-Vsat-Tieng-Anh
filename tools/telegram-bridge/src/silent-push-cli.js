import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executeGitPush } from './project.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../..');

function parseMessageArgs(argv) {
  let msg = '';
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-m' || arg === '--message' || arg === '--notes' || arg === '-n') {
      msg = argv[i + 1] ?? '';
      i += 1;
    } else if (arg.startsWith('--message=')) {
      msg = arg.slice('--message='.length);
    } else if (arg.startsWith('--notes=')) {
      msg = arg.slice('--notes='.length);
    } else if (!arg.startsWith('-')) {
      msg = msg ? `${msg} ${arg}` : arg;
    }
  }
  return msg.trim();
}

const parsedMsg = parseMessageArgs(process.argv.slice(2));
const customCommitMessage = parsedMsg || 'chore: silent update';

const res = await executeGitPush(repoRoot, {
  mode: 'silent',
  customCommitMessage
});

if (!res.ok) {
  if (res.reason === 'sensitive_files') {
    console.error('🛑 Phát hiện file nhạy cảm trong working tree, hủy push:');
    for (const f of res.blockedFiles || []) {
      console.error(`  - ${f}`);
    }
  } else {
    console.error(`❌ Silent push thất bại:\n${res.output || 'Lỗi không xác định'}`);
  }
  process.exit(1);
}

if (res.nothingToPush) {
  console.log(res.output);
  process.exit(0);
}

console.log(
  `✅ Đã cập nhật không thông báo thành công (giữ nguyên phiên bản ${res.versionLabel}, không hiện pop-up cho người dùng).`
);
if (res.commitSummary) {
  console.log(res.commitSummary);
}
