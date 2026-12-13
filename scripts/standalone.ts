import express from 'express';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.VERCEL = '1';
const { default: app } = await import('../api/server.ts');
const dist = resolve(fileURLToPath(new URL('../apps/web/dist/', import.meta.url)));
app.use(express.static(dist, { index: false, maxAge: '1y', immutable: true, setHeaders(res, path) { if (path.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache'); } }));
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Ruta no encontrada.' });
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  res.sendFile(resolve(dist, 'index.html'), (error) => { if (error && !res.headersSent) next(error); });
});
app.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log(`Business X-Ray is available on port ${process.env.PORT || 3000}`));
