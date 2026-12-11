import { UnauthorizedError } from '../../lib/errors.js';
import { signToken } from '../../lib/jwt.js';
import { logger } from '../../lib/logger.js';
import { hashPassword, isLegacyHash, stampDigest, verifyPassword } from '../../lib/password.js';
import { authRepository } from './auth.repository.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const INVALID = 'Invalid username or password.';
const dummyHash = hashPassword('timing-equaliser-not-a-real-password');

export interface AuthResult {
  token: string;
  username: string;
  email: string;
  roles: string[];
}

export const authService = {
  async login(username: string, password: string): Promise<AuthResult> {
    const user = await authRepository.findByUsername(username);
    if (!user) {
      // Spend the same time as a real check so response timing does not reveal valid usernames.
      await verifyPassword(await dummyHash, password);
      throw new UnauthorizedError(INVALID);
    }

    if (user.LockoutEnd && new Date(user.LockoutEnd) > new Date()) {
      logger.warn({ userId: user.Id }, 'Login attempt on locked-out account');
      throw new UnauthorizedError(INVALID);
    }

    const ok = await verifyPassword(user.PasswordHash, password);
    if (!ok) {
      const failed = user.AccessFailedCount + 1;
      const lock = user.LockoutEnabled && failed >= MAX_FAILED_ATTEMPTS;
      await authRepository.recordFailure(
        user.Id,
        lock ? 0 : failed,
        lock ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000) : null,
      );
      if (lock) logger.warn({ userId: user.Id }, 'Account locked after repeated failed logins');
      throw new UnauthorizedError(INVALID);
    }

    if (!(await authRepository.isEnabled(user.Id))) {
      logger.warn({ userId: user.Id }, 'Login attempt on deactivated account');
      throw new UnauthorizedError(INVALID);
    }

    // Upgrade hashes created by the previous backend to Argon2id.
    const upgraded = user.PasswordHash && isLegacyHash(user.PasswordHash) ? await hashPassword(password) : undefined;
    await authRepository.recordSuccess(user.Id, upgraded);
    if (upgraded) logger.info({ userId: user.Id }, 'Password hash upgraded to Argon2id');

    const roles = await authRepository.rolesOf(user.Id);
    const email = user.Email ?? '';
    const token = signToken({ id: user.Id, username: user.UserName, email, roles, stamp: stampDigest(user.SecurityStamp) });
    return { token, username: user.UserName, email, roles };
  },
};
