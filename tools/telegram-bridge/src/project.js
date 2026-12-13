import { execFile as execFileCb } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  CHANGELOG_REL_PATH,
  formatVersionLabel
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

async function runCmd(cmd, args, cwd, extraEnv = null, timeoutMs = 0) {
  try {
    const options = {
      cwd,
      maxBuffer: 10 * 1024 * 1024
    };
    if (extraEnv && typeof extraEnv === 'object') {
      options.env = { ...process.env, ...extraEnv };
    }
    if (timeoutMs > 0) {
      options.timeout = timeoutMs;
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
 * Resolve unpushed commit count and range from upstream tracking branch or remote ref.
 */
export async function resolveUnpushedState(projectRoot) {
  const upstreamRes = await runCmd(
    'git',
    ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'],
    projectRoot
  );
  if (upstreamRes.ok && upstreamRes.stdout.trim()) {
    const upstreamRef = upstreamRes.stdout.trim();
    const countRes = await runCmd('git', ['rev-list', '--count', `${upstreamRef}..HEAD`], projectRoot);
    const aheadCount = countRes.ok ? Number.parseInt(countRes.stdout.trim(), 10) || 0 : 0;
    return {
      aheadCount,
      unpushedRange: `${upstreamRef}..HEAD`
    };
  }

  const branchRes = await runCmd('git', ['branch', '--show-current'], projectRoot);
  const branch = branchRes.ok ? branchRes.stdout.trim() : '';
  if (!branch) {
    return { aheadCount: 0, unpushedRange: '' };
  }

  const [remoteRes, mergeRes] = await Promise.all([
    runCmd('git', ['config', '--get', `branch.${branch}.remote`], projectRoot),
    runCmd('git', ['config', '--get', `branch.${branch}.merge`], projectRoot)
  ]);

  const targetRemote = (remoteRes.ok && remoteRes.stdout.trim()) || 'origin';
  const targetRef = (mergeRes.ok && mergeRes.stdout.trim()) || `refs/heads/${branch}`;

  const lsRemoteRes = await runCmd(
    'git',
    ['ls-remote', targetRemote, targetRef],
    projectRoot,
    { GIT_TERMINAL_PROMPT: '0' },
    4000
  );

  if (lsRemoteRes.ok && lsRemoteRes.stdout.trim()) {
    const shaMatch = lsRemoteRes.stdout.trim().match(/^([0-9a-fA-F]{40})\s+/);
    if (shaMatch) {
      const sha = shaMatch[1];
      const catRes = await runCmd('git', ['cat-file', '-t', sha], projectRoot);
      if (catRes.ok && catRes.stdout.trim() === 'commit') {
        const countRes = await runCmd('git', ['rev-list', '--count', `${sha}..HEAD`], projectRoot);
        const aheadCount = countRes.ok ? Number.parseInt(countRes.stdout.trim(), 10) || 0 : 0;
        return {
          aheadCount,
          unpushedRange: `${sha}..HEAD`
        };
      }
    }
  }

  if (targetRemote === 'origin') {
    const originRef = `origin/${branch}`;
    const verifyRes = await runCmd('git', ['rev-parse', '--verify', originRef], projectRoot);
    if (verifyRes.ok) {
      const countRes = await runCmd('git', ['rev-list', '--count', `${originRef}..HEAD`], projectRoot);
      const aheadCount = countRes.ok ? Number.parseInt(countRes.stdout.trim(), 10) || 0 : 0;
      return {
        aheadCount,
        unpushedRange: `${originRef}..HEAD`
      };
    }
  }

  return { aheadCount: 0, unpushedRange: '' };
}

/**
 * Inspect git status, unpushed commit count, and sensitive file scan at `projectRoot`.
 */
export async function getGitStatus(projectRoot) {
  const [sbRes, shortRes, porcelainRes, unpushedState] = await Promise.all([
    runCmd('git', ['status', '-sb'], projectRoot),
    runCmd('git', ['status', '--short'], projectRoot),
    runCmd('git', ['status', '--porcelain'], projectRoot),
    resolveUnpushedState(projectRoot)
  ]);

  if (!sbRes.ok) {
    throw new Error(`Không đọc được git status: ${sbRes.combined}`);
  }

  const porcelainOutput = porcelainRes.stdout || '';
  const changedFileCount = porcelainOutput
    .split(/\r?\n/)
    .filter((line) => line.length >= 4).length;

  const { aheadCount, unpushedRange } = unpushedState;
  let unpushedCommits = '';
  if (aheadCount > 0 && unpushedRange) {
    const logRes = await runCmd(
      'git',
      ['log', unpushedRange, '--oneline', '--no-decorate', '-n', '10'],
      projectRoot
    );
    if (logRes.ok && logRes.stdout.trim()) {
      unpushedCommits = logRes.stdout.trim();
    }
  }

  return {
    shortBranchOutput: sbRes.stdout.trimEnd(),
    shortStatusOutput: (shortRes.stdout || '').trimEnd(),
    porcelainOutput,
    changedFileCount,
    scanResult: scanSensitiveFiles(porcelainOutput),
    aheadCount,
    unpushedRange,
    unpushedCommits
  };
}

/**
 * Preview the version transition and popup highlights before confirming a push.
 */
export async function previewVersionPush(projectRoot, releaseNotes = '', unpushedRange = '') {
  const rangeArg = unpushedRange || 'HEAD..HEAD';
  const args = ['scripts/bump-version.mjs', '--dry-run', '--json', '--range', rangeArg];
  if (releaseNotes && releaseNotes.trim()) {
    args.push('--notes', releaseNotes.trim());
  }

  const bumpRes = await runCmd('node', args, projectRoot);
  if (!bumpRes.ok) {
    throw new Error(`Không thể tính trước phiên bản mới: ${bumpRes.combined}`);
  }

  const parsed = JSON.parse(bumpRes.stdout.trim());
  return {
    currentVersion: parsed.previousVersion,
    currentLabel: parsed.previousLabel,
    previousLabel: parsed.previousLabel,
    nextVersion: parsed.nextVersion,
    nextLabel: parsed.nextLabel,
    transitionLabel: `${parsed.previousLabel} → ${parsed.nextLabel}`,
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : []
  };
}

/**
 * Build a compact commit + file stat summary for Telegram/CLI output (max 20 lines).
 */
export async function buildCommitSummary(projectRoot, commitCount = 1) {
  const count = Math.min(Math.max(1, Number(commitCount) || 1), 5);
  const res = await runCmd(
    'git',
    ['log', '-n', String(count), '--stat=60', '--oneline', '--no-decorate'],
    projectRoot
  );
  if (!res.ok || !res.stdout.trim()) {
    return 'git push thành công.';
  }
  const lines = res.stdout.trimEnd().split(/\r?\n/);
  if (lines.length <= 20) {
    return lines.join('\n');
  }
  return [...lines.slice(0, 18), '...', lines[lines.length - 1]].join('\n');
}

/**
 * Re-scan for sensitive files, optionally bump version (+0.01 in notify mode), stage, commit, and push to remote.
 */
export async function executeGitPush(
  projectRoot,
  { mode = 'notify', releaseNotes = '', customCommitMessage = '' } = {}
) {
  const preStatus = await getGitStatus(projectRoot);
  if (!preStatus.scanResult.safe) {
    return {
      ok: false,
      reason: 'sensitive_files',
      blockedFiles: preStatus.scanResult.blockedFiles
    };
  }

  if (preStatus.changedFileCount === 0 && preStatus.aheadCount === 0) {
    return {
      ok: true,
      nothingToPush: true,
      output: '✅ Hiện không có thay đổi nào mới để cập nhật lên remote.'
    };
  }

  const logs = [];
  const trimmedNotes = releaseNotes.trim();
  const trimmedCustomMsg = customCommitMessage.trim();

  if (mode === 'silent') {
    const rawChangelog = await fs.readFile(path.join(projectRoot, CHANGELOG_REL_PATH), 'utf8');
    const currentLabel = formatVersionLabel(JSON.parse(rawChangelog).currentVersion);

    let didCommit = false;
    if (preStatus.changedFileCount > 0) {
      const addRes = await runCmd('git', ['add', '-A'], projectRoot);
      if (!addRes.ok) {
        return {
          ok: false,
          reason: 'git_error',
          output: tailLines(addRes.combined, 30)
        };
      }

      const diffCached = await runCmd('git', ['diff', '--cached', '--quiet'], projectRoot);
      if (!diffCached.ok) {
        const silentMsg = trimmedCustomMsg
          ? trimmedCustomMsg
          : trimmedNotes
            ? `chore: silent update via telegram bridge - ${trimmedNotes}`
            : 'chore: silent update via telegram bridge';

        const commitRes = await runCmd('git', ['commit', '-m', silentMsg], projectRoot);
        if (!commitRes.ok) {
          return {
            ok: false,
            reason: 'git_error',
            output: tailLines(commitRes.combined, 30)
          };
        }
        didCommit = true;
        if (commitRes.combined) {
          logs.push(commitRes.combined);
        }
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

    const commitSummary = await buildCommitSummary(
      projectRoot,
      preStatus.aheadCount + (didCommit ? 1 : 0)
    );

    return {
      ok: true,
      mode: 'silent',
      nothingToPush: false,
      versionLabel: currentLabel,
      didCommit,
      commitSummary,
      output: tailLines(logs.join('\n'), 30) || commitSummary
    };
  }

  // Notify mode: bump version (+0.01), commit, and push with SKIP_VERSION_BUMP=1
  const rangeArg =
    preStatus.aheadCount > 0 && preStatus.unpushedRange ? preStatus.unpushedRange : 'HEAD..HEAD';
  const bumpArgs = ['scripts/bump-version.mjs', '--json', '--range', rangeArg];
  if (trimmedNotes) {
    bumpArgs.push('--notes', trimmedNotes);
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
  logs.push(`🏷 Tăng phiên bản: ${parsed.previousLabel} → ${parsed.nextLabel}`);

  const postBumpStatus = await getGitStatus(projectRoot);
  if (!postBumpStatus.scanResult.safe) {
    return {
      ok: false,
      reason: 'sensitive_files',
      blockedFiles: postBumpStatus.scanResult.blockedFiles
    };
  }

  const addRes = await runCmd('git', ['add', '-A'], projectRoot);
  if (!addRes.ok) {
    return {
      ok: false,
      reason: 'git_error',
      output: tailLines(addRes.combined, 30)
    };
  }

  let didCommit = false;
  const diffCached = await runCmd('git', ['diff', '--cached', '--quiet'], projectRoot);
  if (!diffCached.ok) {
    const commitMsg = trimmedCustomMsg
      ? trimmedCustomMsg
      : trimmedNotes
        ? `chore(release): ${parsed.nextLabel} - ${trimmedNotes}`
        : preStatus.changedFileCount === 0
          ? `chore(release): bump version to ${parsed.nextLabel}`
          : `chore(release): release ${parsed.nextLabel}`;

    const commitRes = await runCmd('git', ['commit', '-m', commitMsg], projectRoot);
    if (!commitRes.ok) {
      return {
        ok: false,
        reason: 'git_error',
        output: tailLines(commitRes.combined, 30)
      };
    }
    didCommit = true;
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

  const commitSummary = await buildCommitSummary(
    projectRoot,
    preStatus.aheadCount + (didCommit ? 1 : 0)
  );

  return {
    ok: true,
    mode: 'notify',
    nothingToPush: false,
    previousLabel: parsed.previousLabel,
    versionLabel: parsed.nextLabel,
    transitionLabel: `${parsed.previousLabel} → ${parsed.nextLabel}`,
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
    didCommit,
    commitSummary,
    output: tailLines(logs.join('\n'), 30) || commitSummary
  };
}
