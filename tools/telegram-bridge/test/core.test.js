import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { PromptBuffer, formatPromptPreview } from '../src/buffer.js';
import { BRIDGE_ROOT, loadEnvConfig } from '../src/config.js';
import {
  getMousePosition,
  getScreenLogicalSize,
  getSystemStatus,
  parseBatteryOutput,
  sleep
} from '../src/macos.js';
import { tailLines } from '../src/project.js';
import { createWhitelistMiddleware, isAllowedUser, scanSensitiveFiles } from '../src/security.js';

test('isAllowedUser enforces strict numeric match', () => {
  assert.equal(isAllowedUser(123456789, '123456789'), true);
  assert.equal(isAllowedUser('123456789', '123456789'), true);
  assert.equal(isAllowedUser(999999999, '123456789'), false);
  assert.equal(isAllowedUser(undefined, '123456789'), false);
  assert.equal(isAllowedUser(123456789, ''), false);
  assert.equal(isAllowedUser('abc', 'abc'), false);
});

test('createWhitelistMiddleware blocks unauthorized user silently and allows owner', async () => {
  const warnings = [];
  const logger = { warn: (msg) => warnings.push(msg) };
  const middleware = createWhitelistMiddleware('777888999', logger);

  let nextCalled = false;
  let replied = false;
  let callbackAnswered = false;

  await middleware(
    {
      from: { id: 111222333, username: 'intruder' },
      update: { update_id: 1, message: {} },
      reply: async () => {
        replied = true;
      },
      answerCallbackQuery: async () => {
        callbackAnswered = true;
      }
    },
    async () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, false);
  assert.equal(replied, false);
  assert.equal(callbackAnswered, false);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /111222333/);

  await middleware(
    {
      from: { id: 777888999, username: 'owner' },
      update: { update_id: 2, message: {} }
    },
    async () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, true);
});

test('loadEnvConfig validates required fields and resolves PROJECT_ROOT', () => {
  assert.throws(
    () => loadEnvConfig({ ALLOWED_USER_ID: '12345' }),
    /TELEGRAM_BOT_TOKEN/
  );
  assert.throws(
    () => loadEnvConfig({ TELEGRAM_BOT_TOKEN: 'tok' }),
    /ALLOWED_USER_ID/
  );
  assert.throws(
    () => loadEnvConfig({ TELEGRAM_BOT_TOKEN: 'tok', ALLOWED_USER_ID: 'not-a-number' }),
    /ALLOWED_USER_ID/
  );
  assert.throws(
    () =>
      loadEnvConfig({
        TELEGRAM_BOT_TOKEN: 'tok',
        ALLOWED_USER_ID: '12345',
        SUBMIT_KEY: 'space'
      }),
    /SUBMIT_KEY/
  );

  const cfg = loadEnvConfig({
    TELEGRAM_BOT_TOKEN: '123:abc',
    ALLOWED_USER_ID: '987654321',
    ANTIGRAVITY_APP_NAME: 'Antigravity',
    SUBMIT_KEY: 'cmd+enter',
    PROJECT_ROOT: '../..'
  });

  assert.equal(cfg.botToken, '123:abc');
  assert.equal(cfg.allowedUserId, '987654321');
  assert.equal(cfg.appName, 'Antigravity');
  assert.equal(cfg.submitKey, 'cmd+enter');
  assert.equal(cfg.projectRoot, path.resolve(BRIDGE_ROOT, '../..'));
});

test('PromptBuffer merges rapid chunks in arrival order and supports clear()', async () => {
  const buffer = new PromptBuffer(60);
  const flushed = [];

  buffer.push(1001, 'Phần 1 tiếng Việt có dấu', (res) => flushed.push(res));
  await sleep(20);
  buffer.push(1001, 'Phần 2 Markdown ```js\nconsole.log(1)\n```', (res) => flushed.push(res));
  await sleep(20);
  buffer.push(1001, 'Phần 3 kết thúc', (res) => flushed.push(res));

  await sleep(110);
  assert.equal(flushed.length, 1);
  assert.equal(flushed[0].chunkCount, 3);
  assert.equal(
    flushed[0].text,
    'Phần 1 tiếng Việt có dấu\nPhần 2 Markdown ```js\nconsole.log(1)\n```\nPhần 3 kết thúc'
  );

  let cancelledFired = false;
  buffer.push(1002, 'should cancel', () => {
    cancelledFired = true;
  });
  buffer.clear(1002);
  await sleep(100);
  assert.equal(cancelledFired, false);
});

test('scanSensitiveFiles blocks secrets even on first line with leading space and allows .env.example', () => {
  const dirtyPorcelain = [
    ' M src/App.jsx',
    '?? tools/telegram-bridge/.env',
    '?? tools/telegram-bridge/config.local.json',
    '?? tools/key-generator/serviceAccountKey.json',
    'A  certs/deploy.pem',
    'R  notes.txt -> .env.production'
  ].join('\n');

  const dirtyResult = scanSensitiveFiles(dirtyPorcelain);
  assert.equal(dirtyResult.safe, false);
  assert.deepEqual(dirtyResult.blockedFiles, [
    'tools/telegram-bridge/.env',
    'tools/telegram-bridge/config.local.json',
    'tools/key-generator/serviceAccountKey.json',
    'certs/deploy.pem',
    '.env.production'
  ]);

  const cleanPorcelain = [
    ' M .gitignore',
    ' M src/App.jsx',
    '?? tools/telegram-bridge/.env.example',
    '?? tools/telegram-bridge/src/index.js'
  ].join('\n');

  const cleanResult = scanSensitiveFiles(cleanPorcelain);
  assert.equal(cleanResult.safe, true);
  assert.deepEqual(cleanResult.blockedFiles, []);
});

test('parseBatteryOutput handles laptop battery and AC-only Mac formats', () => {
  const laptopCharging =
    "Now drawing from 'AC Power'\n -InternalBattery-0 (id=123)\t82%; charging; 0:45 remaining present: true";
  assert.equal(parseBatteryOutput(laptopCharging), '82% — Đang sạc (AC), còn 0:45');

  const laptopDischarging =
    "Now drawing from 'Battery Power'\n -InternalBattery-0 (id=123)\t64%; discharging; 3:12 remaining present: true";
  assert.equal(parseBatteryOutput(laptopDischarging), '64% — Đang dùng pin, còn 3:12');

  const acOnly = "Now drawing from 'AC Power'\n";
  assert.equal(parseBatteryOutput(acOnly), 'Nguồn AC (không có pin / Mac để bàn)');
});

test('formatPromptPreview and tailLines helpers behave cleanly', () => {
  assert.equal(formatPromptPreview('abc', 200), 'abc');
  assert.equal(formatPromptPreview('abcdef', 3), 'abc...');
  assert.equal(tailLines('1\n2\n3\n4', 2), '3\n4');
});

test('macOS native JXA and pmset read-only checks succeed', async () => {
  const screen = await getScreenLogicalSize();
  assert.ok(Number.isFinite(screen.width) && screen.width > 0);
  assert.ok(Number.isFinite(screen.height) && screen.height > 0);

  const mouse = await getMousePosition();
  assert.ok(Number.isFinite(mouse.x));
  assert.ok(Number.isFinite(mouse.y));

  const sys = await getSystemStatus({ appName: 'Antigravity', caffeinateActive: false });
  assert.equal(typeof sys.batteryText, 'string');
  assert.ok(sys.batteryText.length > 0);
  assert.equal(typeof sys.antigravityRunning, 'boolean');
  assert.equal(typeof sys.viteRunning, 'boolean');
});
