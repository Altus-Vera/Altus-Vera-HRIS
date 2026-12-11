import type { Knex } from 'knex';
import { live, type Row } from '../db/repository.js';
import { SalaryMethod } from './enums.js';

/**
 * Labour Act resolution. The company an employee belongs to (the nearest org unit marked as a
 * company, walking up from the employee's unit) decides the Act — Shop and Office Employees Act
 * or a Wages Board ordinance — and the rule profile used by attendance, payroll and leave.
 */

export interface LabourRule {
  id: number;
  labourAct: number;
  name: string;
  payAsDailyWage: boolean;
  normalHoursPerDay: number;
  normalHoursPerWeek: number;
  monthlyHourDivisor: number;
  noPayDayDivisor: number;
  otMultiplier: number;
  holidayMultiplier: number;
  maxOTHoursPerWeek: number | null;
  annualLeaveDays: number;
  casualLeaveDays: number;
  sickLeaveDays: number;
  proRataFirstYear: boolean;
}

export const toRule = (r: Row): LabourRule => ({
  id: r.Id as number,
  labourAct: r.LabourAct as number,
  name: r.Name as string,
  payAsDailyWage: !!r.PayAsDailyWage,
  normalHoursPerDay: Number(r.NormalHoursPerDay),
  normalHoursPerWeek: Number(r.NormalHoursPerWeek),
  monthlyHourDivisor: Number(r.MonthlyHourDivisor),
  noPayDayDivisor: Number(r.NoPayDayDivisor),
  otMultiplier: Number(r.OTMultiplier),
  holidayMultiplier: Number(r.HolidayMultiplier),
  maxOTHoursPerWeek: r.MaxOTHoursPerWeek === null || r.MaxOTHoursPerWeek === undefined ? null : Number(r.MaxOTHoursPerWeek),
  annualLeaveDays: Number(r.AnnualLeaveDays),
  casualLeaveDays: Number(r.CasualLeaveDays),
  sickLeaveDays: Number(r.SickLeaveDays),
  proRataFirstYear: !!r.ProRataFirstYear,
});

type Unit = { Id: number; ParentOrgUnitId: number | null; IsCompany: boolean; LabourAct: number; LabourActRuleId: number | null };

/** Nearest company at or above the unit; the top-most unit when no company is marked. */
export function companyOf(unitId: number | null, byId: Map<number, Unit>): Unit | undefined {
  let cur = unitId ? byId.get(unitId) : undefined;
  let top = cur;
  const seen = new Set<number>();
  while (cur && !seen.has(cur.Id)) {
    if (cur.IsCompany) return cur;
    seen.add(cur.Id);
    top = cur;
    cur = cur.ParentOrgUnitId ? byId.get(cur.ParentOrgUnitId) : undefined;
  }
  return top;
}

/** Loads org units and active rule profiles once, and resolves the profile for any unit. */
export async function loadLabourContext(db: Knex) {
  const [units, rules] = await Promise.all([
    live(db, 'OrgUnits').select('Id', 'ParentOrgUnitId', 'IsCompany', 'LabourAct', 'LabourActRuleId') as Promise<Unit[]>,
    live(db, 'LabourActRules').select('*') as Promise<Row[]>,
  ]);
  const byId = new Map(units.map((u) => [u.Id, u]));
  const ruleList = rules.map(toRule);
  const ruleById = new Map(ruleList.map((r) => [r.id, r]));
  /** The company's chosen profile, else the general profile of its Act. */
  const ruleForAct = (act: number, ruleId: number | null): LabourRule | undefined =>
    (ruleId ? ruleById.get(ruleId) : undefined) ??
    ruleList.find((r) => r.labourAct === act && !rules.find((x) => x.Id === r.id)?.Trade) ??
    ruleList.find((r) => r.labourAct === act);

  return {
    actOfUnit(unitId: number | null): number {
      return companyOf(unitId, byId)?.LabourAct ?? SalaryMethod.ShopAndOffice;
    },
    ruleOfUnit(unitId: number | null): LabourRule | undefined {
      const c = companyOf(unitId, byId);
      return ruleForAct(c?.LabourAct ?? SalaryMethod.ShopAndOffice, c?.LabourActRuleId ?? null);
    },
  };
}

/**
 * Sets each employee's Act (Employees.SalaryMethod) to their company's. Called after a company's
 * Act changes and after an employee is saved or moved, so the employee field always follows the company.
 */
export async function syncEmployeeActs(db: Knex, employeeIds?: number[]): Promise<number> {
  const ctx = await loadLabourContext(db);
  const q = live(db, 'Employees').select('Id', 'OrgUnitId', 'SalaryMethod');
  if (employeeIds) q.whereIn('Id', employeeIds);
  const emps = (await q) as Array<{ Id: number; OrgUnitId: number | null; SalaryMethod: number }>;
  const byAct = new Map<number, number[]>();
  for (const e of emps) {
    const act = ctx.actOfUnit(e.OrgUnitId);
    if (act !== e.SalaryMethod) byAct.set(act, [...(byAct.get(act) ?? []), e.Id]);
  }
  let changed = 0;
  for (const [act, ids] of byAct) {
    for (let i = 0; i < ids.length; i += 1000) {
      changed += await db('Employees').whereIn('Id', ids.slice(i, i + 1000)).update({ SalaryMethod: act });
    }
  }
  return changed;
}
