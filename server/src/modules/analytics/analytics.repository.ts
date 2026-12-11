import type { Knex } from 'knex';
import { db } from '../../db/knex.js';
import { leftJoinLive, live, type Row } from '../../db/repository.js';

/** Read-only queries behind the analytics reports. All filters are optional. */
export interface ReportFilter {
  year?: number;
  month?: number;
  orgUnitId?: number;
  departmentId?: number;
  employeeId?: number;
}

const ym = (q: Knex.QueryBuilder, col: string, f: ReportFilter) => {
  if (f.year !== undefined) q.whereRaw('EXTRACT(YEAR FROM ??)::int = ?', [col, f.year]);
  if (f.month !== undefined) q.whereRaw('EXTRACT(MONTH FROM ??)::int = ?', [col, f.month]);
  return q;
};

/** Live employees joined to their designation, org unit, department, grade and cost center names. */
export function employeesWithNames(): Knex.QueryBuilder {
  let q = live(db, 'Employees', 'e');
  q = leftJoinLive(q, 'Designations', 'd', 'e.DesignationId');
  q = leftJoinLive(q, 'OrgUnits', 'ou', 'e.OrgUnitId');
  q = leftJoinLive(q, 'Departments', 'dep', 'e.DepartmentId');
  q = leftJoinLive(q, 'Grades', 'g', 'e.GradeId');
  q = leftJoinLive(q, 'CostCenters', 'cc', 'e.CostCenterId');
  return q.select(
    'e.*',
    db.raw(`COALESCE(d."Title", '') as "Designation"`),
    db.raw(`COALESCE(ou."Name", '') as "OrgUnit"`),
    db.raw(`COALESCE(dep."Name", '') as "Department"`),
    db.raw(`COALESCE(g."Name", '') as "Grade"`),
    db.raw(`COALESCE(cc."Name", '') as "CostCenter"`),
  );
}

export const analyticsRepository = {
  employees: (f: ReportFilter & { activeOnly?: boolean } = {}) => {
    const q = employeesWithNames();
    if (f.activeOnly) q.where('e.IsActive', true);
    if (f.orgUnitId !== undefined) q.where('e.OrgUnitId', f.orgUnitId);
    if (f.departmentId !== undefined) q.where('e.DepartmentId', f.departmentId);
    return q as Promise<Row[]>;
  },

  /** Non-ignored time logs for employees, ordered by staff number and time. */
  timeLogs(f: ReportFilter & { direction?: string; from?: Date; to?: Date; staffNo?: string }): Promise<Row[]> {
    const q = live(db, 'TimeLogs', 'tl')
      .join('Employees as e', function () {
        this.on('e.Id', '=', 'tl.EmployeeId').andOnVal('e.IsDeleted', '=', false);
      })
      .where('tl.IsIgnored', false);
    ym(q, 'tl.LogDateTime', f);
    if (f.employeeId !== undefined) q.where('tl.EmployeeId', f.employeeId);
    if (f.direction) q.where('tl.Direction', f.direction);
    if (f.from) q.whereRaw('CAST(tl."LogDateTime" AS date) >= ?', [f.from]);
    if (f.to) q.whereRaw('CAST(tl."LogDateTime" AS date) <= ?', [f.to]);
    if (f.staffNo !== undefined) q.whereRaw('CAST(e."StaffNo" AS varchar(20)) = ?', [f.staffNo]);
    return q
      .select('e.StaffNo', 'e.NameWithInitials', 'tl.LogDateTime', 'tl.Direction', 'tl.MachineNumber')
      .orderBy([{ column: 'e.StaffNo' }, { column: 'tl.LogDateTime' }]);
  },

  leaves(f: ReportFilter & { status?: number }): Promise<Row[]> {
    const q = live(db, 'Leaves', 'lv')
      .join('Employees as e', function () {
        this.on('e.Id', '=', 'lv.EmployeeId').andOnVal('e.IsDeleted', '=', false);
      })
      .join('LeaveTypes as lt', function () {
        this.on('lt.Id', '=', 'lv.LeaveTypeId').andOnVal('lt.IsDeleted', '=', false);
      });
    ym(q, 'lv.Date', f);
    if (f.status !== undefined) q.where('lv.Status', f.status);
    return q
      .select('e.StaffNo', 'e.NameWithInitials', 'lt.Name as LeaveType', 'lv.Date', 'lv.LeaveDays', 'lv.Status')
      .orderBy([{ column: 'e.StaffNo' }, { column: 'lv.Date' }]);
  },

  /** Entitlements overlapping a calendar year, with approved days used in that year. */
  async leaveBalances(year: number, activeOnly: boolean): Promise<Row[]> {
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year, 11, 31));
    const q = live(db, 'LeaveEntitlements', 'le')
      .join('Employees as e', function () {
        this.on('e.Id', '=', 'le.EmployeeId').andOnVal('e.IsDeleted', '=', false);
      })
      .join('LeaveTypes as lt', function () {
        this.on('lt.Id', '=', 'le.LeaveTypeId').andOnVal('lt.IsDeleted', '=', false);
      })
      .where('le.StartDate', '<=', end)
      .where('le.EndDate', '>=', start);
    if (activeOnly) q.where('e.IsActive', true);
    const ents = (await q
      .select('e.StaffNo', 'e.NameWithInitials', 'lt.Name as LeaveType', 'le.DaysEntitled', 'le.StartDate', 'le.EndDate', 'le.EmployeeId', 'le.LeaveTypeId')
      .orderBy([{ column: 'e.StaffNo' }, { column: 'lt.Name' }])) as Row[];
    const used = (await live(db, 'Leaves')
      .whereRaw('EXTRACT(YEAR FROM "Date")::int = ?', [year])
      .where('Status', 2)
      .groupBy('EmployeeId', 'LeaveTypeId')
      .select('EmployeeId', 'LeaveTypeId')
      .sum({ Used: 'LeaveDays' })) as Array<{ EmployeeId: number; LeaveTypeId: number; Used: number }>;
    const key = (e: unknown, l: unknown) => `${e}:${l}`;
    const usedMap = new Map(used.map((u) => [key(u.EmployeeId, u.LeaveTypeId), Number(u.Used)]));
    return ents.map((r) => ({ ...r, Used: usedMap.get(key(r.EmployeeId, r.LeaveTypeId)) ?? 0 }));
  },

  /** Payroll entries joined to their batch and employee for a year (and optional month). */
  payroll(f: ReportFilter): Promise<Row[]> {
    let q = live(db, 'PayrollBatches', 'pb')
      .join('PayrollEntries as pe', function () {
        this.on('pe.PayrollBatchId', '=', 'pb.Id').andOnVal('pe.IsDeleted', '=', false);
      })
      .join('Employees as e', function () {
        this.on('e.Id', '=', 'pe.EmployeeId').andOnVal('e.IsDeleted', '=', false);
      });
    q = leftJoinLive(q, 'OrgUnits', 'ou', 'e.OrgUnitId');
    if (f.year !== undefined) q.where('pb.Year', f.year);
    if (f.month !== undefined) q.where('pb.Month', f.month);
    if (f.employeeId !== undefined) q.where('pe.EmployeeId', f.employeeId);
    return q
      .select(
        'pb.Year', 'pb.Month', 'e.Id as EmployeeId', 'e.StaffNo', 'e.EPFNo', 'e.TINNo', 'e.NameWithInitials', 'e.EPF', 'e.ETF', 'e.Payee',
        'e.PaymentMethod', db.raw(`COALESCE(ou."Name", '') as "OrgUnit"`), 'pe.BasicSalary', 'pe.TotalAllowances', 'pe.GrossSalary',
        'pe.TotalDeductions', 'pe.NetSalary', 'pe.EPFEmployee', 'pe.EPFEmployer', 'pe.ETF as ETFAmount', 'pe.IncomeTax',
      )
      .orderBy([{ column: 'pb.Month' }, { column: 'e.StaffNo' }]);
  },

  activeBankAccounts: () => live(db, 'EmployeeBankAccounts').where('IsActive', true).orderBy('Id') as Promise<Row[]>,
  orgUnits: () => live(db, 'OrgUnits').orderBy('Name') as Promise<Row[]>,
  departments: () => live(db, 'Departments').orderBy('Name') as Promise<Row[]>,
};
