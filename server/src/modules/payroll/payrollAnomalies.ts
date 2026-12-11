import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { NotFoundError } from '../../lib/errors.js';

/**
 * Pre-approval checks on a processed salary batch. Each employee is compared with their last
 * approved month, and payroll is checked against Sri Lankan limits:
 * - basic pay below the national minimum wage (National Minimum Wage of Workers Act, Rs 17,500 a month
 *   / Rs 700 a day since 2024);
 * - zero or negative net pay;
 * - deductions (other than EPF and APIT) above half of gross pay, the usual statutory ceiling on
 *   deductions from wages;
 * - net pay moving by more than 20% from the previous month, with the components that caused it;
 * - overtime above half of basic pay;
 * - employees in the batch for the first time, and employees paid last month who are missing now.
 * "critical" findings block approval until HR acknowledges them.
 */
export const MIN_WAGE_MONTHLY = 17_500;
export const MIN_WAGE_DAILY = 700;
const NET_CHANGE = 0.2;
const OT_SHARE = 0.5;
const DEDUCTION_SHARE = 0.5;

export type Severity = 'critical' | 'warning' | 'info';
export interface Anomaly {
  employeeId: number;
  staffNo: string;
  name: string;
  severity: Severity;
  code: string;
  message: string;
}

const money = (n: number) => `Rs ${n.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;

const COMPONENTS: Array<[string, string, 1 | -1]> = [
  ['BasicSalary', 'basic pay', 1], ['TotalAllowances', 'allowances', 1], ['OvertimePay', 'overtime', 1],
  ['NoPayDeduction', 'no-pay deduction', -1], ['IncomeTax', 'APIT', -1], ['EPFEmployee', 'EPF', -1],
  ['LoanDeduction', 'loan instalments', -1], ['AdvanceDeduction', 'advance recovery', -1],
];

type Entry = Record<string, number> & { EmployeeId: number };

export async function batchAnomalies(db: Knex, batchId: number): Promise<{ batchId: number; anomalies: Anomaly[]; counts: Record<Severity, number> }> {
  const batch = await live(db, 'PayrollBatches').where('Id', batchId).first();
  if (!batch) throw new NotFoundError('PayrollBatch', batchId);
  const entries = (await live(db, 'PayrollEntries').where('PayrollBatchId', batchId)) as Entry[];
  const ids = entries.map((e) => e.EmployeeId);
  const key = Number(batch.Year) * 100 + Number(batch.Month);

  // Each employee's most recent approved entry before this month.
  const prevRows = (await live(db, 'PayrollEntries', 'pe').join('PayrollBatches as pb', 'pb.Id', 'pe.PayrollBatchId')
    .where('pb.IsDeleted', false).whereIn('pb.Status', [4, 5]).whereRaw('(pb."Year" * 100 + pb."Month") < ?', [key])
    .select('pe.*', 'pb.Year', 'pb.Month')
    .orderByRaw('pb."Year" * 100 + pb."Month" desc')) as Array<Entry & { Year: number; Month: number }>;
  const prev = new Map<number, Entry & { Year: number; Month: number }>();
  for (const p of prevRows) if (!prev.has(p.EmployeeId)) prev.set(p.EmployeeId, p);
  const prevKey = prevRows.length ? Number(prevRows[0].Year) * 100 + Number(prevRows[0].Month) : null;

  const emps = new Map(((await live(db, 'Employees').select('Id', 'StaffNo', 'FullName', 'PayAsDailyWage', 'DailyWage', 'IsActive', 'OrgUnitId', 'PayGroupId')) as Array<{
    Id: number; StaffNo: number; FullName: string; PayAsDailyWage: boolean; DailyWage: number | null; IsActive: boolean; OrgUnitId: number | null; PayGroupId: number | null;
  }>).map((e) => [e.Id, e]));
  const out: Anomaly[] = [];
  const add = (employeeId: number, severity: Severity, code: string, message: string) => {
    const e = emps.get(employeeId);
    out.push({ employeeId, staffNo: String(e?.StaffNo ?? ''), name: e?.FullName ?? '', severity, code, message });
  };

  for (const x of entries) {
    const e = emps.get(x.EmployeeId);
    const basic = Number(x.BasicSalary);
    const gross = Number(x.GrossSalary);
    const net = Number(x.NetSalary);
    if (e?.PayAsDailyWage) {
      if (e.DailyWage !== null && Number(e.DailyWage) < MIN_WAGE_DAILY) {
        add(x.EmployeeId, 'critical', 'min-wage', `Daily wage ${money(Number(e.DailyWage))} is below the national minimum wage of ${money(MIN_WAGE_DAILY)} a day.`);
      }
    } else if (basic > 0 && basic < MIN_WAGE_MONTHLY) {
      add(x.EmployeeId, 'critical', 'min-wage', `Basic pay ${money(basic)} is below the national minimum wage of ${money(MIN_WAGE_MONTHLY)} a month.`);
    }
    if (net <= 0) add(x.EmployeeId, 'critical', 'net-pay', `Net pay is ${money(net)}. Deductions are larger than earnings.`);
    const otherDeductions = Number(x.TotalDeductions) - Number(x.EPFEmployee) - Number(x.IncomeTax);
    if (gross > 0 && otherDeductions > gross * DEDUCTION_SHARE) {
      add(x.EmployeeId, 'warning', 'deductions', `Deductions other than EPF and APIT are ${pct(otherDeductions / gross)} of gross pay (${money(otherDeductions)}). Check they are within the legal limit.`);
    }
    if (basic > 0 && Number(x.OvertimePay) > basic * OT_SHARE) {
      add(x.EmployeeId, 'warning', 'overtime', `Overtime ${money(Number(x.OvertimePay))} is ${pct(Number(x.OvertimePay) / basic)} of basic pay.`);
    }
    const p = prev.get(x.EmployeeId);
    if (!p) {
      add(x.EmployeeId, 'info', 'new', 'First payroll for this employee. Check the salary and bank details.');
      continue;
    }
    const prevNet = Number(p.NetSalary);
    if (prevNet > 0 && Math.abs(net - prevNet) / prevNet > NET_CHANGE) {
      const drivers = COMPONENTS
        .map(([col, label, sign]) => ({ label, delta: (Number(x[col]) - Number(p[col])) * sign }))
        .filter((d) => Math.abs(d.delta) >= 1)
        .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
        .slice(0, 3)
        .map((d) => `${d.label} ${d.delta > 0 ? '+' : '−'}${money(Math.abs(d.delta))}`);
      add(x.EmployeeId, 'warning', 'net-change',
        `Net pay ${net > prevNet ? 'rose' : 'fell'} ${pct(Math.abs(net - prevNet) / prevNet)}: ${money(prevNet)} → ${money(net)}${drivers.length ? ` (${drivers.join(', ')})` : ''}.`);
    }
  }

  // Employees paid in the previous month, still active and in this batch's scope, but not in it.
  if (prevKey !== null) {
    const inBatch = new Set(ids);
    const scope = batch.CompanyId ? await subtree(db, Number(batch.CompanyId)) : null;
    for (const [id, p] of prev) {
      if (Number(p.Year) * 100 + Number(p.Month) !== prevKey || inBatch.has(id)) continue;
      const e = emps.get(id);
      if (!e?.IsActive) continue;
      if (scope && !scope.has(e.OrgUnitId ?? -1)) continue;
      if (batch.PayGroupId && e.PayGroupId !== Number(batch.PayGroupId)) continue;
      const otherBatch = await live(db, 'PayrollEntries', 'pe').join('PayrollBatches as pb', 'pb.Id', 'pe.PayrollBatchId')
        .where({ 'pe.EmployeeId': id, 'pb.Year': batch.Year, 'pb.Month': batch.Month, 'pb.IsDeleted': false }).whereNot('pb.Status', 6).first('pe.Id');
      if (!otherBatch) add(id, 'warning', 'missing', 'Paid last month and still active, but not in this payroll.');
    }
  }

  const rank: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };
  out.sort((a, b) => rank[a.severity] - rank[b.severity] || a.staffNo.localeCompare(b.staffNo, undefined, { numeric: true }));
  const counts = { critical: 0, warning: 0, info: 0 };
  for (const a of out) counts[a.severity]++;
  return { batchId, anomalies: out, counts };
}

async function subtree(db: Knex, rootId: number): Promise<Set<number>> {
  const units = (await live(db, 'OrgUnits').select('Id', 'ParentOrgUnitId')) as Array<{ Id: number; ParentOrgUnitId: number | null }>;
  const out = [rootId];
  for (let i = 0; i < out.length; i++) for (const u of units) if (u.ParentOrgUnitId === out[i]) out.push(u.Id);
  return new Set(out);
}
