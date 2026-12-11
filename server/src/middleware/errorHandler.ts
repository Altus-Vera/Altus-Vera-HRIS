import type { ErrorRequestHandler, RequestHandler } from 'express';
import multer from 'multer';
import { AppError, BadRequestMessage } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ title: 'Resource not found', status: 404, errors: ['The requested endpoint does not exist.'] });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (res.headersSent) return;

  if (err instanceof AppError) {
    if (err.status >= 500) logger.error({ err, path: req.path }, err.message);
    res.status(err.status).json({ title: err.title, status: err.status, errors: err.errors });
    return;
  }
  if (err instanceof BadRequestMessage) {
    res.status(400).json({ message: err.message });
    return;
  }
  if (err instanceof multer.MulterError) {
    res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'File is too large.' : err.message });
    return;
  }
  // Malformed JSON bodies and oversized payloads from express.json().
  if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') {
    const status = err.type === 'entity.too.large' ? 413 : 400;
    res.status(status).json({ title: 'Validation failed', status, errors: ['The request body is invalid.'] });
    return;
  }

  // PostgreSQL constraint violations: 23503 foreign key, 23514 check, 23505 unique.
  const sqlNumber = typeof err?.code === 'string' ? err.code : undefined;
  if (sqlNumber === '23503' || sqlNumber === '23514' || sqlNumber === '23505') {
    const reason = sqlNumber !== '23505'
      ? 'The record references, or is referenced by, data that does not allow this change.'
      : 'A record with the same unique value already exists.';
    logger.warn({ path: req.path, sqlNumber }, 'Constraint violation');
    res.status(422).json({ title: 'Business rule violation', status: 422, errors: [`Business rule violated: ${reason}`] });
    return;
  }

  logger.error({ err, method: req.method, path: req.path }, 'Unhandled exception');
  res.status(500).json({ title: 'An unexpected error occurred', status: 500, errors: [] });
};
