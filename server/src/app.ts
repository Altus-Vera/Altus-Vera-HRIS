import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { uploadsPolicy } from './lib/access.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { apiRouter } from './routes.js';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(
    helmet({
      // Report previews are rendered as HTML in new tabs; uploaded files are linked from the web app.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin / server-to-server requests (no Origin header) and the allowlist.
        cb(null, !origin || env.corsOrigins.includes(origin));
      },
      credentials: true,
      exposedHeaders: ['Content-Disposition'],
    }),
  );
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/health' } }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Per-IP ceiling for the whole API, on top of the stricter sign-in limit.
  app.use(
    ['/api', '/uploads'],
    rateLimit({
      windowMs: 60_000,
      limit: env.API_RATE_LIMIT,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { title: 'Too many requests', status: 429, errors: ['Too many requests. Try again shortly.'] },
    }),
  );

  // Employee attachments: signed-in staff only, always served as downloads so uploaded
  // HTML/SVG can never run in the app's origin.
  app.use(
    '/uploads',
    authenticate,
    uploadsPolicy,
    express.static(path.resolve(env.UPLOAD_DIR), {
      dotfiles: 'deny',
      index: false,
      setHeaders: (res) => {
        res.setHeader('Content-Disposition', 'attachment');
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  app.use('/api/v1', apiRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
