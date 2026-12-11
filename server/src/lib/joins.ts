import type { Knex } from 'knex';
import { leftJoinLive, type Row } from '../db/repository.js';

/** Joins the owning employee and selects `EmployeeNo` (staff number as text) and `EmployeeName`. */
export const withEmployee = (q: Knex.QueryBuilder, a: string, col = 'EmployeeId', alias = 'emp'): Knex.QueryBuilder =>
  leftJoinLive(q, 'Employees', alias, `${a}.${col}`).select(
    q.client.raw(`COALESCE(CAST(${alias}."StaffNo" AS varchar(20)), '') as "EmployeeNo"`),
    q.client.raw(`COALESCE(${alias}."NameWithInitials", '') as "EmployeeName"`),
    q.client.raw(`COALESCE(${alias}."FullName", '') as "EmployeeFullName"`),
  );

/** Employee fields shared by every employee-owned DTO. */
export const employeeDto = (r: Row) => ({
  employeeId: r.EmployeeId as number,
  employeeNo: (r.EmployeeNo as string) ?? '',
  employeeName: (r.EmployeeName as string) ?? '',
});

/** Simple name-only master table. */
export const nameOnly = <T extends { name: string }>(entity: string, table: string, schema: import('zod').ZodType<T>) => ({
  entity,
  table,
  schema,
  toRow: (i: T) => ({ Name: i.name }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name }),
});
