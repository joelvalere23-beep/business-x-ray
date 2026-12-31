import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { analyzeRequest } from './src/server/analyze-site.mjs';

function localAnalyzeApi() {
  return {
    name: 'business-x-ray-local-analysis-api',
    configureServer(server) {
      server.middlewares.use('/api/analyze', (req, res, next) => {
        if (req.url && req.url !== '/' && req.url !== '') {
          next();
          return;
        }
        const chunks: Buffer[] = []; let size = 0;
        req.on('data', (chunk: Buffer) => { size += chunk.length; if (size > 16_384) { res.statusCode = 413; res.end(JSON.stringify({ error: 'Request is too large.' })); req.destroy(); return; } chunks.push(chunk); });
        req.on('end', () => {
          try { req.body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
          catch { req.body = {}; }
          void analyzeRequest(req, res);
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localAnalyzeApi()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
});
