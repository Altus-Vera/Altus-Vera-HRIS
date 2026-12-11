import type { Knex } from 'knex';
import { db, type Db } from '../../db/knex.js';
import { insertRow, insertRows, leftJoinLive, live, type Row } from '../../db/repository.js';

export const payrollRepository = {
  batches(f: { fromKey?: number; toKey?: number; companyId?: number; payGroupId?: number }): Promise<Row[]> {
    const q = leftJoinLive(leftJoinLive(live(db, 'PayrollBatches', 'pb'), 'OrgUnits', 'c', 'pb.CompanyId'), 'PayGroups', 'g', 'pb.PayGroupId');
    if (f.companyId) q.where('pb.CompanyId', f.companyId);
    if (f.payGroupId) q.where('pb.PayGroupId', f.payGroupId);
    if (f.fromKey) q.whereRaw('(pb."Year" * 100 + pb."Month") >= ?', [f.fromKey]);
    if (f.toKey) q.whereRaw('(pb."Year" * 100 + pb."Month") <= ?', [f.toKey]);
    return q.select('pb.*', 'c.Name as CompanyName', 'g.Name as PayGroupName').orderBy([{ column: 'pb.Year', order: 'desc' }, { column: 'pb.Month', order: 'desc' }, { column: 'pb.Id', order: 'desc' }]);
  },
  batch: (id: number) => live(db, 'PayrollBatches').where('Id', id).first() as Promise<Row | undefined>,
  /** Employees (of those given) already paid in a non-cancelled batch for the month. */
  paidInMonth: async (year: number, month: number, employeeIds: number[]): Promise<Array<{ EmployeeId: number; BatchNumber: string }>> => {
    const out: Array<{ EmployeeId: number; BatchNumber: string }> = [];
    for (let k = 0; k < employeeIds.length; k += 1000) {
      out.push(...(await live(db, 'PayrollEntries', 'pe').join('PayrollBatches as pb', 'pb.Id', 'pe.PayrollBatchId')
        .where({ 'pb.Year': year, 'pb.Month': month, 'pb.IsDeleted': false }).whereNot('pb.Status', 6)
        .whereIn('pe.EmployeeId', employeeIds.slice(k, k + 1000)).select('pe.EmployeeId', 'pb.BatchNumber')));
    }
    return out;
  },
  setStatus: (id: number, status: number, by: string) =>
    db('PayrollBatches').where({ Id: id }).update({ Status: status, UpdatedAt: new Date(), UpdatedBy: by }),

  activeEmployees: (orgUnitIds?: number[], payGroupId?: number) => {
    const q = live(db, 'Employees').where('IsActive', true);
    if (orgUnitIds) q.whereIn('OrgUnitId', orgUnitIds);
    if (payGroupId) q.where('PayGroupId', payGroupId);
    return q.select('Id', 'OrgUnitId', 'BasicSalary', 'EPF', 'ETF', 'Payee', 'PayAsDailyWage', 'DailyWage', 'PayOT', 'HolidayOT',
      'CustomOTRate', 'OTRate1', 'OTRate2') as Promise<Row[]>;
  },
  /** Ids of an org unit and all units below it. */
  async orgUnitSubtree(rootId: number): Promise<number[]> {
    const units = (await live(db, 'OrgUnits').select('Id', 'ParentOrgUnitId')) as Array<{ Id: number; ParentOrgUnitId: number | null }>;
    const out = [rootId];
    for (let i = 0; i < out.length; i++) for (const u of units) if (u.ParentOrgUnitId === out[i]) out.push(u.Id);
    return out;
  },
  /** Batches (deleted included, since numbers are unique) whose number starts with a prefix. */
  countBatchNumbers: async (prefix: string): Promise<number> =>
    Number(((await db('PayrollBatches').where('BatchNumber', 'like', `${prefix}%`).count({ n: '*' }))[0] as { n: number }).n),
  orgUnit: (id: number) => live(db, 'OrgUnits').where('Id', id).first() as Promise<Row | undefined>,
  payGroup: (id: number) => live(db, 'PayGroups').where('Id', id).first() as Promise<Row | undefined>,

  sumByEmployee: async (table: string, year: number, month: number): Promise<Map<number, number>> => {
    const rows = (await live(db, table).where({ Year: year, Month: month }).groupBy('EmployeeId').select('EmployeeId').sum({ Total: 'Amount' })) as Row[];
    return new Map(rows.map((r) => [r.EmployeeId as number, Number(r.Total)]));
  },
  noPayDays: async (year: number, month: number): Promise<Map<number, number>> => {
    const rows = (await live(db, 'NoPayAdjustments').where({ Year: year, Month: month }).groupBy('EmployeeId').select('EmployeeId').sum({ Total: 'NumberOfDays' })) as Row[];
    return new Map(rows.map((r) => [r.EmployeeId as number, Number(r.Total)]));
  },
  /** EPF-liable part of each employee's variable allowances (allowances marked ConsiderForEPF). */
  epfAllowances: async (year: number, month: number): Promise<Map<number, number>> => {
    const rows = (await live(db, 'VariableAllowanceEntries', 'v')
      .join('Allowances as a', 'a.Id', 'v.AllowanceId')
      .where({ 'v.Year': year, 'v.Month': month, 'a.ConsiderForEPF': true })
      .groupBy('v.EmployeeId').select('v.EmployeeId').sum({ Total: 'v.Amount' })) as Row[];
    return new Map(rows.map((r) => [r.EmployeeId as number, Number(r.Total)]));
  },
  /** Approved OT hours per employee and day in the month. */
  approvedOT: async (from: Date, to: Date): Promise<Map<number, Array<{ date: string; hours: number }>>> => {
    const rows = (await live(db, 'ApprovedOTHours').whereBetween('Date', [from, to]).select('EmployeeId', 'Date', 'MaxOTHours')) as Row[];
    const out = new Map<number, Array<{ date: string; hours: number }>>();
    for (const r of rows) {
      const list = out.get(r.EmployeeId as number) ?? [];
      list.push({ date: new Date(r.Date as Date).toISOString().slice(0, 10), hours: Number(r.MaxOTHours) });
      out.set(r.EmployeeId as number, list);
    }
    return out;
  },
  holidayDates: async (from: Date, to: Date): Promise<Set<string>> => {
    const rows = (await live(db, 'CompanyHolidays').whereBetween('Date', [from, to]).select('Date')) as Row[];
    return new Set(rows.map((r) => new Date(r.Date as Date).toISOString().slice(0, 10)));
  },
  /** Advances given up to the end of the period that are not yet fully recovered. */
  openAdvances: (periodEnd: Date) =>
    live(db, 'AdvancePayments').where('Date', '<=', periodEnd).whereRaw('"Deducted" < "Amount"').select('Id', 'EmployeeId', 'Amount', 'Deducted') as Promise<Row[]>,
  activeLoans: () => live(db, 'Loans').where('Status', 'Active').select('*') as Promise<Row[]>,

  createBatch: (trx: Db, row: Row, by: string) => insertRow(trx, 'PayrollBatches', row, by),
  insertEntries: (trx: Db, rows: Row[], by: string) => insertRows(trx, 'PayrollEntries', rows, by),
  markAdvanceDeducted: (trx: Db, id: number, deducted: number, by: string) =>
    trx('AdvancePayments').where({ Id: id }).update({ Deducted: deducted, UpdatedAt: new Date(), UpdatedBy: by }),
  transaction: <T>(fn: (trx: Knex.Transaction) => Promise<T>) => db.transaction(fn),

  /** Net pay and primary active bank account per employee for the given batches. */
  transferLines(batchIds: number[]): Promise<Row[]> {
    return live(db, 'PayrollEntries', 'pe')
      .whereIn('pe.PayrollBatchId', batchIds)
      .join('Employees as e', 'e.Id', 'pe.EmployeeId')
      .leftJoin('EmployeeBankAccounts as ba', function () {
        this.on('ba.EmployeeId', '=', 'e.Id').andOnVal('ba.IsActive', '=', true).andOnVal('ba.IsDeleted', '=', false);
      })
      .where('e.PaymentMethod', 1)
      .select('e.StaffNo', 'e.NameWithInitials', 'ba.Bank', 'ba.Branch', 'ba.AccountNo', 'pe.NetSalary')
      .orderBy('e.StaffNo');
  },
};
