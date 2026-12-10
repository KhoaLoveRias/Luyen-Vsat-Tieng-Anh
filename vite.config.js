import dns from 'node:dns';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleChatRequest } from './api/chat.js';
import { handleGradeEssayRequest } from './api/grade-essay.js';
import { handleAdminUserRequest } from './api/admin-user.js';
import { syncAllDailyTasks, syncAllExams } from './scripts/syncExams.mjs';

dns.setDefaultResultOrder('ipv4first');

function readJsonBody(req, maxBytes = 128 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        aborted = true;
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', (err) => {
      if (!aborted) reject(err);
    });
  });
}

function attachChatMiddleware(middlewares, env) {
  middlewares.use('/api/chat', async (req, res, next) => {
    if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
      next();
      return;
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Method Not Allowed. Chỉ hỗ trợ POST.' }));
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      res.statusCode = err?.statusCode === 413 ? 413 : 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error:
            err?.statusCode === 413
              ? 'Nội dung gửi lên vượt quá giới hạn dung lượng.'
              : 'JSON body không hợp lệ.',
        })
      );
      return;
    }

    const geminiApiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    const groqApiKey = env.GROQ_API_KEY || process.env.GROQ_API_KEY;
    try {
      const result = await handleChatRequest(body, { geminiApiKey, groqApiKey });
      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(result.data));
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'Có lỗi nội bộ khi xử lý yêu cầu /api/chat. Bạn thử lại sau vài giây nhé.',
        })
      );
    }
  });

  middlewares.use('/api/grade-essay', async (req, res, next) => {
    if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
      next();
      return;
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Method Not Allowed. Chỉ hỗ trợ POST.' }));
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      res.statusCode = err?.statusCode === 413 ? 413 : 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error:
            err?.statusCode === 413
              ? 'Nội dung gửi lên vượt quá giới hạn dung lượng.'
              : 'JSON body không hợp lệ.',
        })
      );
      return;
    }

    const geminiApiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    const geminiApiKeyBackup = env.GEMINI_API_KEY_BACKUP || process.env.GEMINI_API_KEY_BACKUP;
    const geminiEssayModel =
      env.GEMINI_ESSAY_MODEL ||
      process.env.GEMINI_ESSAY_MODEL ||
      env.GEMINI_MODEL ||
      process.env.GEMINI_MODEL;
    const groqApiKey = env.GROQ_API_KEY || process.env.GROQ_API_KEY;

    try {
      const result = await handleGradeEssayRequest(body, {
        geminiApiKey,
        geminiApiKeyBackup,
        geminiEssayModel,
        groqApiKey,
      });
      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(result.data));
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Lỗi nội bộ khi chấm bài tự luận.' }));
    }
  });

  middlewares.use('/api/admin-user', async (req, res, next) => {
    if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
      next();
      return;
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed. Chỉ hỗ trợ POST.' }));
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      res.statusCode = err?.statusCode === 413 ? 413 : 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          ok: false,
          error:
            err?.statusCode === 413
              ? 'Nội dung gửi lên vượt quá giới hạn dung lượng.'
              : 'JSON body không hợp lệ.',
        })
      );
      return;
    }

    try {
      const result = await handleAdminUserRequest(body, {
        authorizationHeader: req.headers?.authorization || '',
        env: { ...process.env, ...env },
        allowLocalFileFallback: true,
      });
      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(result.data));
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          ok: false,
          error: 'Lỗi nội bộ khi xử lý yêu cầu /api/admin-user.',
        })
      );
    }
  });
}

function examSyncWatcherPlugin() {
  return {
    name: 'exam-sync-watcher',
    configureServer(server) {
      const examsDir = path.resolve(process.cwd(), 'public/exams');
      const dailyTasksDir = path.resolve(process.cwd(), 'public/daily-tasks');
      server.watcher.add([examsDir, dailyTasksDir]);

      const createDebouncedRunner = (syncFn, eventName, label) => {
        let timer = null;
        let running = false;
        let pending = false;

        const runSync = async () => {
          if (running) {
            pending = true;
            return;
          }
          running = true;
          try {
            await syncFn({ quiet: false });
            server.ws.send({
              type: 'custom',
              event: eventName,
              data: { timestamp: Date.now() },
            });
          } catch (err) {
            console.warn(`[${label}] sync error:`, err?.message || err);
          } finally {
            running = false;
            if (pending) {
              pending = false;
              runSync();
            }
          }
        };

        return () => {
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            timer = null;
            runSync();
          }, 300);
        };
      };

      const scheduleExamSync = createDebouncedRunner(
        (opts) => syncAllExams({ ...opts, strict: false }),
        'vsat:exams-updated',
        'exam-sync-watcher'
      );
      const scheduleDailyTaskSync = createDebouncedRunner(
        syncAllDailyTasks,
        'vsat:daily-tasks-updated',
        'daily-task-sync-watcher'
      );

      const handleSourceChange = (filePath) => {
        if (!filePath || !/\.(?:json|pdf)$/i.test(filePath)) return;
        const normalized = path.resolve(filePath);
        if (normalized.startsWith(examsDir)) {
          scheduleExamSync();
        } else if (normalized.startsWith(dailyTasksDir)) {
          scheduleDailyTaskSync();
        }
      };

      server.watcher.on('add', handleSourceChange);
      server.watcher.on('unlink', handleSourceChange);
      server.watcher.on('change', handleSourceChange);
    },
  };
}

function localApiChatPlugin(env) {
  return {
    name: 'local-api-chat',
    configureServer(server) {
      attachChatMiddleware(server.middlewares, env);
    },
    configurePreviewServer(server) {
      attachChatMiddleware(server.middlewares, env);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), localApiChatPlugin(env), examSyncWatcherPlugin()],
  };
});
