import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../lib/errors.js';
import { verifyToken, type AuthUser } from '../lib/jwt.js';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/** Requires a valid bearer token. */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new UnauthorizedError());
  try {
    req.user = verifyToken(header.slice(7).trim());
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token.'));
  }
}

/** Requires the authenticated user to hold at least one of the given roles. */
export const requireRoles =
  (...roles: string[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new UnauthorizedError());
    if (!req.user.roles.some((r) => roles.includes(r))) return next(new ForbiddenError());
    next();
  };

/** Name recorded in CreatedBy/UpdatedBy audit columns. */
export const actor = (req: Request): string => req.user?.username || 'system';
