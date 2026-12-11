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

  // SQL Server constraint violations: 547 = foreign key / check, 2601/2627 = unique key.
  const sqlNumber = err?.number ?? err?.originalError?.info?.number;
  if (sqlNumber === 547 || sqlNumber === 2601 || sqlNumber === 2627) {
    const reason = sqlNumber === 547
      ? 'The record references, or is referenced by, data that does not allow this change.'
      : 'A record with the same unique value already exists.';
    logger.warn({ path: req.path, sqlNumber }, 'Constraint violation');
    res.status(422).json({ title: 'Business rule violation', status: 422, errors: [`Business rule violated: ${reason}`] });
    return;
  }

  logger.error({ err, method: req.method, path: req.path }, 'Unhandled exception');
  res.status(500).json({ title: 'An unexpected error occurred', status: 500, errors: [] });
};
