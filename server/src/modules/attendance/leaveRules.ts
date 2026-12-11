import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { LeaveStatus } from '../../lib/enums.js';
import { BusinessRuleError } from '../../lib/errors.js';

/**
 * Leave rules applied when leave is applied for, edited or approved (Sri Lankan practice under the
 * Shop and Office Employees Act, configurable through leave types and entitlements):
 * - the employee must be active and already employed on the leave date;
 * - leave cannot fall on a Sunday or a company holiday (incl. Poya days) unless it is a special working day;
 * - one application per employee and day, and at most one full day in total for that day;
 * - leave types with entitlements (annual, casual, sick) need enough remaining balance for the year;
 * - short leave: at most SHORT_LEAVES_PER_MONTH per employee per month.
 */

export const SHORT_LEAVES_PER_MONTH = 2;
/** Leave types counted against yearly entitlements. Maternity, duty and other types are not. */
export const BALANCE_CODES = new Set(['AL', 'CL', 'SL']);

export interface LeaveRequest {
  employeeId: number;
  leaveTypeId: number;
  date: Date;
  leaveDays: number;
  /** Application being edited or approved, excluded from the totals. */
  excludeId?: number;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export async function checkLeave(db: Knex, r: LeaveRequest): Promise<void> {
  const errors: string[] = [];
  const day = iso(r.date);

  const [emp, type] = await Promise.all([
    live(db, 'Employees').where('Id', r.employeeId).first('IsActive', 'IsResigned', 'JoinedDate', 'ResignedDate'),
    live(db, 'LeaveTypes').where('Id', r.leaveTypeId).first('Code', 'Name', 'IsShortLeave', 'IsActive'),
  ]);
  if (!emp) throw new BusinessRuleError('The employee does not exist.');
  if (!type) throw new BusinessRuleError('The leave type does not exist.');
  if (!type.IsActive) errors.push(`Leave type '${type.Name}' is not active.`);
  if (!emp.IsActive || emp.IsResigned) errors.push('Leave cannot be applied for an inactive or resigned employee.');
  if (emp.JoinedDate && day < iso(new Date(emp.JoinedDate))) errors.push('The leave date is before the employee joined.');
  if (emp.ResignedDate && day > iso(new Date(emp.ResignedDate))) errors.push('The leave date is after the employee resigned.');

  if (type.IsShortLeave) {
    if (r.leaveDays > 0.5) errors.push('A short leave cannot be more than half a day.');
  } else if (r.leaveDays !== 0.5 && r.leaveDays !== 1) {
    errors.push('Leave days must be 0.5 (half day) or 1 (full day) for a single date.');
  }

  // Non-working days.
  const [holiday, special] = await Promise.all([
    live(db, 'CompanyHolidays').where('Date', day).first('Description', 'IsPoyaDay'),
    live(db, 'SpecialWorkingDays').where('Date', day).first('Id'),
  ]);
  if (!special) {
    if (r.date.getUTCDay() === 0) errors.push('Leave cannot be taken on a Sunday (weekly holiday).');
    if (holiday) errors.push(`${day} is a holiday (${holiday.Description ?? (holiday.IsPoyaDay ? 'Poya day' : 'company holiday')}); no leave is needed.`);
  }

  // Same day.
  const sameDay = live(db, 'Leaves').where({ EmployeeId: r.employeeId, Date: day }).whereIn('Status', [LeaveStatus.Pending, LeaveStatus.Approved]);
  if (r.excludeId) sameDay.whereNot('Id', r.excludeId);
  const taken = Number((await sameDay.sum({ Days: 'LeaveDays' }).first())?.Days ?? 0);
  if (taken + r.leaveDays > 1) errors.push(`The employee already has ${taken} day(s) of leave on ${day}.`);

  // Short leave quota.
  if (type.IsShortLeave) {
    const first = new Date(Date.UTC(r.date.getUTCFullYear(), r.date.getUTCMonth(), 1));
    const last = new Date(Date.UTC(r.date.getUTCFullYear(), r.date.getUTCMonth() + 1, 0));
    const q = live(db, 'Leaves').where({ EmployeeId: r.employeeId, LeaveTypeId: r.leaveTypeId })
      .whereBetween('Date', [first, last]).whereIn('Status', [LeaveStatus.Pending, LeaveStatus.Approved]);
    if (r.excludeId) q.whereNot('Id', r.excludeId);
    const count = Number((await q.count({ n: '*' }).first())?.n ?? 0);
    if (count >= SHORT_LEAVES_PER_MONTH) errors.push(`Only ${SHORT_LEAVES_PER_MONTH} short leaves are allowed per month.`);
  }

  // Yearly balance.
  if (BALANCE_CODES.has(String(type.Code))) {
    const ent = await live(db, 'LeaveEntitlements').where({ EmployeeId: r.employeeId, LeaveTypeId: r.leaveTypeId })
      .where('StartDate', '<=', day).where('EndDate', '>=', day).sum({ Days: 'DaysEntitled' }).first();
    const entitled = Number(ent?.Days ?? 0);
    const year = r.date.getUTCFullYear();
    const used = live(db, 'Leaves').where({ EmployeeId: r.employeeId, LeaveTypeId: r.leaveTypeId })
      .whereRaw('EXTRACT(YEAR FROM "Date")::int = ?', [year]).whereIn('Status', [LeaveStatus.Pending, LeaveStatus.Approved]);
    if (r.excludeId) used.whereNot('Id', r.excludeId);
    const usedDays = Number((await used.sum({ Days: 'LeaveDays' }).first())?.Days ?? 0);
    if (usedDays + r.leaveDays > entitled) {
      errors.push(`Not enough ${type.Name} balance for ${year}: ${Math.max(0, entitled - usedDays)} day(s) left of ${entitled}.`);
    }
  }

  if (errors.length) throw new BusinessRuleError(errors.join(' '));
}

/**
 * Leave earned for a year under the Shop and Office Employees Act:
 * - Annual leave is earned in the year after joining: joined Jan–Mar 14, Apr–Jun 10, Jul–Sep 7, Oct–Dec 4 days;
 *   none in the year of joining; the full entitlement from the second year after joining.
 * - Casual leave in the year of joining: one day for every two completed months; full entitlement after that.
 * - Sick leave (when the profile grants it): pro-rata by remaining months in the year of joining.
 * Values scale with the profile's yearly days (the table above is for 14 annual days).
 */
export function earnedLeave(full: { annual: number; casual: number; sick: number }, joined: Date | null, year: number, proRata: boolean) {
  if (!joined || !proRata) return { annual: full.annual, casual: full.casual, sick: full.sick };
  const jy = joined.getUTCFullYear();
  const jm = joined.getUTCMonth(); // 0–11
  if (jy > year) return { annual: 0, casual: 0, sick: 0 };
  const half = (n: number) => Math.round(n * 2) / 2;
  let annual = full.annual;
  if (jy === year) annual = 0;
  else if (jy === year - 1) annual = half((full.annual * [14, 10, 7, 4][Math.floor(jm / 3)]) / 14);
  const monthsLeft = 12 - jm - (joined.getUTCDate() > 1 ? 1 : 0); // completed months from joining to year end
  const casual = jy === year ? Math.min(full.casual, Math.floor(monthsLeft / 2) * (full.casual / 7)) : full.casual;
  const sick = jy === year ? half((full.sick * (12 - jm)) / 12) : full.sick;
  return { annual, casual: half(casual), sick };
}
