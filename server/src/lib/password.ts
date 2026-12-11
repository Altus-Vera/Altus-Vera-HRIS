import { createHash, pbkdf2Sync, timingSafeEqual } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

/**
 * Passwords are stored as Argon2id hashes. Hashes created by the previous ASP.NET Identity
 * backend (format v3: PBKDF2 with HMAC-SHA256/512) are still accepted so existing users
 * can sign in; callers re-hash with Argon2id after a successful legacy verification.
 */

const ARGON2_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export const hashPassword = (password: string): Promise<string> => hash(password, ARGON2_OPTIONS);

export const isLegacyHash = (stored: string): boolean => !stored.startsWith('$argon2');

export async function verifyPassword(stored: string | null, password: string): Promise<boolean> {
  if (!stored) return false;
  if (!isLegacyHash(stored)) {
    try {
      return await verify(stored, password);
    } catch {
      return false;
    }
  }
  return verifyAspNetIdentityV3(stored, password);
}

function verifyAspNetIdentityV3(stored: string, password: string): boolean {
  let buf: Buffer;
  try {
    buf = Buffer.from(stored, 'base64');
  } catch {
    return false;
  }
  // Layout: [0x01][prf u32 BE][iterations u32 BE][saltLen u32 BE][salt][subkey]
  if (buf.length < 13 || buf[0] !== 0x01) return false;
  const prf = buf.readUInt32BE(1);
  const iterations = buf.readUInt32BE(5);
  const saltLen = buf.readUInt32BE(9);
  if (saltLen < 16 || 13 + saltLen >= buf.length) return false;
  const digest = prf === 0 ? 'sha1' : prf === 1 ? 'sha256' : prf === 2 ? 'sha512' : null;
  if (!digest || iterations < 1) return false;
  const salt = buf.subarray(13, 13 + saltLen);
  const expected = buf.subarray(13 + saltLen);
  if (expected.length < 16) return false;
  const actual = pbkdf2Sync(password, salt, iterations, expected.length, digest);
  return timingSafeEqual(actual, expected);
}

/** Short digest of an account's security stamp, carried in tokens instead of the stamp itself. */
export const stampDigest = (stamp: string | null | undefined): string =>
  createHash('sha256').update(stamp ?? '').digest('base64url').slice(0, 16);
