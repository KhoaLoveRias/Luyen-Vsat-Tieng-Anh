import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import { scanSensitiveFiles } from './security.js';

const execFile = promisify(execFileCb);

/**
 * Return the last `maxLines` lines of text.
 */
export function tailLines(text, maxLines = 30) {
  const lines = String(text || '').trimEnd().split(/\r?\n/);
  if (lines.length <= maxLines) {
    return lines.join('\n');
  }
  return lines.slice(-maxLines).join('\n');
}

async function runCmd(cmd, args, cwd) {
  try {
    const { stdout, stderr } = await execFile(cmd, args, {
      cwd,
      maxBuffer: 10 * 1024 * 1024
    });
    return {
      ok: true,
      stdout: stdout || '',
      stderr: stderr || '',
      combined: `${stdout || ''}\n${stderr || ''}`.trim()
    };
  } catch (err) {
    const stdout = err.stdout ? String(err.stdout) : '';
    const stderr = err.stderr ? String(err.stderr) : '';
    const msg = err.message ? String(err.message) : '';
    return {
      ok: false,
      stdout,
      stderr,
      combined: `${stdout}\n${stderr}\n${msg}`.trim()
    };
  }
}

/**
 * Run `npm run test:parser` followed by `npm run build` at `projectRoot`.
 */
export async function runTestAndBuild(projectRoot) {
  const start = Date.now();

  const parserRes = await runCmd('npm', ['run', 'test:parser'], projectRoot);
  if (!parserRes.ok) {
    return {
      ok: false,
      failedStep: 'npm run test:parser',
      durationSec: ((Date.now() - start) / 1000).toFixed(1),
      tailLogs: tailLines(parserRes.combined, 30)
    };
  }

  const buildRes = await runCmd('npm', ['run', 'build'], projectRoot);
  if (!buildRes.ok) {
    return {
      ok: false,
      failedStep: 'npm run build',
      durationSec: ((Date.now() - start) / 1000).toFixed(1),
      tailLogs: tailLines(buildRes.combined, 30)
    };
  }

  return {
    ok: true,
    failedStep: null,
    durationSec: ((Date.now() - start) / 1000).toFixed(1),
    tailLogs: ''
  };
}

/**
 * Inspect git status, unpushed commit count, and sensitive file scan at `projectRoot`.
 */
export async function getGitStatus(projectRoot) {
  const [sbRes, porcelainRes, aheadRes] = await Promise.all([
    runCmd('git', ['status', '-sb'], projectRoot),
    runCmd('git', ['status', '--porcelain'], projectRoot),
    runCmd('git', ['rev-list', '--count', '@{u}..HEAD'], projectRoot)
  ]);

  if (!sbRes.ok) {
    throw new Error(`Không đọc được git status: ${sbRes.combined}`);
  }

  const aheadCount = aheadRes.ok ? Number.parseInt(aheadRes.stdout.trim(), 10) || 0 : 0;
  const porcelainOutput = porcelainRes.stdout || '';

  return {
    shortBranchOutput: sbRes.stdout.trimEnd(),
    porcelainOutput,
    scanResult: scanSensitiveFiles(porcelainOutput),
    aheadCount
  };
}

/**
 * Re-scan for sensitive files, then stage, commit, and push to remote (Vercel auto-deploy).
 */
export async function executeGitPush(projectRoot, commitMessage) {
  const status = await getGitStatus(projectRoot);
  if (!status.scanResult.safe) {
    return {
      ok: false,
      reason: 'sensitive_files',
      blockedFiles: status.scanResult.blockedFiles
    };
  }

  const logs = [];
  if (status.scanResult.allFiles.length > 0) {
    const addRes = await runCmd('git', ['add', '.'], projectRoot);
    if (!addRes.ok) {
      return {
        ok: false,
        reason: 'git_error',
        output: tailLines(addRes.combined, 30)
      };
    }

    const commitRes = await runCmd('git', ['commit', '-m', commitMessage], projectRoot);
    if (!commitRes.ok) {
      return {
        ok: false,
        reason: 'git_error',
        output: tailLines(commitRes.combined, 30)
      };
    }
    if (commitRes.combined) {
      logs.push(commitRes.combined);
    }
  } else if (status.aheadCount === 0) {
    return {
      ok: true,
      nothingToPush: true,
      output: 'Working tree sạch và không có commit mới cần push.'
    };
  }

  const pushRes = await runCmd('git', ['push'], projectRoot);
  if (!pushRes.ok) {
    return {
      ok: false,
      reason: 'git_error',
      output: tailLines(pushRes.combined, 30)
    };
  }
  if (pushRes.combined) {
    logs.push(pushRes.combined);
  }

  return {
    ok: true,
    nothingToPush: false,
    output: tailLines(logs.join('\n'), 30) || 'git push thành công.'
  };
}
