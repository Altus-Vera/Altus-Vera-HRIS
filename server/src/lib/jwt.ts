import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  roles: string[];
  /** Hash of the account's security stamp; a changed stamp invalidates issued tokens. */
  stamp?: string;
}

interface Claims {
  sub: string;
  unique_name: string;
  email: string;
  role: string[];
  sst?: string;
}

export function signToken(user: AuthUser): string {
  const claims: Claims = { sub: user.id, unique_name: user.username, email: user.email, role: user.roles, sst: user.stamp };
  return jwt.sign(claims, env.JWT_SECRET, {
    algorithm: 'HS256',
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    expiresIn: env.JWT_EXPIRY_MINUTES * 60,
    jwtid: randomUUID(),
  });
}

export function verifyToken(token: string): AuthUser {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  }) as Partial<Claims>;
  if (!payload.sub) throw new Error('Token has no subject');
  const roles = Array.isArray(payload.role) ? payload.role : payload.role ? [payload.role] : [];
  return { id: payload.sub, username: payload.unique_name ?? '', email: payload.email ?? '', roles, stamp: payload.sst };
}
