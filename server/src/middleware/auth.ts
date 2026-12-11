import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../lib/errors.js';
import { verifyToken, type AuthUser } from '../lib/jwt.js';
import { stampDigest } from '../lib/password.js';
import { authRepository } from '../modules/auth/auth.repository.js';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

type SessionState = NonNullable<Awaited<ReturnType<typeof authRepository.sessionState>>>;

/**
 * Account state is re-read at most every SESSION_CACHE_MS per user, so deactivating a user,
 * locking them, changing their password or role takes effect within that window instead of
 * when the token expires.
 */
const SESSION_CACHE_MS = 30_000;
const sessionCache = new Map<string, { at: number; state: SessionState | undefined }>();

async function loadSession(userId: string): Promise<SessionState | undefined> {
  const hit = sessionCache.get(userId);
  if (hit && Date.now() - hit.at < SESSION_CACHE_MS) return hit.state;
  const state = await authRepository.sessionState(userId);
  if (sessionCache.size > 10_000) sessionCache.clear();
  sessionCache.set(userId, { at: Date.now(), state });
  return state;
}

/** Drops cached account state, e.g. after an administrator changes a user. */
export const forgetSessions = (): void => sessionCache.clear();

/** Requires a valid bearer token for an account that is still active and unchanged. */
export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new UnauthorizedError());
  let user: AuthUser;
  try {
    user = verifyToken(header.slice(7).trim());
  } catch {
    return next(new UnauthorizedError('Invalid or expired token.'));
  }
  try {
    const s = await loadSession(user.id);
    const locked = s?.lockoutEnd && new Date(s.lockoutEnd) > new Date();
    if (!s || !s.enabled || locked || user.stamp !== stampDigest(s.stamp)) {
      return next(new UnauthorizedError('Your session is no longer valid. Please sign in again.'));
    }
    // Roles come from the database, not the token, so a removed role stops working at once.
    req.user = { ...user, roles: s.roles };
    next();
  } catch (err) {
    next(err);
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

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const APPROVAL_PATH = /\/(approve|reject|cancel)$/;

/**
 * Default policy for the HR console: Admin and HR manage data; Managers may read and act on
 * approvals; any other role (e.g. Employee) has no access. Modules can add stricter checks.
 */
export const staffPolicy = (req: Request, res: Response, next: NextFunction): void => {
  const allowed = READ_METHODS.has(req.method) || APPROVAL_PATH.test(req.path)
    ? ['Admin', 'HR', 'Manager']
    : ['Admin', 'HR'];
  requireRoles(...allowed)(req, res, next);
};

/** Name recorded in CreatedBy/UpdatedBy audit columns. */
export const actor = (req: Request): string => req.user?.username || 'system';
