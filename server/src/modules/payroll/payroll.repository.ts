import type { Knex } from 'knex';
import { db, type Db } from '../../db/knex.js';
import { insertRow, insertRows, live, type Row } from '../../db/repository.js';

export const payrollRepository = {
  batches(f: { fromKey?: number; toKey?: number }): Promise<Row[]> {
    const q = live(db, 'PayrollBatches', 'pb');
    if (f.fromKey) q.whereRaw('(pb.[Year] * 100 + pb.[Month]) >= ?', [f.fromKey]);
    if (f.toKey) q.whereRaw('(pb.[Year] * 100 + pb.[Month]) <= ?', [f.toKey]);
    return q.select('pb.*').orderBy([{ column: 'pb.Year', order: 'desc' }, { column: 'pb.Month', order: 'desc' }, { column: 'pb.Id', order: 'desc' }]);
  },
  batch: (id: number) => live(db, 'PayrollBatches').where('Id', id).first() as Promise<Row | undefined>,
  openBatchFor: (year: number, month: number) =>
    live(db, 'PayrollBatches').where({ Year: year, Month: month }).whereNot('Status', 6).first() as Promise<Row | undefined>,
  setStatus: (id: number, status: number, by: string) =>
    db('PayrollBatches').where({ Id: id }).update({ Status: status, UpdatedAt: new Date(), UpdatedBy: by }),

  activeEmployees: (orgUnitIds?: number[]) => {
    const q = live(db, 'Employees').where('IsActive', true);
    if (orgUnitIds) q.whereIn('OrgUnitId', orgUnitIds);
    return q.select('Id', 'BasicSalary', 'EPF', 'ETF', 'Payee') as Promise<Row[]>;
  },
  /** Ids of an org unit and all units below it. */
  async orgUnitSubtree(rootId: number): Promise<number[]> {
    const units = (await live(db, 'OrgUnits').select('Id', 'ParentOrgUnitId')) as Array<{ Id: number; ParentOrgUnitId: number | null }>;
    const out = [rootId];
    for (let i = 0; i < out.length; i++) for (const u of units) if (u.ParentOrgUnitId === out[i]) out.push(u.Id);
    return out;
  },
  payGroup: (id: number) => live(db, 'PayGroups').where('Id', id).first() as Promise<Row | undefined>,

  sumByEmployee: async (table: string, year: number, month: number): Promise<Map<number, number>> => {
    const rows = (await live(db, table).where({ Year: year, Month: month }).groupBy('EmployeeId').select('EmployeeId').sum({ Total: 'Amount' })) as Row[];
    return new Map(rows.map((r) => [r.EmployeeId as number, Number(r.Total)]));
  },
  noPayDays: async (year: number, month: number): Promise<Map<number, number>> => {
    const rows = (await live(db, 'NoPayAdjustments').where({ Year: year, Month: month }).groupBy('EmployeeId').select('EmployeeId').sum({ Total: 'NumberOfDays' })) as Row[];
    return new Map(rows.map((r) => [r.EmployeeId as number, Number(r.Total)]));
  },
  /** Advances given up to the end of the period that are not yet fully recovered. */
  openAdvances: (periodEnd: Date) =>
    live(db, 'AdvancePayments').where('Date', '<=', periodEnd).whereRaw('Deducted < Amount').select('Id', 'EmployeeId', 'Amount', 'Deducted') as Promise<Row[]>,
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
        this.on('ba.EmployeeId', '=', 'e.Id').andOn('ba.IsActive', '=', 1 as never).andOn('ba.IsDeleted', '=', 0 as never);
      })
      .where('e.PaymentMethod', 1)
      .select('e.StaffNo', 'e.NameWithInitials', 'ba.Bank', 'ba.Branch', 'ba.AccountNo', 'pe.NetSalary')
      .orderBy('e.StaffNo');
  },
};
