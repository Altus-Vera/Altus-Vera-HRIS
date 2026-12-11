import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { companyOf } from '../../lib/labourAct.js';

/**
 * Gratuity under the Payment of Gratuity Act No. 12 of 1983 (Sri Lanka):
 * - payable by employers with 15 or more workmen, on termination of service (resignation, retirement,
 *   death or termination) after at least 5 years of continuous service;
 * - monthly-paid: half a month's last salary (basic) for each completed year of service;
 * - daily-paid: 14 days' wages for each completed year of service.
 * Used for final settlements and for the gratuity liability (provision) of current employees.
 */
export const MIN_YEARS = 5;
export const MIN_WORKMEN = 15;

export interface GratuityRow {
  employeeId: number;
  employeeNo: string;
  employeeName: string;
  company: string;
  joinedDate: string;
  endDate: string;
  completedYears: number;
  monthlySalary: number;
  dailyWage: number | null;
  eligible: boolean;
  reason: string | null;
  amount: number;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Whole years from joining to the end date (anniversary not yet reached does not count). */
export function completedYears(joined: Date, end: Date): number {
  let y = end.getUTCFullYear() - joined.getUTCFullYear();
  const beforeAnniversary = end.getUTCMonth() < joined.getUTCMonth()
    || (end.getUTCMonth() === joined.getUTCMonth() && end.getUTCDate() < joined.getUTCDate());
  if (beforeAnniversary) y -= 1;
  return Math.max(0, y);
}

export function gratuityAmount(years: number, monthlySalary: number, dailyWage: number | null, payAsDailyWage: boolean): number {
  const perYear = payAsDailyWage && dailyWage ? dailyWage * 14 : monthlySalary / 2;
  return Math.round(perYear * years * 100) / 100;
}

/** Gratuity for each employee as of a date (or their resignation date, if earlier). */
export async function gratuityReport(db: Knex, asOf: Date, employeeId?: number): Promise<GratuityRow[]> {
  const q = live(db, 'Employees').select('Id', 'StaffNo', 'FullName', 'OrgUnitId', 'JoinedDate', 'ResignedDate', 'IsResigned', 'IsActive',
    'BasicSalary', 'DailyWage', 'PayAsDailyWage');
  if (employeeId) q.where('Id', employeeId);
  else q.where((w) => w.where('IsActive', true).orWhere('ResignedDate', '>=', new Date(Date.UTC(asOf.getUTCFullYear(), 0, 1))));
  const [emps, units, allActive] = await Promise.all([
    q as Promise<Array<Record<string, unknown>>>,
    live(db, 'OrgUnits').select('Id', 'Name', 'ParentOrgUnitId', 'IsCompany', 'LabourAct', 'LabourActRuleId') as Promise<Array<{
      Id: number; Name: string; ParentOrgUnitId: number | null; IsCompany: boolean; LabourAct: number; LabourActRuleId: number | null;
    }>>,
    live(db, 'Employees').where('IsActive', true).select('OrgUnitId') as Promise<Array<{ OrgUnitId: number | null }>>,
  ]);
  const byId = new Map(units.map((u) => [u.Id, u]));
  const headcount = new Map<number, number>();
  for (const e of allActive) {
    const c = companyOf(e.OrgUnitId, byId);
    if (c) headcount.set(c.Id, (headcount.get(c.Id) ?? 0) + 1);
  }

  return emps.map((e) => {
    const company = companyOf(e.OrgUnitId as number | null, byId);
    const joined = e.JoinedDate ? new Date(e.JoinedDate as Date) : null;
    const resigned = e.ResignedDate ? new Date(e.ResignedDate as Date) : null;
    const end = resigned && resigned < asOf ? resigned : asOf;
    const years = joined ? completedYears(joined, end) : 0;
    const monthly = Number(e.BasicSalary ?? 0);
    const daily = e.DailyWage === null || e.DailyWage === undefined ? null : Number(e.DailyWage);
    const workmen = company ? headcount.get(company.Id) ?? 0 : 0;
    let reason: string | null = null;
    if (!joined) reason = 'Joined date missing';
    else if (years < MIN_YEARS) reason = `Less than ${MIN_YEARS} years of service`;
    else if (workmen < MIN_WORKMEN) reason = `Company has fewer than ${MIN_WORKMEN} workmen`;
    const eligible = reason === null;
    return {
      employeeId: e.Id as number,
      employeeNo: String(e.StaffNo ?? ''),
      employeeName: String(e.FullName ?? ''),
      company: company ? byId.get(company.Id)?.Name ?? '' : '',
      joinedDate: joined ? iso(joined) : '',
      endDate: iso(end),
      completedYears: years,
      monthlySalary: monthly,
      dailyWage: daily,
      eligible,
      reason,
      amount: eligible ? gratuityAmount(years, monthly, daily, !!e.PayAsDailyWage) : 0,
    };
  });
}
