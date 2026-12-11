import { Router, type Request } from 'express';
import type { Knex } from 'knex';
import type { ZodType } from 'zod';
import { db } from '../db/knex.js';
import { insertRow, insertRows, live, softDelete, updateRow, type Row } from '../db/repository.js';
import { actor } from '../middleware/auth.js';
import { assertInScope, filterInScope } from './access.js';
import { NotFoundError } from './errors.js';
import { intParam, parse } from './http.js';

/**
 * Declarative CRUD resource: one definition yields the repository queries, the service
 * operations and the Express routes (list, get, create, update, soft delete) for a table.
 * Used for master-data screens whose behaviour is plain create/read/update/delete.
 */
export interface ResourceDef<TIn> {
  /** Entity name used in "not found" messages. */
  entity: string;
  table: string;
  /** Alias used for the base table in list queries. */
  alias?: string;
  schema: ZodType<TIn>;
  /** Maps a validated request body to table columns. */
  toRow: (input: TIn) => Row;
  /** Adds joins and selected columns to the base query (`alias.*` by default). */
  select?: (q: Knex.QueryBuilder, a: string) => Knex.QueryBuilder;
  /** Applies request query-string filters. */
  filter?: (q: Knex.QueryBuilder, req: Request, a: string) => void;
  orderBy?: Array<[string, 'asc' | 'desc']>;
  toDto: (row: Row) => unknown;
  /** Response for create: bare id (default), `{ id }`, or 201 with the id. */
  created?: 'id' | 'object' | 'status201';
  /** Expose GET /:id. */
  getById?: boolean;
  /** Child collections stored in their own tables and replaced as a whole on every write. */
  children?: ChildDef<TIn>[];
  /** Hook to validate references or derive columns before writes. */
  beforeWrite?: (input: TIn, ctx: { id?: number; db: Knex }) => Promise<void> | void;
}

export interface ChildDef<TIn> {
  /** Property name on the DTO. */
  key: string;
  table: string;
  /** Column holding the parent id. */
  parentColumn: string;
  /** Child rows to store for a validated input. */
  rows: (input: TIn) => Row[];
  /** Adds joins/columns to the child query (alias `c`). */
  select?: (q: Knex.QueryBuilder) => Knex.QueryBuilder;
  orderBy?: string;
  toDto: (row: Row) => unknown;
}

const childKey = (key: string) => `__${key}`;

/** Loads each child collection for a set of parent rows and attaches the DTO arrays. */
async function attachChildren<TIn>(def: ResourceDef<TIn>, rows: Row[], trx: Knex = db): Promise<Row[]> {
  if (!def.children?.length || !rows.length) return rows;
  const ids = rows.map((r) => r.Id as number);
  for (const ch of def.children) {
    let q = trx(`${ch.table} as c`).whereIn(`c.${ch.parentColumn}`, ids).where('c.IsDeleted', false);
    q = ch.select ? ch.select(q) : q.select('c.*');
    const found = (await q.orderBy(ch.orderBy ?? 'c.Id')) as Row[];
    for (const r of rows) r[childKey(ch.key)] = found.filter((k) => k[ch.parentColumn] === r.Id).map(ch.toDto);
  }
  return rows;
}

/** Child DTO array attached by the list/get queries (empty when none). */
export const kids = (row: Row, key: string): unknown[] => (row[childKey(key)] as unknown[] | undefined) ?? [];

async function replaceChildren<TIn>(def: ResourceDef<TIn>, trx: Knex, parentId: number, input: TIn, by: string) {
  for (const ch of def.children ?? []) {
    await trx(ch.table).where(ch.parentColumn, parentId).delete();
    const rows = ch.rows(input).map((r) => ({ ...r, [ch.parentColumn]: parentId }));
    if (rows.length) await insertRows(trx, ch.table, rows, by);
  }
}

export function resourceRepository<TIn>(def: ResourceDef<TIn>) {
  const a = def.alias ?? 't';
  const base = () => {
    const q = live(db, def.table, a);
    return def.select ? def.select(q, a) : q.select(`${a}.*`);
  };
  return {
    list(req?: Request) {
      const q = base();
      if (req && def.filter) def.filter(q, req, a);
      for (const [col, dir] of def.orderBy ?? [[`${a}.Name`, 'asc']]) q.orderBy(col, dir);
      return (q as Promise<Row[]>).then((rows) => attachChildren(def, rows));
    },
    async get(id: number) {
      const row = (await base().where(`${a}.Id`, id).first()) as Row | undefined;
      return row ? (await attachChildren(def, [row]))[0] : undefined;
    },
    create: (row: Row, input: TIn, by: string) =>
      db.transaction(async (trx) => {
        const id = await insertRow(trx, def.table, row, by);
        await replaceChildren(def, trx, id, input, by);
        return id;
      }),
    update: (id: number, row: Row, input: TIn, by: string) =>
      db.transaction(async (trx) => {
        await updateRow(trx, def.table, def.entity, id, row, by);
        await replaceChildren(def, trx, id, input, by);
      }),
    remove: (id: number, by: string) => softDelete(db, def.table, def.entity, id, by),
  };
}

export function resourceService<TIn>(def: ResourceDef<TIn>) {
  const repo = resourceRepository(def);
  return {
    // Rows that belong to an employee are limited to the caller's data scope (lib/access.ts).
    async list(req?: Request) {
      const rows = await repo.list(req);
      return (rows.length && 'EmployeeId' in rows[0] ? await filterInScope(rows, (r) => r.EmployeeId as number) : rows).map(def.toDto);
    },
    async get(id: number) {
      const row = await repo.get(id);
      if (!row) throw new NotFoundError(def.entity, id);
      if ('EmployeeId' in row) await assertInScope(row.EmployeeId as number);
      return def.toDto(row);
    },
    async create(body: unknown, by: string) {
      const input = parse(def.schema, body);
      await assertInScope((input as { employeeId?: number }).employeeId);
      await def.beforeWrite?.(input, { db });
      return repo.create(def.toRow(input), input, by);
    },
    async update(id: number, body: unknown, by: string) {
      const input = parse(def.schema, body);
      const existing = await repo.get(id);
      if (existing && 'EmployeeId' in existing) await assertInScope(existing.EmployeeId as number);
      await def.beforeWrite?.(input, { id, db });
      await repo.update(id, def.toRow(input), input, by);
    },
    async remove(id: number, by: string) {
      const existing = await repo.get(id);
      if (existing && 'EmployeeId' in existing) await assertInScope(existing.EmployeeId as number);
      return repo.remove(id, by);
    },
  };
}

/** Builds the router for a resource, mounted at the resource's base path. */
export function resourceRouter<TIn>(def: ResourceDef<TIn>): Router {
  const svc = resourceService(def);
  const r = Router();
  r.get('/', async (req, res) => {
    res.json(await svc.list(req));
  });
  if (def.getById) {
    r.get('/:id', async (req, res) => {
      res.json(await svc.get(intParam(req)));
    });
  }
  r.post('/', async (req, res) => {
    const id = await svc.create(req.body, actor(req));
    if (def.created === 'object') res.json({ id });
    else if (def.created === 'status201') res.status(201).json(id);
    else res.json(id);
  });
  r.put('/:id', async (req, res) => {
    await svc.update(intParam(req), req.body, actor(req));
    res.status(204).end();
  });
  r.delete('/:id', async (req, res) => {
    await svc.remove(intParam(req), actor(req));
    res.status(204).end();
  });
  return r;
}
