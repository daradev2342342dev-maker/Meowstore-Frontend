import express from 'express';
import { accessSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const index = fileURLToPath(new URL('./dist/index.html', import.meta.url));
accessSync(index);
const app = express();
app.disable('x-powered-by');
app.get('/healthz', (_req, res) => res.sendStatus(200));
app.use(express.static(dist));
app.get('/{*path}', (req, res) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/assets/') ||
      req.path.split('/').some(part => part.startsWith('.')) || !req.accepts('html')) {
    return res.sendStatus(404);
  }
  res.sendFile(index);
});

const server = app.listen(Number(process.env.PORT || 10000), '0.0.0.0', () => {
  console.log('MEOW STORE storefront listening on port ' + server.address().port);
});
