import pg from 'pg';

/**
 * Makes PostgreSQL values look the way the application has always seen them from SQL Server:
 * - timestamps are UTC wall-clock values (written and read as UTC, never shifted to server time);
 * - dates are midnight UTC and times are on 1970-01-01 UTC;
 * - numeric and bigint (counts, sums) come back as numbers, not strings.
 */
let done = false;
export function configurePgTypes(): void {
  if (done) return;
  done = true;
  const { types } = pg;
  pg.defaults.parseInputDatesAsUTC = true;
  types.setTypeParser(types.builtins.TIMESTAMP, (v) => new Date(`${v.replace(' ', 'T')}Z`));
  types.setTypeParser(types.builtins.DATE, (v) => new Date(`${v}T00:00:00Z`));
  types.setTypeParser(types.builtins.TIME, (v) => new Date(`1970-01-01T${v}Z`));
  types.setTypeParser(types.builtins.NUMERIC, (v) => Number(v));
  types.setTypeParser(types.builtins.INT8, (v) => Number(v));
}
