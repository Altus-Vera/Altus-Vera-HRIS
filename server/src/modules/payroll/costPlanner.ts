import type { Knex } from 'knex';
import { z } from 'zod';
import { live } from '../../db/repository.js';
import { companyOf } from '../../lib/labourAct.js';
import { completedYears } from './gratuity.js';
import { MIN_WAGE_MONTHLY } from './payrollAnomalies.js';
import { EPF_EMPLOYER, ETF_RATE } from './payCalculation.js';

/**
 * What-if planner for salary increments: annual employer cost before and after an increase, per
 * company, including EPF (12%) and ETF (3%) on basic, average allowances and overtime from the last
 * three approved payrolls, and the gratuity liability, which grows with the last salary. An optional
 * floor raises anyone below it (for example the national minimum wage).
 */
export const costPlanSchema = z.object({
  increasePercent: z.number().min(-50).max(200).default(0),
  /** Fixed amount added to every basic salary, after the percentage. */
  increaseAmount: z.number().min(0).max(10_000_000).default(0),
  /** Raise anyone below this basic salary up to it. Defaults to none. */
  minimumBasic: z.number().min(0).max(10_000_000).optional(),
  companyId: z.number().int().positive().optional(),
  /** Per-company percentage overrides { companyId: percent }. */
  companyPercent: z.record(z.string(), z.number().min(-50).max(200)).default({}),
});

const r2 = (n: number) => Math.round(n * 100) / 100;

export async function costPlan(db: Knex, i: z.infer<typeof costPlanSchema>) {
  const units = new Map(((await live(db, 'OrgUnits').select('Id', 'Name', 'ParentOrgUnitId', 'IsCompany', 'LabourAct', 'LabourActRuleId')) as Array<{
    Id: number; Name: string; ParentOrgUnitId: number | null; IsCompany: boolean; LabourAct: number; LabourActRuleId: number | null;
  }>).map((u) => [u.Id, u]));
  const emps = (await live(db, 'Employees').where('IsActive', true)
    .select('Id', 'OrgUnitId', 'BasicSalary', 'JoinedDate', 'EPF', 'ETF', 'PayAsDailyWage')) as Array<{
    Id: number; OrgUnitId: number | null; BasicSalary: number | null; JoinedDate: Date | null; EPF: boolean; ETF: boolean; PayAsDailyWage: boolean;
  }>;

  const batches = (await live(db, 'PayrollBatches').whereIn('Status', [4, 5]).select('Id', 'Year', 'Month')) as Array<{ Id: number; Year: number; Month: number }>;
  const months = [...new Set(batches.map((b) => b.Year * 100 + b.Month))].sort((a, b) => b - a).slice(0, 3);
  const ids = batches.filter((b) => months.includes(b.Year * 100 + b.Month)).map((b) => b.Id);
  const avg = new Map<number, { allowances: number; overtime: number }>();
  if (ids.length) {
    const rows = (await live(db, 'PayrollEntries').whereIn('PayrollBatchId', ids).groupBy('EmployeeId').select('EmployeeId')
      .sum({ allowances: 'TotalAllowances', overtime: 'OvertimePay' })) as Array<{ EmployeeId: number; allowances: number; overtime: number }>;
    for (const r of rows) avg.set(r.EmployeeId, { allowances: Number(r.allowances) / months.length, overtime: Number(r.overtime) / months.length });
  }

  const now = new Date();
  type Totals = { employees: number; raisedToMinimum: number; basicNow: number; basicNew: number; annualNow: number; annualNew: number; gratuityNow: number; gratuityNew: number };
  const blank = (): Totals => ({ employees: 0, raisedToMinimum: 0, basicNow: 0, basicNew: 0, annualNow: 0, annualNew: 0, gratuityNow: 0, gratuityNew: 0 });
  const byCompany = new Map<string, Totals & { companyId: number | null }>();
  const total = blank();

  for (const e of emps) {
    const c = companyOf(e.OrgUnitId, units);
    if (i.companyId && c?.Id !== i.companyId) continue;
    const basic = Number(e.BasicSalary ?? 0);
    const pct = c && i.companyPercent[String(c.Id)] !== undefined ? i.companyPercent[String(c.Id)] : i.increasePercent;
    let next = basic * (1 + pct / 100) + (basic > 0 ? i.increaseAmount : 0);
    let raised = 0;
    if (i.minimumBasic && !e.PayAsDailyWage && basic > 0 && next < i.minimumBasic) { next = i.minimumBasic; raised = 1; }
    const extra = avg.get(e.Id) ?? { allowances: 0, overtime: 0 };
    const rate = (e.EPF ? EPF_EMPLOYER : 0) + (e.ETF ? ETF_RATE : 0);
    // Overtime is paid on the hourly rate, so it moves with basic.
    const otNew = basic > 0 ? extra.overtime * (next / basic) : extra.overtime;
    const annual = (b: number, ot: number) => 12 * (b + b * rate + extra.allowances + ot);
    const years = e.JoinedDate ? completedYears(new Date(e.JoinedDate), now) : 0;
    const grat = (b: number) => (years >= 5 ? (b / 2) * years : 0);

    const key = c ? units.get(c.Id)!.Name : 'No company';
    const g = byCompany.get(key) ?? { ...blank(), companyId: c?.Id ?? null };
    for (const t of [g, total]) {
      t.employees++; t.raisedToMinimum += raised;
      t.basicNow += basic; t.basicNew += next;
      t.annualNow += annual(basic, extra.overtime); t.annualNew += annual(next, otNew);
      t.gratuityNow += grat(basic); t.gratuityNew += grat(next);
    }
    byCompany.set(key, g);
  }
  const round = <T extends Record<string, unknown>>(t: T) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : v])) as T;
  const withDelta = <T extends Totals>(t: T) => ({ ...round(t), annualIncrease: r2(t.annualNew - t.annualNow), annualIncreasePercent: t.annualNow ? r2(((t.annualNew - t.annualNow) / t.annualNow) * 100) : 0 });
  return {
    basedOnMonths: months.map((m) => `${Math.floor(m / 100)}-${String(m % 100).padStart(2, '0')}`),
    minimumWage: MIN_WAGE_MONTHLY,
    companies: [...byCompany.entries()].map(([company, t]) => ({ company, ...withDelta(t) })).sort((a, b) => b.annualNew - a.annualNew),
    total: withDelta(total),
  };
}
