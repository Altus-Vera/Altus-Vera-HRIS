import type { Knex } from 'knex';
import { NotFoundError } from '../lib/errors.js';
import { utcNow } from '../lib/format.js';
import type { Db } from './knex.js';

/**
 * Shared data-access helpers. Every table carries the same audit and soft-delete columns
 * (CreatedAt, CreatedBy, UpdatedAt, UpdatedBy, IsDeleted); rows with IsDeleted = 1 are
 * treated as gone everywhere.
 */

export type Row = Record<string, unknown>;

/** Query over non-deleted rows of a table, optionally aliased (`Employees as e`). */
export const live = (db: Db, table: string, alias?: string): Knex.QueryBuilder => {
  const ref = alias ? `${table} as ${alias}` : table;
  return db(ref).where(`${alias ?? table}.IsDeleted`, false);
};

/** Left join that ignores soft-deleted rows on the joined table. */
export const leftJoinLive = (
  q: Knex.QueryBuilder,
  table: string,
  alias: string,
  left: string,
  right = `${alias}.Id`,
): Knex.QueryBuilder =>
  q.leftJoin(`${table} as ${alias}`, function () {
    this.on(left, '=', right).andOnVal(`${alias}.IsDeleted`, '=', false);
  });

export async function insertRow(db: Db, table: string, data: Row, by: string): Promise<number> {
  const [row] = await db(table)
    .insert({ ...data, CreatedAt: utcNow(), CreatedBy: by, IsDeleted: false })
    .returning('Id');
  return Number((row as { Id: number }).Id);
}

export async function insertRows(db: Db, table: string, rows: Row[], by: string, chunk = 100): Promise<void> {
  if (!rows.length) return;
  const now = utcNow();
  const stamped = rows.map((r) => ({ ...r, CreatedAt: now, CreatedBy: by, IsDeleted: false }));
  // Keeps each statement well under the driver's parameter limit.
  const cols = Object.keys(stamped[0]).length;
  const size = Math.max(1, Math.min(chunk, Math.floor(2000 / cols)));
  for (let i = 0; i < stamped.length; i += size) await db(table).insert(stamped.slice(i, i + size));
}

/** Updates a live row by id; throws NotFound when no live row matches. */
export async function updateRow(
  db: Db,
  table: string,
  entity: string,
  id: number,
  data: Row,
  by: string,
  extraWhere?: Row,
): Promise<void> {
  const n = await db(table)
    .where({ Id: id, IsDeleted: false, ...extraWhere })
    .update({ ...data, UpdatedAt: utcNow(), UpdatedBy: by });
  if (!n) throw new NotFoundError(entity, id);
}

export async function softDelete(db: Db, table: string, entity: string, id: number, by: string, extraWhere?: Row): Promise<void> {
  await updateRow(db, table, entity, id, { IsDeleted: true }, by, extraWhere);
}

export async function findLive<T = Row>(db: Db, table: string, id: number): Promise<T | undefined> {
  return (await live(db, table).where({ Id: id }).first()) as T | undefined;
}

export async function getLive<T = Row>(db: Db, table: string, entity: string, id: number): Promise<T> {
  const row = await findLive<T>(db, table, id);
  if (!row) throw new NotFoundError(entity, id);
  return row;
}

export async function existsLive(db: Db, table: string, where: Row): Promise<boolean> {
  const row = await live(db, table).where(where).first('Id');
  return !!row;
}
