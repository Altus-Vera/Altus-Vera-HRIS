/**
 * Serialisation helpers that reproduce the JSON shapes the web client was built against:
 * dates as `yyyy-MM-dd`, times as `HH:mm`, timestamps as ISO-8601 without a zone suffix.
 */
const pad = (n: number, w = 2) => String(n).padStart(w, '0');

type DateLike = Date | string | null | undefined;

const toDate = (v: DateLike): Date | null => {
  if (v === null || v === undefined || v === '') return null;
  return v instanceof Date ? v : new Date(v);
};

/** `yyyy-MM-dd` (DateOnly). */
export const fmtDate = (v: DateLike): string | null => {
  const d = toDate(v);
  return d ? `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` : null;
};

/** `HH:mm` (TimeOnly). */
export const fmtTime = (v: DateLike): string | null => {
  const d = toDate(v);
  return d ? `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : null;
};

/** `yyyy-MM-ddTHH:mm:ss.fffffff` (DateTime with unspecified kind). */
export const fmtDateTime = (v: DateLike): string | null => {
  const d = toDate(v);
  if (!d) return null;
  return `${fmtDate(d)}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}.${pad(d.getUTCMilliseconds(), 3)}0000`;
};

/** `yyyy-MM-dd HH:mm:ss`. */
export const fmtDateTimeSpace = (v: DateLike): string | null => {
  const d = toDate(v);
  if (!d) return null;
  return `${fmtDate(d)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
};

/** `dd/MM/yyyy`. */
export const fmtDmy = (v: DateLike): string => {
  const d = toDate(v);
  return d ? `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}` : '';
};

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** `dd MMMM`, e.g. `07 March`. */
export const fmtDayMonth = (v: DateLike): string => {
  const d = toDate(v);
  return d ? `${pad(d.getUTCDate())} ${MONTH_NAMES[d.getUTCMonth()]}` : '';
};

/** `N2` number format: thousands separators and two decimals. */
export const fmtN2 = (n: number | null | undefined): string =>
  Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Today's date at UTC midnight, using the server's local calendar day. */
export const today = (): Date => {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
};

/** Current local wall-clock time stored as a UTC value (matches how timestamps were written). */
export const utcNow = (): Date => new Date();

/** Parses `yyyy-MM-dd` (or a full ISO string) into a UTC-midnight Date. */
export const parseDateOnly = (s: string): Date => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s.trim());
  if (!m) throw new Error(`Invalid date '${s}'`);
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
};

/** Parses `HH:mm[:ss]` into a Date on 1970-01-01 UTC (how SQL `time` round-trips). */
export const parseTimeOnly = (s: string): Date => {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(s.trim());
  if (!m) throw new Error(`Invalid time '${s}'`);
  return new Date(Date.UTC(1970, 0, 1, +m[1], +m[2], +(m[3] ?? 0)));
};

/** Parses a local date-time string (`yyyy-MM-dd[ T]HH:mm[:ss]`) into a UTC wall-clock Date. */
export const parseLocalDateTime = (s: string): Date => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s.trim());
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)));
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date-time '${s}'`);
  return d;
};
