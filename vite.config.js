import dns from 'node:dns';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleChatRequest } from './api/chat.js';

dns.setDefaultResultOrder('ipv4first');

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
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
    } catch {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'JSON body không hợp lệ.' }));
      return;
    }

    const geminiApiKey =
      env.GEMINI_API_KEY ||
      env.VITE_GEMINI_API_KEY ||
      process.env.GEMINI_API_KEY ||
      process.env.VITE_GEMINI_API_KEY;
    const groqApiKey =
      env.GROQ_API_KEY ||
      env.VITE_GROQ_API_KEY ||
      process.env.GROQ_API_KEY ||
      process.env.VITE_GROQ_API_KEY;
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
          error: 'Có lỗi nội bộ khi xử lý yêu cầu /api/chat. Em thử lại giúp anh nhé.',
        })
      );
    }
  });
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
    plugins: [react(), tailwindcss(), localApiChatPlugin(env)],
  };
});
