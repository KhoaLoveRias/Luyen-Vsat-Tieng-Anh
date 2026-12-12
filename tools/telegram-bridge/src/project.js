import { execFile as execFileCb } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  CHANGELOG_REL_PATH,
  formatVersionLabel,
  hasPendingChangelogUpdate
} from '../../../scripts/bump-version.mjs';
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

async function runCmd(cmd, args, cwd, extraEnv = null) {
  try {
    const options = {
      cwd,
      maxBuffer: 10 * 1024 * 1024
    };
    if (extraEnv && typeof extraEnv === 'object') {
      options.env = { ...process.env, ...extraEnv };
    }
    const { stdout, stderr } = await execFile(cmd, args, options);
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
 * Preview the version transition and popup highlights before confirming a push.
 */
export async function previewVersionPush(projectRoot, releaseNotes = '') {
  const changelogPath = path.join(projectRoot, CHANGELOG_REL_PATH);
  const rawChangelog = await fs.readFile(changelogPath, 'utf8');
  const currentData = JSON.parse(rawChangelog);

  if (hasPendingChangelogUpdate(projectRoot)) {
    const currentLabel = formatVersionLabel(currentData.currentVersion);
    const latestHighlights = Array.isArray(currentData.releases?.[0]?.highlights)
      ? currentData.releases[0].highlights
      : [];
    return {
      alreadyUpdated: true,
      previousLabel: null,
      nextLabel: currentLabel,
      transitionLabel: `${currentLabel} (đã cập nhật sẵn)`,
      highlights: latestHighlights
    };
  }

  const args = ['scripts/bump-version.mjs', '--dry-run', '--json'];
  if (releaseNotes && releaseNotes.trim()) {
    args.push('--notes', releaseNotes.trim());
  }

  const bumpRes = await runCmd('node', args, projectRoot);
  if (!bumpRes.ok) {
    throw new Error(`Không thể tính trước phiên bản mới: ${bumpRes.combined}`);
  }

  const parsed = JSON.parse(bumpRes.stdout.trim());
  return {
    alreadyUpdated: false,
    previousLabel: parsed.previousLabel,
    nextLabel: parsed.nextLabel,
    transitionLabel: `${parsed.previousLabel} → ${parsed.nextLabel}`,
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : []
  };
}

/**
 * Re-scan for sensitive files, bump version (+0.01 if needed), stage, commit, and push to remote.
 */
export async function executeGitPush(projectRoot, commitMessage, releaseNotes = '') {
  const status = await getGitStatus(projectRoot);
  if (!status.scanResult.safe) {
    return {
      ok: false,
      reason: 'sensitive_files',
      blockedFiles: status.scanResult.blockedFiles
    };
  }

  if (status.scanResult.allFiles.length === 0 && status.aheadCount === 0) {
    return {
      ok: true,
      nothingToPush: true,
      output: 'Working tree sạch và không có commit mới cần push.'
    };
  }

  const logs = [];
  let versionLabel = '';

  if (!hasPendingChangelogUpdate(projectRoot)) {
    const bumpArgs = ['scripts/bump-version.mjs', '--json'];
    if (releaseNotes && releaseNotes.trim()) {
      bumpArgs.push('--notes', releaseNotes.trim());
    }
    const bumpRes = await runCmd('node', bumpArgs, projectRoot);
    if (!bumpRes.ok) {
      return {
        ok: false,
        reason: 'git_error',
        output: tailLines(bumpRes.combined, 30)
      };
    }
    const parsed = JSON.parse(bumpRes.stdout.trim());
    versionLabel = parsed.nextLabel;
    logs.push(`🏷 Tăng phiên bản: ${parsed.previousLabel} → ${parsed.nextLabel}`);
  } else {
    const rawChangelog = await fs.readFile(path.join(projectRoot, CHANGELOG_REL_PATH), 'utf8');
    versionLabel = formatVersionLabel(JSON.parse(rawChangelog).currentVersion);
  }

  const postBumpStatus = await getGitStatus(projectRoot);
  if (!postBumpStatus.scanResult.safe) {
    return {
      ok: false,
      reason: 'sensitive_files',
      blockedFiles: postBumpStatus.scanResult.blockedFiles
    };
  }

  if (postBumpStatus.scanResult.allFiles.length > 0) {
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
  }

  const pushRes = await runCmd('git', ['push'], projectRoot, { SKIP_VERSION_BUMP: '1' });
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
    versionLabel,
    output: tailLines(logs.join('\n'), 30) || 'git push thành công.'
  };
}
