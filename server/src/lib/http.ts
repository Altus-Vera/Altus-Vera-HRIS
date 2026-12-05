import type { Request } from 'express';
import { z, type ZodType } from 'zod';
import { ValidationError } from './errors.js';

/** Converts zod issues into the human-readable messages the client displays. */
export const issuesToMessages = (error: z.ZodError): string[] =>
  error.issues.map((i) => {
    const field = i.path.length ? String(i.path[i.path.length - 1]) : 'Request';
    const label = field.charAt(0).toUpperCase() + field.slice(1);
    return `'${label}' ${i.message}`;
  });

/** Validates a value against a schema, throwing a 400 ValidationError on failure. */
export function parse<T extends ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value ?? {});
  if (!result.success) throw new ValidationError(issuesToMessages(result.error));
  return result.data;
}

/** Validated `:id`-style route parameter (positive integer). */
export function intParam(req: Request, name = 'id'): number {
  const raw = req.params[name];
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) throw new ValidationError([`'${name}' must be a positive integer.`]);
  return n;
}

/** Optional integer query parameter; invalid values are ignored like the previous API did. */
export function intQuery(req: Request, name: string): number | undefined {
  const raw = req.query[name];
  if (typeof raw !== 'string' || raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isInteger(n) ? n : undefined;
}

export function strQuery(req: Request, name: string): string | undefined {
  const raw = req.query[name];
  return typeof raw === 'string' && raw.trim() !== '' ? raw : undefined;
}

export function boolQuery(req: Request, name: string): boolean | undefined {
  const raw = strQuery(req, name);
  if (raw === undefined) return undefined;
  if (/^(true|1)$/i.test(raw)) return true;
  if (/^(false|0)$/i.test(raw)) return false;
  return undefined;
}

// ── Common schema fragments ────────────────────────────────────────────────

const isoDate = /^\d{4}-\d{2}-\d{2}/;
const time = /^\d{1,2}:\d{2}(:\d{2})?$/;

export const zDate = z.string().regex(isoDate, 'must be a valid date (yyyy-MM-dd).');
export const zTime = z.string().regex(time, 'must be a valid time (HH:mm).');
export const zOptDate = zDate.nullish();
export const zOptTime = zTime.nullish();
export const zName = (max = 200) => z.string().trim().min(1, 'must not be empty.').max(max, `must be ${max} characters or fewer.`);
export const zOptStr = (max = 500) => z.string().max(max, `must be ${max} characters or fewer.`).nullish();
export const zId = z.number().int().positive('must be greater than 0.');
export const zOptId = z.number().int().nullish();
export const zMoney = z.number().finite();
