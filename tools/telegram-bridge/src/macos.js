import { execFile as execFileCb, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFile = promisify(execFileCb);

const JXA_SCREEN_SIZE_SCRIPT =
  "ObjC.import('AppKit'); const f = $.NSScreen.mainScreen.frame; JSON.stringify({ width: Math.round(f.size.width), height: Math.round(f.size.height) });";

const JXA_MOUSE_POS_SCRIPT =
  "ObjC.import('CoreGraphics'); const ev = $.CGEventCreate(null); const loc = $.CGEventGetLocation(ev); JSON.stringify({ x: Math.round(loc.x), y: Math.round(loc.y) });";

const JXA_CLICK_SCRIPT = `
ObjC.import('CoreGraphics');
function run(argv) {
  const x = Number(argv[0]);
  const y = Number(argv[1]);
  const pt = $.CGPointMake(x, y);
  const move = $.CGEventCreateMouseEvent(null, $.kCGEventMouseMoved, pt, $.kCGMouseButtonLeft);
  $.CGEventPost($.kCGHIDEventTap, move);
  delay(0.05);
  const down = $.CGEventCreateMouseEvent(null, $.kCGEventLeftMouseDown, pt, $.kCGMouseButtonLeft);
  $.CGEventPost($.kCGHIDEventTap, down);
  delay(0.05);
  const up = $.CGEventCreateMouseEvent(null, $.kCGEventLeftMouseUp, pt, $.kCGMouseButtonLeft);
  $.CGEventPost($.kCGHIDEventTap, up);
}
`.trim();

/**
 * Async delay helper.
 */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Copy UTF-8 text (including Vietnamese diacritics and newlines) to macOS clipboard via pbcopy.
 */
export function copyToClipboard(text) {
  return new Promise((resolve, reject) => {
    const child = spawn('pbcopy', [], {
      env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' }
    });

    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`pbcopy exited with code ${code}: ${stderr.trim()}`));
      }
    });

    child.stdin.write(Buffer.from(String(text ?? ''), 'utf8'));
    child.stdin.end();
  });
}

/**
 * Validate logical screen coordinates object ({ x, y }).
 */
export function hasValidCoords(coords) {
  if (!coords || typeof coords !== 'object') return false;
  const x = Number(coords.x);
  const y = Number(coords.y);
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0;
}

/**
 * Bring the target macOS application to foreground and wait 500ms.
 */
export async function activateApp(appName) {
  await execFile('osascript', [
    '-e',
    'on run argv',
    '-e',
    'tell application (item 1 of argv) to activate',
    '-e',
    'end run',
    '--',
    appName
  ]);
  await sleep(500);
}

/**
 * Launch/unhide/unminimize the target macOS application and bring its window to foreground.
 */
export async function bringAppToFront(appName) {
  const script = `
on run argv
  set targetApp to item 1 of argv
  tell application targetApp
    try
      reopen
    end try
    activate
  end tell
  try
    tell application "System Events"
      if exists process targetApp then
        tell process targetApp
          set visible to true
          repeat with w in windows
            try
              if value of attribute "AXMinimized" of w is true then
                set value of attribute "AXMinimized" of w to false
              end if
            end try
          end repeat
          set frontmost to true
        end tell
      end if
    end tell
  end try
  tell application targetApp to activate
end run
`.trim();

  await execFile('osascript', ['-e', script, '--', appName]);
  await sleep(600);
}

/**
 * Get the logical width & height of the main macOS display using JXA AppKit.
 */
export async function getScreenLogicalSize() {
  const { stdout } = await execFile('osascript', ['-l', 'JavaScript', '-e', JXA_SCREEN_SIZE_SCRIPT]);
  const parsed = JSON.parse(stdout.trim());
  return {
    width: Number(parsed.width),
    height: Number(parsed.height)
  };
}

/**
 * Read current mouse pointer logical coordinates on macOS using JXA CoreGraphics.
 */
export async function getMousePosition() {
  const { stdout } = await execFile('osascript', ['-l', 'JavaScript', '-e', JXA_MOUSE_POS_SCRIPT]);
  const parsed = JSON.parse(stdout.trim());
  return {
    x: Number(parsed.x),
    y: Number(parsed.y)
  };
}

/**
 * Perform a native left mouse click at logical screen coordinates (x, y) via JXA CoreGraphics.
 */
export async function clickAt(x, y) {
  const nx = Number(x);
  const ny = Number(y);
  if (!Number.isFinite(nx) || !Number.isFinite(ny) || nx < 0 || ny < 0) {
    throw new Error(`Tọa độ click không hợp lệ: (${x}, ${y})`);
  }

  await execFile('osascript', [
    '-l',
    'JavaScript',
    '-e',
    JXA_CLICK_SCRIPT,
    '--',
    String(Math.round(nx)),
    String(Math.round(ny))
  ]);
}

/**
 * Paste UTF-8 prompt via clipboard + Cmd+V into Antigravity and press Return (or Cmd+Return).
 * Optionally clicks `newChatCoords` first to start a New Conversation.
 */
export async function pasteAndSubmit({
  text,
  appName,
  submitKey = 'enter',
  chatCoords,
  newChatCoords = null
}) {
  await copyToClipboard(text);
  await bringAppToFront(appName);

  if (hasValidCoords(newChatCoords)) {
    await clickAt(Number(newChatCoords.x), Number(newChatCoords.y));
    await sleep(750);
  }

  if (hasValidCoords(chatCoords)) {
    await clickAt(Number(chatCoords.x), Number(chatCoords.y));
    await sleep(200);
  }

  await execFile('osascript', [
    '-e',
    'tell application "System Events" to keystroke "v" using command down'
  ]);
  await sleep(400);

  const submitScript =
    submitKey === 'cmd+enter'
      ? 'tell application "System Events" to key code 36 using command down'
      : 'tell application "System Events" to key code 36';
  await execFile('osascript', ['-e', submitScript]);
}

/**
 * Focus the app and press Return (or Cmd+Return).
 */
export async function pressEnter({ appName, useCmd = false }) {
  await activateApp(appName);
  const script = useCmd
    ? 'tell application "System Events" to key code 36 using command down'
    : 'tell application "System Events" to key code 36';
  await execFile('osascript', ['-e', script]);
}

/**
 * Capture the main screen silently, compress to JPEG with sips for fast 4G transfer,
 * and return the image path, logical screen size, and a cleanup callback.
 */
export async function captureScreenshot(tmpDir) {
  await fs.mkdir(tmpDir, { recursive: true });
  const stem = `shot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const rawPngPath = path.join(tmpDir, `${stem}.png`);
  const jpgPath = path.join(tmpDir, `${stem}.jpg`);

  await execFile('screencapture', ['-x', '-m', rawPngPath]);
  const { width, height } = await getScreenLogicalSize();

  let finalPath = rawPngPath;
  try {
    await execFile('sips', [
      '-s',
      'format',
      'jpeg',
      '-s',
      'formatOptions',
      '80',
      '-Z',
      '1920',
      rawPngPath,
      '--out',
      jpgPath
    ]);
    await fs.rm(rawPngPath, { force: true });
    finalPath = jpgPath;
  } catch {
    finalPath = rawPngPath;
  }

  return {
    filePath: finalPath,
    width,
    height,
    cleanup: async () => {
      await fs.rm(finalPath, { force: true }).catch(() => {});
      if (finalPath !== rawPngPath) {
        await fs.rm(rawPngPath, { force: true }).catch(() => {});
      }
    }
  };
}

/**
 * Capture only the top macOS menu bar strip as a fallback for reading `Ctx:` visually.
 */
export async function captureMenuBarCrop(tmpDir) {
  await fs.mkdir(tmpDir, { recursive: true });
  const stem = `shot-menubar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const rawPngPath = path.join(tmpDir, `${stem}.png`);
  const jpgPath = path.join(tmpDir, `${stem}.jpg`);

  const { width } = await getScreenLogicalSize();
  const cropHeight = 40;
  await execFile('screencapture', ['-x', '-R', `0,0,${width},${cropHeight}`, rawPngPath]);

  let finalPath = rawPngPath;
  try {
    await execFile('sips', [
      '-s',
      'format',
      'jpeg',
      '-s',
      'formatOptions',
      '85',
      rawPngPath,
      '--out',
      jpgPath
    ]);
    await fs.rm(rawPngPath, { force: true });
    finalPath = jpgPath;
  } catch {
    finalPath = rawPngPath;
  }

  return {
    filePath: finalPath,
    width,
    height: cropHeight,
    cleanup: async () => {
      await fs.rm(finalPath, { force: true }).catch(() => {});
      if (finalPath !== rawPngPath) {
        await fs.rm(rawPngPath, { force: true }).catch(() => {});
      }
    }
  };
}

/**
 * Remove any leftover screenshot files inside tmpDir.
 */
export async function cleanupTmpDir(tmpDir) {
  try {
    const entries = await fs.readdir(tmpDir);
    await Promise.all(
      entries
        .filter((name) => name.startsWith('shot-'))
        .map((name) => fs.rm(path.join(tmpDir, name), { force: true }))
    );
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      throw err;
    }
  }
}

/**
 * Manage a background `caffeinate -dimsu` child process to keep the Mac awake.
 */
export class CaffeinateManager {
  constructor() {
    this.child = null;
  }

  isActive() {
    return Boolean(this.child && this.child.exitCode === null && !this.child.killed);
  }

  start() {
    if (this.isActive()) {
      return false;
    }
    const child = spawn('caffeinate', ['-dimsu'], { stdio: 'ignore' });
    child.on('exit', () => {
      if (this.child === child) {
        this.child = null;
      }
    });
    child.on('error', () => {
      if (this.child === child) {
        this.child = null;
      }
    });
    this.child = child;
    return true;
  }

  stop() {
    if (!this.child) {
      return false;
    }
    const proc = this.child;
    this.child = null;
    try {
      proc.kill('SIGTERM');
    } catch {
      // Ignore already exited process
    }
    return true;
  }

  toggle() {
    if (this.isActive()) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }
}

/**
 * Parse `pmset -g batt` output into a concise Vietnamese battery/power string.
 */
export function parseBatteryOutput(raw) {
  const text = String(raw || '').trim();
  if (!text) {
    return 'Không đọc được thông tin nguồn';
  }

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const sourceLine = lines[0] || '';
  const batteryLine = lines.find((l) => /\d+%/.test(l));

  if (!batteryLine) {
    if (sourceLine.includes('AC Power')) {
      return 'Nguồn AC (không có pin / Mac để bàn)';
    }
    return sourceLine;
  }

  const pctMatch = batteryLine.match(/(\d+%)/);
  const pct = pctMatch ? pctMatch[1] : '?%';
  const lower = batteryLine.toLowerCase();

  let state = 'Đang dùng pin';
  if (lower.includes('charged')) {
    state = 'Đã sạc đầy (AC)';
  } else if (lower.includes('finishing charge') || (lower.includes('charging') && !lower.includes('discharging'))) {
    state = 'Đang sạc (AC)';
  } else if (lower.includes('ac attached')) {
    state = 'Cắm sạc (chưa sạc)';
  } else if (sourceLine.includes('AC Power') && !lower.includes('discharging')) {
    state = 'Nguồn AC';
  }

  const remainMatch = batteryLine.match(/(\d+:\d+)\s+remaining/i);
  const remain = remainMatch ? `, còn ${remainMatch[1]}` : '';
  return `${pct} — ${state}${remain}`;
}

async function safeExecFile(cmd, args) {
  try {
    return await execFile(cmd, args);
  } catch {
    return { stdout: '', stderr: '' };
  }
}

/**
 * Collect battery, caffeinate, Antigravity, and Vite dev server status on macOS.
 */
export async function getSystemStatus({ appName = 'Antigravity', caffeinateActive = false }) {
  const [battResult, psResult] = await Promise.all([
    safeExecFile('pmset', ['-g', 'batt']),
    safeExecFile('ps', ['-ax', '-o', 'comm=,args='])
  ]);

  const batteryText = parseBatteryOutput(battResult.stdout);
  const procLines = String(psResult.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const appNeedle = appName.toLowerCase();
  const antigravityRunning = procLines.some((line) => {
    const lower = line.toLowerCase();
    return (
      lower.includes(`/${appNeedle}.app/`) ||
      lower.endsWith(`/${appNeedle}`) ||
      lower.startsWith(`${appNeedle} `) ||
      lower === appNeedle
    );
  });

  const viteRunning = procLines.some((line) => {
    const lower = line.toLowerCase();
    if (lower.includes('telegram-bridge')) {
      return false;
    }
    return /(^|[\/\s])vite(\s|$)/.test(lower) || lower.includes('node_modules/.bin/vite');
  });

  return {
    batteryText,
    caffeinateActive,
    antigravityRunning,
    viteRunning
  };
}
