import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { BusinessRuleError } from '../../lib/errors.js';
import { loadLabourContext } from '../../lib/labourAct.js';

/**
 * Overtime from attendance punches, by the employee's Labour Act profile:
 * worked hours = last Out − first In of the day, less a one-hour meal interval when more than
 * MEAL_AFTER_HOURS were worked (meal intervals are not working time under the Shop and Office Act);
 * on working days OT = worked − normal hours per day; on Sundays and company holidays every worked hour
 * is OT. Hours are rounded down to the nearest half hour. Only employees paid OT are included, and days
 * that already have approved OT are left as they are.
 */
const MEAL_AFTER_HOURS = 6;
const MEAL_HOURS = 1;

export interface OTProposal {
  employeeId: number;
  date: string;
  inTime: string;
  outTime: string;
  workedHours: number;
  otHours: number;
  dayType: 'Working day' | 'Sunday' | 'Holiday';
  alreadyApproved: boolean;
}

const halfDown = (h: number) => Math.floor(h * 2) / 2;
const iso = (d: Date) => d.toISOString().slice(0, 10);

export async function proposeOT(db: Knex, year: number, month: number, orgUnitId?: number): Promise<OTProposal[]> {
  const from = new Date(Date.UTC(year, month - 1, 1));
  const to = new Date(Date.UTC(year, month, 1));
  const labour = await loadLabourContext(db);

  const empQ = live(db, 'Employees').where({ IsActive: true, PayOT: true }).select('Id', 'OrgUnitId');
  if (orgUnitId) {
    const units = (await live(db, 'OrgUnits').select('Id', 'ParentOrgUnitId')) as Array<{ Id: number; ParentOrgUnitId: number | null }>;
    const tree = [orgUnitId];
    for (let k = 0; k < tree.length; k++) for (const u of units) if (u.ParentOrgUnitId === tree[k]) tree.push(u.Id);
    empQ.whereIn('OrgUnitId', tree);
  }
  const emps = (await empQ) as Array<{ Id: number; OrgUnitId: number | null }>;
  if (!emps.length) return [];
  const ids = emps.map((e) => e.Id);

  const [logs, holidays, specials, approved] = await Promise.all([
    live(db, 'TimeLogs').whereIn('EmployeeId', ids).where('LogDateTime', '>=', from).where('LogDateTime', '<', to)
      .where('IsIgnored', false).select('EmployeeId', 'LogDateTime', 'Direction') as Promise<Array<{ EmployeeId: number; LogDateTime: Date; Direction: string }>>,
    live(db, 'CompanyHolidays').where('Date', '>=', from).where('Date', '<', to).select('Date') as Promise<Array<{ Date: Date }>>,
    live(db, 'SpecialWorkingDays').where('Date', '>=', from).where('Date', '<', to).select('Date') as Promise<Array<{ Date: Date }>>,
    live(db, 'ApprovedOTHours').whereIn('EmployeeId', ids).where('Date', '>=', from).where('Date', '<', to)
      .select('EmployeeId', 'Date') as Promise<Array<{ EmployeeId: number; Date: Date }>>,
  ]);
  const holidaySet = new Set(holidays.map((h) => iso(new Date(h.Date))));
  const specialSet = new Set(specials.map((h) => iso(new Date(h.Date))));
  const approvedSet = new Set(approved.map((a) => `${a.EmployeeId}|${iso(new Date(a.Date))}`));
  const unitOf = new Map(emps.map((e) => [e.Id, e.OrgUnitId]));

  const days = new Map<string, { employeeId: number; date: string; inT?: Date; outT?: Date }>();
  for (const l of logs) {
    const t = new Date(l.LogDateTime);
    const key = `${l.EmployeeId}|${iso(t)}`;
    const g = days.get(key) ?? { employeeId: l.EmployeeId, date: iso(t) };
    const dir = String(l.Direction).toUpperCase();
    if (dir === 'IN' && (!g.inT || t < g.inT)) g.inT = t;
    if (dir === 'OUT' && (!g.outT || t > g.outT)) g.outT = t;
    days.set(key, g);
  }

  const out: OTProposal[] = [];
  for (const [key, g] of days) {
    if (!g.inT || !g.outT || g.outT <= g.inT) continue;
    const rule = labour.ruleOfUnit(unitOf.get(g.employeeId) ?? null);
    if (!rule) throw new BusinessRuleError('No Labour Act rule profile is configured.');
    let worked = (g.outT.getTime() - g.inT.getTime()) / 3_600_000;
    if (worked > MEAL_AFTER_HOURS) worked -= MEAL_HOURS;
    const isSunday = new Date(`${g.date}T00:00:00Z`).getUTCDay() === 0;
    const dayType: OTProposal['dayType'] = specialSet.has(g.date) ? 'Working day' : holidaySet.has(g.date) ? 'Holiday' : isSunday ? 'Sunday' : 'Working day';
    const ot = halfDown(dayType === 'Working day' ? worked - rule.normalHoursPerDay : worked);
    if (ot <= 0) continue;
    out.push({
      employeeId: g.employeeId, date: g.date, inTime: g.inT.toISOString().slice(11, 16), outTime: g.outT.toISOString().slice(11, 16),
      workedHours: Math.round(worked * 100) / 100, otHours: ot, dayType, alreadyApproved: approvedSet.has(key),
    });
  }
  return out.sort((a, b) => a.employeeId - b.employeeId || a.date.localeCompare(b.date));
}
