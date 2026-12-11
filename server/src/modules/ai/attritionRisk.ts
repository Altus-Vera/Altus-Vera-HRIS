import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { companyOf } from '../../lib/labourAct.js';

/**
 * Attrition risk for active employees, from signals HR can act on. Each signal adds points and a
 * plain-language reason, so a score can always be explained (no protected attributes such as age,
 * gender, religion or marital status are used):
 * - short tenure (under 1 or 2 years);
 * - no salary increase approved in the last 24 months, for staff with over 2 years' service;
 * - pay well below others in the same designation;
 * - sustained heavy overtime in the last 3 approved payrolls;
 * - frequent short leave, Monday/Friday single days and no-pay days in the last 90 days;
 * - probation past its end date without confirmation.
 */
export interface RiskRow {
  employeeId: number;
  staffNo: string;
  name: string;
  designation: string | null;
  company: string | null;
  score: number;
  level: 'High' | 'Medium' | 'Low';
  reasons: string[];
}

const DAY = 86_400_000;

export async function attritionRisk(db: Knex, companyId?: number): Promise<RiskRow[]> {
  const now = Date.now();
  const since90 = new Date(now - 90 * DAY);
  const units = new Map(((await live(db, 'OrgUnits').select('Id', 'Name', 'ParentOrgUnitId', 'IsCompany', 'LabourAct', 'LabourActRuleId')) as Array<{
    Id: number; Name: string; ParentOrgUnitId: number | null; IsCompany: boolean; LabourAct: number; LabourActRuleId: number | null;
  }>).map((u) => [u.Id, u]));

  const emps = (await live(db, 'Employees', 'e').leftJoin('Designations as d', 'd.Id', 'e.DesignationId').where('e.IsActive', true)
    .select('e.Id', 'e.StaffNo', 'e.FullName', 'e.OrgUnitId', 'e.DesignationId', 'e.JoinedDate', 'e.BasicSalary', 'e.ProbationStatus', 'e.ProbationExpDate',
      'd.Title as Designation')) as Array<{
    Id: number; StaffNo: number; FullName: string; OrgUnitId: number | null; DesignationId: number | null; JoinedDate: Date | null;
    BasicSalary: number | null; ProbationStatus: number | null; ProbationExpDate: Date | null; Designation: string | null;
  }>;
  const inScope = emps.filter((e) => !companyId || companyOf(e.OrgUnitId, units)?.Id === companyId);
  if (!inScope.length) return [];

  const [raises, leaves, lastBatches] = await Promise.all([
    // Approved lifecycle changes to basic salary in the last 24 months.
    live(db, 'LifecycleApplicationChanges', 'c').join('LifecycleApplications as a', 'a.Id', 'c.ApplicationId')
      .where({ 'c.FieldName': 'basicSalary', 'a.Status': 2, 'a.IsDeleted': false }).where('a.EffectiveDate', '>=', new Date(now - 730 * DAY))
      .select('a.EmployeeId') as Promise<Array<{ EmployeeId: number }>>,
    live(db, 'Leaves', 'l').join('LeaveTypes as t', 't.Id', 'l.LeaveTypeId').whereIn('l.Status', [1, 2]).where('l.Date', '>=', since90)
      .select('l.EmployeeId', 'l.Date', 'l.LeaveDays', 't.Code', 't.IsShortLeave') as Promise<Array<{ EmployeeId: number; Date: Date; LeaveDays: number; Code: string; IsShortLeave: boolean }>>,
    live(db, 'PayrollBatches').whereIn('Status', [4, 5]).orderByRaw('"Year" * 100 + "Month" desc').select('Id', 'Year', 'Month') as Promise<Array<{ Id: number; Year: number; Month: number }>>,
  ]);
  const months = [...new Set(lastBatches.map((b) => b.Year * 100 + b.Month))].slice(0, 3);
  const recentBatchIds = lastBatches.filter((b) => months.includes(b.Year * 100 + b.Month)).map((b) => b.Id);
  const pay = recentBatchIds.length
    ? ((await live(db, 'PayrollEntries').whereIn('PayrollBatchId', recentBatchIds).select('EmployeeId', 'BasicSalary', 'OvertimePay', 'NoPayDeduction')) as Array<{
      EmployeeId: number; BasicSalary: number; OvertimePay: number; NoPayDeduction: number;
    }>)
    : [];
  const raised = new Set(raises.map((r) => r.EmployeeId));

  // Median basic pay per designation, among active staff.
  const byDesignation = new Map<number, number[]>();
  for (const e of emps) if (e.DesignationId && Number(e.BasicSalary) > 0) (byDesignation.get(e.DesignationId) ?? byDesignation.set(e.DesignationId, []).get(e.DesignationId)!).push(Number(e.BasicSalary));
  const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  return inScope.map((e) => {
    const reasons: string[] = [];
    let score = 0;
    const add = (pts: number, why: string) => { score += pts; reasons.push(why); };
    const years = e.JoinedDate ? (now - new Date(e.JoinedDate).getTime()) / (365.25 * DAY) : null;

    if (years !== null && years < 1) add(20, 'Less than a year of service.');
    else if (years !== null && years < 2) add(10, 'Less than two years of service.');
    if (years !== null && years >= 2 && !raised.has(e.Id)) add(15, 'No salary increase approved in the last 24 months.');

    const peers = e.DesignationId ? byDesignation.get(e.DesignationId) ?? [] : [];
    if (peers.length >= 3 && Number(e.BasicSalary) > 0) {
      const m = median(peers);
      if (Number(e.BasicSalary) < m * 0.85) add(15, `Basic pay is ${Math.round((1 - Number(e.BasicSalary) / m) * 100)}% below the median for ${e.Designation}.`);
    }

    const mine = pay.filter((p) => p.EmployeeId === e.Id);
    const basic = mine.reduce((s, p) => s + Number(p.BasicSalary), 0);
    const ot = mine.reduce((s, p) => s + Number(p.OvertimePay), 0);
    if (mine.length >= 2 && basic > 0 && ot / basic > 0.3) add(15, `Overtime has averaged ${Math.round((ot / basic) * 100)}% of basic pay over the last ${mine.length} payrolls.`);
    if (mine.some((p) => Number(p.NoPayDeduction) > 0) && mine.filter((p) => Number(p.NoPayDeduction) > 0).length >= 2) add(10, 'No-pay deductions in two or more recent payrolls.');

    const lv = leaves.filter((l) => l.EmployeeId === e.Id);
    const unplanned = lv.filter((l) => !l.IsShortLeave && (l.Code === 'CL' || l.Code === 'SL'));
    const days = unplanned.reduce((s, l) => s + Number(l.LeaveDays), 0);
    if (days >= 4) add(10, `${days} days of casual or sick leave in the last 90 days.`);
    const edgeDays = unplanned.filter((l) => [1, 5].includes(new Date(l.Date).getUTCDay()) && Number(l.LeaveDays) <= 1).length;
    if (edgeDays >= 3) add(10, `${edgeDays} single-day leaves on a Monday or Friday in the last 90 days.`);
    const shortLeaves = lv.filter((l) => l.IsShortLeave).length;
    if (shortLeaves >= 4) add(5, `${shortLeaves} short leaves in the last 90 days.`);

    if (e.ProbationStatus === 1 && e.ProbationExpDate && new Date(e.ProbationExpDate).getTime() < now) {
      add(10, 'Probation has ended but the employee has not been confirmed.');
    }

    score = Math.min(100, score);
    const c = companyOf(e.OrgUnitId, units);
    return {
      employeeId: e.Id, staffNo: String(e.StaffNo ?? ''), name: e.FullName, designation: e.Designation, company: c ? units.get(c.Id)?.Name ?? null : null,
      score, level: score >= 50 ? 'High' as const : score >= 25 ? 'Medium' as const : 'Low' as const, reasons,
    };
  }).sort((a, b) => b.score - a.score || a.staffNo.localeCompare(b.staffNo, undefined, { numeric: true }));
}
