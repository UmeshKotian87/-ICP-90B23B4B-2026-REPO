import path from 'node:path';
import express from 'express';
import { config as defaultConfig } from './config.js';
import { createApiRouter } from './routes/api.js';
import { createRedirectRouter } from './routes/redirect.js';
import { messagePage, STATUS_PAGES } from './pages.js';

// createApp receives the store (database access) so tests can use an in-memory database
export function createApp({ store, config = defaultConfig }) {
  const app = express();
  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'",
    });
    next();
  });

  app.use(express.json({ limit: '10kb' }));
  app.use(express.static(path.join(config.root, 'public')));

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use('/api', createApiRouter({ store, config }));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use(createRedirectRouter({ store, config }));

  app.use((_req, res) => {
    const [, title, message] = STATUS_PAGES.notfound;
    res.status(404).type('html').send(messagePage(title, message));
  });

  app.use((err, req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return app;
}
