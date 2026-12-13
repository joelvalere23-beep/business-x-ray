import express from 'express';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.VERCEL = '1';
const { default: app } = await import('./server.js');
const dist = resolve(fileURLToPath(new URL('../apps/web/dist/', import.meta.url)));

app.use(express.static(dist, {
  index: false,
  setHeaders(res, path) {
    res.setHeader('Cache-Control', path.endsWith('.html') ? 'no-cache' : 'public, max-age=31536000, immutable');
  },
}));
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  res.sendFile(resolve(dist, 'index.html'), (error) => {
    if (error && !res.headersSent) next(error);
  });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => console.log(`Business X-Ray is available on http://localhost:${port}`));
