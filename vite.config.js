import dns from 'node:dns';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleChatRequest } from './api/chat.js';
import { handleGradeEssayRequest } from './api/grade-essay.js';
import { handleAdminUserRequest } from './api/admin-user.js';
import { checkUidRateLimit, verifyFirebaseIdToken } from './api/_lib/auth.js';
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
  const mergedEnv = { ...process.env, ...env };

  middlewares.use('/api/chat', async (req, res, next) => {
    if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
      next();
      return;
    }

    res.setHeader('Cache-Control', 'no-store');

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

    const authResult = await verifyFirebaseIdToken(req.headers?.authorization || '', {
      env: mergedEnv,
      allowLocalFileFallback: true,
    });
    if (!authResult.ok) {
      res.statusCode = authResult.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: authResult.status === 401 ? 'Unauthorized' : authResult.error,
        })
      );
      return;
    }

    const rate = checkUidRateLimit(authResult.uid, {
      bucket: 'chat',
      maxRequests: 20,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      res.statusCode = 429;
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'Bạn đang gửi yêu cầu quá nhanh. Vui lòng đợi ít giây rồi thử lại nhé.',
        })
      );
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

    res.setHeader('Cache-Control', 'no-store');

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

    const authResult = await verifyFirebaseIdToken(req.headers?.authorization || '', {
      env: mergedEnv,
      allowLocalFileFallback: true,
    });
    if (!authResult.ok) {
      const msg =
        authResult.status === 401
          ? 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.'
          : authResult.error;
      res.statusCode = authResult.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: authResult.status === 401 ? 'Unauthorized' : authResult.error,
          errorCode: authResult.code || 'UNAUTHORIZED',
          upstreamStatus: null,
          messageVi: msg,
        })
      );
      return;
    }

    const rate = checkUidRateLimit(authResult.uid, {
      bucket: 'grade-essay',
      maxRequests: 20,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      const msg = 'Bạn đang gửi yêu cầu chấm bài quá nhanh. Vui lòng đợi ít giây rồi thử lại.';
      res.statusCode = 429;
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: msg,
          errorCode: 'RATE_LIMITED',
          upstreamStatus: null,
          messageVi: msg,
        })
      );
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

    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed. Chỉ hỗ trợ POST.' }));
      return;
    }

    const authResult = await verifyFirebaseIdToken(req.headers?.authorization || '', {
      env: mergedEnv,
      allowLocalFileFallback: true,
    });
    if (!authResult.ok) {
      res.statusCode = authResult.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          ok: false,
          code: authResult.code,
          error:
            authResult.status === 401
              ? 'Thiếu hoặc sai token xác thực quản trị viên.'
              : authResult.error,
        })
      );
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
        env: mergedEnv,
        allowLocalFileFallback: true,
      });
      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(result.data));
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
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
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (
              id.includes('/node_modules/firebase/') ||
              id.includes('/node_modules/@firebase/')
            ) {
              return 'vendor-firebase';
            }
            if (id.includes('/node_modules/katex/')) {
              return 'vendor-katex';
            }
            if (id.includes('/node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
  };
});
