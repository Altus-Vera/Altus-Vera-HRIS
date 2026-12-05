/** Lenient cell parsers for imported spreadsheets. Each returns undefined when the text is not valid. */

export const tryInt = (s: string | undefined): number | undefined =>
  s !== undefined && /^[+-]?\d+$/.test(s.trim()) ? Number(s.trim()) : undefined;

export const tryDecimal = (s: string | undefined): number | undefined => {
  if (s === undefined || s.trim() === '') return undefined;
  const n = Number(s.trim().replace(/,/g, ''));
  return Number.isFinite(n) ? n : undefined;
};

const valid = (y: number, m: number, d: number, hh = 0, mm = 0, ss = 0): Date | undefined => {
  const dt = new Date(Date.UTC(y, m - 1, d, hh, mm, ss));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && hh < 24 && mm < 60 && ss < 60
    ? dt
    : undefined;
};

/** Accepts yyyy-MM-dd, yyyy/MM/dd and dd/MM/yyyy, with an optional HH:mm[:ss] time part. */
export function tryDateTime(s: string | undefined): Date | undefined {
  if (!s) return undefined;
  const t = s.trim();
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(t);
  if (m) return valid(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0));
  m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(t);
  if (m) return valid(+m[3], +m[2], +m[1], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0));
  return undefined;
}

/** Date-only parse: the time part, if any, is dropped. */
export const tryDate = (s: string | undefined): Date | undefined => {
  const dt = tryDateTime(s);
  return dt ? new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate())) : undefined;
};

export const nullIfEmpty = (s: string | undefined): string | null => (s && s.trim() ? s : null);

/** Case-insensitive enum-name lookup with a fallback. */
export const enumByName = (e: Record<string, number>, s: string | undefined, fallback: number): number => {
  const key = Object.keys(e).find((k) => k.toLowerCase() === (s ?? '').trim().toLowerCase());
  return key ? e[key] : fallback;
};
