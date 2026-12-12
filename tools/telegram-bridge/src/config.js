import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BRIDGE_ROOT = path.resolve(__dirname, '..');
export const TMP_DIR = path.join(BRIDGE_ROOT, 'tmp');
export const LOCAL_CONFIG_PATH = path.join(BRIDGE_ROOT, 'config.local.json');

/**
 * Load environment variables from tools/telegram-bridge/.env.
 */
export function loadDotEnv(envPath = path.join(BRIDGE_ROOT, '.env')) {
  return dotenv.config({ path: envPath });
}

/**
 * Validate and resolve required bridge environment configuration.
 */
export function loadEnvConfig(env = process.env) {
  const botToken = (env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken) {
    throw new Error(
      'Thiếu TELEGRAM_BOT_TOKEN trong .env. Hãy tạo bot qua @BotFather và điền token vào tools/telegram-bridge/.env.'
    );
  }

  const allowedUserId = (env.ALLOWED_USER_ID || '').trim();
  if (!allowedUserId || !/^\d+$/.test(allowedUserId)) {
    throw new Error(
      'Thiếu hoặc sai định dạng ALLOWED_USER_ID (bắt buộc là dãy số Telegram User ID từ @userinfobot). Bot từ chối khởi động để đảm bảo bảo mật.'
    );
  }

  const appName = (env.ANTIGRAVITY_APP_NAME || 'Antigravity').trim() || 'Antigravity';

  const submitKey = (env.SUBMIT_KEY || 'enter').trim().toLowerCase();
  if (submitKey !== 'enter' && submitKey !== 'cmd+enter') {
    throw new Error(
      `SUBMIT_KEY="${submitKey}" không hợp lệ. Chỉ hỗ trợ "enter" hoặc "cmd+enter".`
    );
  }

  const rawProjectRoot = (env.PROJECT_ROOT || '../..').trim() || '../..';
  const projectRoot = path.resolve(BRIDGE_ROOT, rawProjectRoot);

  return {
    botToken,
    allowedUserId,
    appName,
    submitKey,
    projectRoot
  };
}

/**
 * Read local persisted coordinates and mode settings from config.local.json.
 */
export async function loadLocalConfig(configPath = LOCAL_CONFIG_PATH) {
  try {
    const raw = await fs.readFile(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed;
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return {};
    }
    return {};
  }
}

/**
 * Synchronously read local config (useful for testing or initialization).
 */
export function loadLocalConfigSync(configPath = LOCAL_CONFIG_PATH) {
  try {
    const raw = fsSync.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Merge and persist partial settings to config.local.json.
 */
export async function saveLocalConfig(patch, configPath = LOCAL_CONFIG_PATH) {
  const current = await loadLocalConfig(configPath);
  const next = { ...current, ...patch };
  await fs.mkdir(path.dirname(configPath), { recursive: true });
  await fs.writeFile(configPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return next;
}
