import type { Knex } from 'knex';
import { db, type Db } from '../../db/knex.js';
import { insertRow, insertRows, leftJoinLive, live, softDelete, updateRow, type Row } from '../../db/repository.js';
import { utcNow } from '../../lib/format.js';

export interface DateRange {
  from?: Date;
  to?: Date;
}

const range = (q: Knex.QueryBuilder, col: string, r: DateRange) => {
  if (r.from) q.where(col, '>=', r.from);
  if (r.to) q.where(col, '<=', r.to);
  return q;
};

export const attendanceRepository = {
  // ── Generic row operations ────────────────────────────────────────────
  insert: (table: string, row: Row, by: string, trx: Db = db) => insertRow(trx, table, row, by),
  insertMany: (table: string, rows: Row[], by: string, trx: Db = db) => insertRows(trx, table, rows, by),
  update: (table: string, entity: string, id: number, row: Row, by: string, trx: Db = db) => updateRow(trx, table, entity, id, row, by),
  remove: (table: string, entity: string, id: number, by: string) => softDelete(db, table, entity, id, by),
  find: (table: string, id: number, trx: Db = db) => live(trx, table).where({ Id: id }).first() as Promise<Row | undefined>,

  // ── Shift schedules ───────────────────────────────────────────────────
  listShiftSchedules: () => live(db, 'ShiftSchedules').orderBy('StartDate', 'desc') as Promise<Row[]>,
  listShiftEntries: (scheduleIds: number[]) =>
    scheduleIds.length
      ? (live(db, 'ShiftEntries').whereIn('ShiftScheduleId', scheduleIds).orderBy('WorkingDate') as Promise<Row[]>)
      : Promise.resolve([] as Row[]),
  clearShiftEntries: (trx: Db, scheduleId: number, by: string) =>
    trx('ShiftEntries').where({ ShiftScheduleId: scheduleId, IsDeleted: false }).update({ IsDeleted: true, UpdatedAt: utcNow(), UpdatedBy: by }),

  // ── Employee shift entries ────────────────────────────────────────────
  listEmployeeShiftEntries(r: DateRange, employeeId?: number): Promise<Row[]> {
    const q = live(db, 'EmployeeShiftEntries', 's').join('Employees as e', 'e.Id', 's.EmployeeId');
    range(q, 's.WorkingDate', r);
    if (employeeId) q.where('s.EmployeeId', employeeId);
    return q.select('s.*', 'e.FullName', 'e.EmployeeNumber').orderBy([{ column: 's.WorkingDate' }, { column: 's.EmployeeId' }]);
  },

  // ── Roster shifts & rosters ───────────────────────────────────────────
  listRosterShifts: () => live(db, 'RosterShifts').orderBy('Name') as Promise<Row[]>,
  listRosters(year?: number, month?: number): Promise<Row[]> {
    const q = leftJoinLive(live(db, 'Rosters', 'r'), 'RosterShifts', 'rs', 'r.RosterShiftId');
    if (year) q.whereRaw('EXTRACT(YEAR FROM r."Month")::int = ?', [year]);
    if (month) q.whereRaw('EXTRACT(MONTH FROM r."Month")::int = ?', [month]);
    return q.select('r.*', 'rs.Name as RosterShiftName').orderBy('r.Month', 'desc');
  },
  getRosterShiftName: async (id: number) =>
    ((await db('RosterShifts').where({ Id: id }).first('Name')) as { Name?: string } | undefined)?.Name ?? '',
  listRosterEntries: (rosterId: number) =>
    leftJoinLive(live(db, 'RosterEntries', 'e'), 'RosterShifts', 'rs', 'e.RosterShiftId')
      .where('e.RosterId', rosterId)
      .select('e.*', 'rs.ShortCode') as Promise<Row[]>,
  findRosterEntry: (rosterId: number, employeeId: number, day: number) =>
    live(db, 'RosterEntries').where({ RosterId: rosterId, EmployeeId: employeeId, Day: day }).first() as Promise<Row | undefined>,

  // ── Time logs ─────────────────────────────────────────────────────────
  listTimeLogs(r: DateRange, employeeId?: number): Promise<Row[]> {
    const q = leftJoinLive(live(db, 'TimeLogs', 't'), 'Employees', 'e', 't.EmployeeId');
    if (r.from) q.whereRaw('CAST(t."LogDateTime" AS date) >= ?', [r.from]);
    if (r.to) q.whereRaw('CAST(t."LogDateTime" AS date) <= ?', [r.to]);
    if (employeeId) q.where('t.EmployeeId', employeeId);
    return q.select('t.*', 'e.FullName').orderBy('t.LogDateTime', 'desc').limit(500);
  },

  // ── Holidays ──────────────────────────────────────────────────────────
  listCompanyHolidays(year?: number): Promise<Row[]> {
    const q = live(db, 'CompanyHolidays');
    if (year) q.whereRaw('EXTRACT(YEAR FROM "Date")::int = ?', [year]);
    return q.orderBy('Date');
  },
  listSpecialWorkingDays(r: DateRange): Promise<Row[]> {
    const q = leftJoinLive(live(db, 'SpecialWorkingDays', 's'), 'Locations', 'l', 's.LocationId');
    range(q, 's.Date', r);
    return q.select('s.*', 'l.Name as LocationName').orderBy('s.Date');
  },
  listEmployeeHolidays(r: DateRange, employeeId?: number): Promise<Row[]> {
    const q = leftJoinLive(live(db, 'EmployeeHolidays', 'h'), 'Employees', 'e', 'h.EmployeeId');
    range(q, 'h.Date', r);
    if (employeeId) q.where('h.EmployeeId', employeeId);
    return q.select('h.*', 'e.FullName').orderBy('h.Date', 'desc');
  },

  // ── Leave ─────────────────────────────────────────────────────────────
  listLeaveTypes(activeOnly: boolean): Promise<Row[]> {
    const q = live(db, 'LeaveTypes');
    if (activeOnly) q.where({ IsActive: true });
    return q.orderBy('Name');
  },
  listLeaveEntitlements(employeeId?: number, year?: number): Promise<Row[]> {
    let q = live(db, 'LeaveEntitlements', 'le');
    q = leftJoinLive(q, 'LeaveTypes', 'lt', 'le.LeaveTypeId');
    q = leftJoinLive(q, 'Employees', 'e', 'le.EmployeeId');
    if (employeeId) q.where('le.EmployeeId', employeeId);
    if (year) q.where((w: Knex.QueryBuilder) => w.whereRaw('EXTRACT(YEAR FROM le."StartDate")::int = ?', [year]).orWhereRaw('EXTRACT(YEAR FROM le."EndDate")::int = ?', [year]));
    return q.select('le.*', 'lt.Name as LeaveTypeName', 'e.FullName', 'e.EmployeeNumber').orderBy('le.EmployeeId');
  },
  findEntitlement: (employeeId: number, leaveTypeId: number, startDate: Date) =>
    live(db, 'LeaveEntitlements').where({ EmployeeId: employeeId, LeaveTypeId: leaveTypeId, StartDate: startDate }).first() as Promise<Row | undefined>,
  leaveTotals(year: number, employeeId?: number) {
    const q = live(db, 'Leaves').whereRaw('EXTRACT(YEAR FROM "Date")::int = ?', [year]).whereIn('Status', [1, 2]);
    if (employeeId) q.where({ EmployeeId: employeeId });
    return q
      .groupBy('EmployeeId', 'LeaveTypeId', 'Status')
      .select('EmployeeId', 'LeaveTypeId', 'Status')
      .sum({ Days: 'LeaveDays' }) as Promise<Array<{ EmployeeId: number; LeaveTypeId: number; Status: number; Days: number }>>;
  },
  listLeaves(f: { status?: number; employeeId?: number } & DateRange): Promise<Row[]> {
    let q = live(db, 'Leaves', 'l');
    q = leftJoinLive(q, 'LeaveTypes', 'lt', 'l.LeaveTypeId');
    q = leftJoinLive(q, 'Employees', 'e', 'l.EmployeeId');
    q = leftJoinLive(q, 'OrgUnits', 'o', 'e.OrgUnitId');
    q = leftJoinLive(q, 'Employees', 'cp', 'l.CoverPersonId');
    if (f.status) q.where('l.Status', f.status);
    if (f.employeeId) q.where('l.EmployeeId', f.employeeId);
    range(q, 'l.Date', f);
    return q
      .select('l.*', 'lt.Name as LeaveTypeName', 'e.FullName', 'e.EmployeeNumber', 'o.Name as OrgUnitName', 'cp.FullName as CoverPersonName')
      .orderBy('l.Date', 'desc');
  },
  findLeaveTypeByName: (name: string) =>
    live(db, 'LeaveTypes')
      .where((w: Knex.QueryBuilder) => w.whereILike('Name', name).orWhereILike('Code', name).orWhereILike('Name', `${name.replace(/[\\%_]/g, (c) => `\\${c}`)}%`))
      .orderBy('Id')
      .first() as Promise<Row | undefined>,
};
