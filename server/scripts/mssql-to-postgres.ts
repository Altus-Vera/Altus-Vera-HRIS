/**
 * One-off move of the HRIS database from SQL Server to PostgreSQL.
 *
 * Reads the live SQL Server schema (every table, column, identity, default, primary key, unique and
 * plain index including filtered ones, and foreign key with its delete rule), creates the same
 * structure in an empty PostgreSQL database, copies every row, moves identity counters past the
 * copied ids, and finally compares each table row by row. It refuses to run against a database
 * that already has tables, so it can never overwrite data.
 *
 *   MSSQL_HOST, MSSQL_PORT, MSSQL_DB, MSSQL_USER, MSSQL_PASSWORD   source (defaults: the old DB_* values)
 *   PG_URL                                                         target, e.g. postgresql://user:pass@host/db?sslmode=require
 *
 *   npx tsx --env-file=.env scripts/mssql-to-postgres.ts            dry run: print the DDL
 *   npx tsx --env-file=.env scripts/mssql-to-postgres.ts --apply    create, copy and verify
 */
import knexFactory, { type Knex } from 'knex';
import { configurePgTypes } from '../src/db/pgTypes.js';

const apply = process.argv.includes('--apply');
const e = process.env;

const source = knexFactory({
  client: 'mssql',
  connection: {
    server: e.MSSQL_HOST ?? 'localhost', port: Number(e.MSSQL_PORT ?? 1433), database: e.MSSQL_DB ?? 'AltuVeraHRIS',
    user: e.MSSQL_USER ?? '', password: e.MSSQL_PASSWORD ?? '',
    options: { encrypt: e.MSSQL_ENCRYPT !== 'false', trustServerCertificate: e.MSSQL_TRUST_SERVER_CERTIFICATE === 'true', useUTC: true },
  },
  pool: { min: 0, max: 4 },
});

interface Col { table: string; name: string; type: string; maxLen: number; precision: number; scale: number; nullable: boolean; identity: boolean; def: string | null; ord: number }
interface Idx { table: string; name: string; unique: boolean; pk: boolean; filter: string | null; cols: string[]; include: string[] }
interface Fk { name: string; table: string; cols: string[]; refTable: string; refCols: string[]; onDelete: string }

const q = (k: Knex, sql: string) => k.raw(sql) as unknown as Promise<Array<Record<string, unknown>>>;
const id = (s: string) => `"${s.replace(/"/g, '""')}"`;

async function readSchema() {
  const cols = (await q(source, `
    select t.name tbl, c.name col, ty.name type, c.max_length maxLen, c.precision, c.scale, c.is_nullable nullable,
           c.is_identity isIdentity, dc.definition def, c.column_id ord
    from sys.tables t join sys.columns c on c.object_id = t.object_id
    join sys.types ty on ty.user_type_id = c.user_type_id
    left join sys.default_constraints dc on dc.parent_object_id = c.object_id and dc.parent_column_id = c.column_id
    order by t.name, c.column_id`)).map((r): Col => ({
    table: String(r.tbl), name: String(r.col), type: String(r.type), maxLen: Number(r.maxLen), precision: Number(r.precision),
    scale: Number(r.scale), nullable: !!r.nullable, identity: !!r.isIdentity, def: (r.def as string) ?? null, ord: Number(r.ord),
  }));
  const idxRows = await q(source, `
    select t.name tbl, i.name idx, i.is_unique uq, i.is_primary_key pk, i.filter_definition filt, c.name col, ic.key_ordinal ko, ic.is_included_column inc
    from sys.indexes i join sys.tables t on t.object_id = i.object_id
    join sys.index_columns ic on ic.object_id = i.object_id and ic.index_id = i.index_id
    join sys.columns c on c.object_id = ic.object_id and c.column_id = ic.column_id
    where i.type > 0 order by t.name, i.name, ic.key_ordinal, c.name`);
  const idx = new Map<string, Idx>();
  for (const r of idxRows) {
    const k = `${r.tbl}.${r.idx}`;
    const i = idx.get(k) ?? { table: String(r.tbl), name: String(r.idx), unique: !!r.uq, pk: !!r.pk, filter: (r.filt as string) ?? null, cols: [], include: [] };
    (r.inc ? i.include : i.cols).push(String(r.col));
    idx.set(k, i);
  }
  const fkRows = await q(source, `
    select fk.name fk, tp.name tbl, cp.name col, tr.name refTbl, cr.name refCol, fk.delete_referential_action_desc del, fkc.constraint_column_id ord
    from sys.foreign_keys fk join sys.foreign_key_columns fkc on fkc.constraint_object_id = fk.object_id
    join sys.tables tp on tp.object_id = fkc.parent_object_id join sys.columns cp on cp.object_id = fkc.parent_object_id and cp.column_id = fkc.parent_column_id
    join sys.tables tr on tr.object_id = fkc.referenced_object_id join sys.columns cr on cr.object_id = fkc.referenced_object_id and cr.column_id = fkc.referenced_column_id
    order by fk.name, fkc.constraint_column_id`);
  const fks = new Map<string, Fk>();
  for (const r of fkRows) {
    const f = fks.get(String(r.fk)) ?? { name: String(r.fk), table: String(r.tbl), cols: [], refTable: String(r.refTbl), refCols: [], onDelete: String(r.del) };
    f.cols.push(String(r.col)); f.refCols.push(String(r.refCol));
    fks.set(f.name, f);
  }
  return { cols, idx: [...idx.values()], fks: [...fks.values()] };
}

function pgType(c: Col): string {
  switch (c.type) {
    case 'nvarchar': case 'varchar': case 'nchar': case 'char':
      return c.maxLen === -1 ? 'text' : `varchar(${c.type.startsWith('n') ? c.maxLen / 2 : c.maxLen})`;
    case 'int': return 'integer';
    case 'bigint': return 'bigint';
    case 'smallint': case 'tinyint': return 'smallint';
    case 'bit': return 'boolean';
    case 'decimal': case 'numeric': return `numeric(${c.precision},${c.scale})`;
    case 'money': return 'numeric(19,4)';
    case 'float': return 'double precision';
    case 'real': return 'real';
    case 'datetime2': return `timestamp(${Math.min(c.scale, 6)})`;
    case 'datetime': case 'smalldatetime': return 'timestamp(3)';
    case 'datetimeoffset': return `timestamptz(${Math.min(c.scale, 6)})`;
    case 'date': return 'date';
    case 'time': return `time(${Math.min(c.scale, 6)})`;
    case 'uniqueidentifier': return 'uuid';
    case 'varbinary': case 'binary': case 'image': return 'bytea';
    default: throw new Error(`No PostgreSQL type for ${c.table}.${c.name} (${c.type})`);
  }
}

/** SQL Server default expressions as PostgreSQL ones. */
function pgDefault(c: Col): string | null {
  if (!c.def) return null;
  let d = c.def.trim();
  while (/^\(.*\)$/s.test(d)) d = d.slice(1, -1).trim();
  if (/^(getdate|sysdatetime)\(\)$/i.test(d)) return 'localtimestamp';
  if (/^(getutcdate|sysutcdatetime)\(\)$/i.test(d)) return "(now() at time zone 'utc')";
  if (/^sysdatetimeoffset\(\)$/i.test(d)) return 'now()';
  if (/^newid\(\)$/i.test(d)) return 'gen_random_uuid()';
  if (c.type === 'bit') return /^\(?1\)?$/.test(d) ? 'true' : 'false';
  const s = /^N?'(.*)'$/s.exec(d);
  if (s) {
    const v = s[1].replace(/''/g, "'");
    if (['datetime2', 'datetime', 'date', 'datetimeoffset', 'time'].includes(c.type)) return `'${v.replace('T', ' ').replace(/\.0+$/, '')}'`;
    return `'${v.replace(/'/g, "''")}'`;
  }
  if (/^-?\d+(\.\d+)?$/.test(d)) return d;
  throw new Error(`Unhandled default on ${c.table}.${c.name}: ${c.def}`);
}

/** Filtered-index predicates: [Col] → "Col", N'x' → 'x', bit literals → booleans. */
function pgFilter(f: string, cols: Col[], table: string): string {
  let out = f.replace(/^\((.*)\)$/s, '$1').replace(/\[([^\]]+)\]/g, (_m, n) => id(n)).replace(/N'/g, "'");
  for (const c of cols.filter((x) => x.table === table && x.type === 'bit')) {
    out = out.replace(new RegExp(`${id(c.name).replace(/"/g, '"')}\\s*=\\s*\\(?([01])\\)?`, 'g'), (_m, v) => `${id(c.name)} = ${v === '1' ? 'true' : 'false'}`);
  }
  return out;
}

function ddl(s: Awaited<ReturnType<typeof readSchema>>): { tables: string[]; post: string[] } {
  const byTable = new Map<string, Col[]>();
  for (const c of s.cols) byTable.set(c.table, [...(byTable.get(c.table) ?? []), c]);
  const tables: string[] = [];
  for (const [t, cols] of byTable) {
    const lines = cols.sort((a, b) => a.ord - b.ord).map((c) => {
      const parts = [id(c.name), pgType(c)];
      if (c.identity) parts.push('generated by default as identity');
      const d = pgDefault(c);
      if (d && !c.identity) parts.push(`default ${d}`);
      if (!c.nullable) parts.push('not null');
      return `  ${parts.join(' ')}`;
    });
    const pk = s.idx.find((i) => i.table === t && i.pk);
    if (pk) lines.push(`  constraint ${id(pk.name)} primary key (${pk.cols.map(id).join(', ')})`);
    tables.push(`create table ${id(t)} (\n${lines.join(',\n')}\n);`);
  }
  const post: string[] = [];
  for (const i of s.idx.filter((x) => !x.pk)) {
    const inc = i.include.length ? ` include (${i.include.map(id).join(', ')})` : '';
    const where = i.filter ? ` where ${pgFilter(i.filter, s.cols, i.table)}` : '';
    post.push(`create ${i.unique ? 'unique ' : ''}index ${id(i.name)} on ${id(i.table)} (${i.cols.map(id).join(', ')})${inc}${where};`);
  }
  const rule: Record<string, string> = { CASCADE: 'cascade', SET_NULL: 'set null', SET_DEFAULT: 'set default', NO_ACTION: 'no action' };
  for (const f of s.fks) {
    post.push(`alter table ${id(f.table)} add constraint ${id(f.name)} foreign key (${f.cols.map(id).join(', ')}) references ${id(f.refTable)} (${f.refCols.map(id).join(', ')}) on delete ${rule[f.onDelete] ?? 'no action'};`);
  }
  return { tables, post };
}

/** Comparable form of a value from either driver. */
function norm(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? 'invalid' : v.toISOString();
  if (Buffer.isBuffer(v)) return v.toString('hex');
  if (typeof v === 'number') return String(Number(v.toFixed(6)));
  if (typeof v === 'string' && /^-?\d+\.\d+$/.test(v)) return String(Number(Number(v).toFixed(6)));
  return String(v);
}

async function main() {
  if (!e.PG_URL) throw new Error('Set PG_URL to the target PostgreSQL database.');
  const schema = await readSchema();
  const { tables, post } = ddl(schema);
  const tableNames = [...new Set(schema.cols.map((c) => c.table))];
  console.log(`Source: ${tableNames.length} tables, ${schema.cols.length} columns, ${schema.idx.length} indexes/keys, ${schema.fks.length} foreign keys.`);
  if (!apply) { console.log([...tables, ...post].join('\n\n')); await source.destroy(); return; }

  configurePgTypes();
  const target = knexFactory({ client: 'pg', connection: e.PG_URL, pool: { min: 0, max: 4 } });
  const existing = await target.raw("select count(*)::int n from information_schema.tables where table_schema = 'public'");
  if (existing.rows[0].n > 0) throw new Error('The target database already has tables. Use an empty database; nothing was changed.');

  await target.transaction(async (trx) => {
    for (const sql of tables) await trx.raw(sql);
    for (const t of tableNames) {
      const cols = schema.cols.filter((c) => c.table === t).sort((a, b) => a.ord - b.ord);
      const order = schema.idx.find((i) => i.table === t && i.pk)?.cols ?? [cols[0].name];
      const rows = (await source(t).select('*').orderBy(order)) as Array<Record<string, unknown>>;
      for (let i = 0; i < rows.length; i += 500) {
        const chunk = rows.slice(i, i + 500).map((r) => Object.fromEntries(cols.map((c) => {
          const v = r[c.name];
          // time columns arrive as 1970-01-01 date-times; store just the time of day.
          return [c.name, c.type === 'time' && v instanceof Date ? v.toISOString().slice(11, 23) : v];
        })));
        await trx(t).insert(chunk);
      }
      const ident = cols.find((c) => c.identity);
      if (ident) {
        await trx.raw(`select setval(pg_get_serial_sequence(?, ?), coalesce((select max(${id(ident.name)}) from ${id(t)}), 0) + 1, false)`, [id(t), ident.name]);
      }
      console.log(`  ${t}: ${rows.length} rows`);
    }
    for (const sql of post) await trx.raw(sql);
  });

  // Verify: same row count and identical values in every column of every row.
  let problems = 0;
  for (const t of tableNames) {
    const cols = schema.cols.filter((c) => c.table === t).map((c) => c.name);
    const order = schema.idx.find((i) => i.table === t && i.pk)?.cols ?? [cols[0]];
    const [a, b] = await Promise.all([source(t).select(cols).orderBy(order), target(t).select(cols).orderBy(order)]) as Array<Array<Record<string, unknown>>>;
    if (a.length !== b.length) { problems++; console.error(`  ${t}: ${a.length} rows in SQL Server, ${b.length} in PostgreSQL`); continue; }
    for (let i = 0; i < a.length; i++) {
      for (const c of cols) {
        if (norm(a[i][c]) !== norm(b[i][c])) { problems++; console.error(`  ${t} row ${i + 1} ${c}: ${norm(a[i][c])} != ${norm(b[i][c])}`); }
      }
    }
  }
  console.log(problems ? `Verification found ${problems} differences.` : `Verified: all ${tableNames.length} tables match row for row.`);
  await Promise.all([source.destroy(), target.destroy()]);
  if (problems) process.exit(1);
}

main().catch(async (err) => { console.error(err instanceof Error ? err.message : err); await source.destroy(); process.exit(1); });
