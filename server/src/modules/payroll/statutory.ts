import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { companyOf } from '../../lib/labourAct.js';
import { EPF_EMPLOYEE } from './payCalculation.js';

/**
 * Sri Lankan statutory returns built from approved (or paid) payroll:
 * - EPF monthly return (C-Form): member's earnings and 8% + 12% contributions;
 * - ETF monthly return: 3% employer contribution; and the half-yearly ETF summary (R4) per member;
 * - APIT: per-employee annual certificate (T-10) for a year of assessment (1 April – 31 March).
 * Plus the compliance calendar of payment and filing deadlines.
 */
const LOCKED = [4, 5]; // Approved, Paid
const r2 = (n: number) => Math.round(n * 100) / 100;

interface EntryRow {
  EmployeeId: number; Year: number; Month: number; GrossSalary: number; NoPayDeduction: number;
  EPFEmployee: number; EPFEmployer: number; ETF: number; IncomeTax: number;
  StaffNo: number; FullName: string; NameWithInitials: string; NICNo: string | null; EPFNo: string | null; TINNo: string | null; OrgUnitId: number | null;
}

async function entries(db: Knex, from: { year: number; month: number }, to: { year: number; month: number }, companyId?: number): Promise<EntryRow[]> {
  const rows = (await live(db, 'PayrollEntries', 'pe')
    .join('PayrollBatches as pb', 'pb.Id', 'pe.PayrollBatchId')
    .join('Employees as e', 'e.Id', 'pe.EmployeeId')
    .where('pb.IsDeleted', false).whereIn('pb.Status', LOCKED)
    .whereRaw('(pb."Year" * 100 + pb."Month") between ? and ?', [from.year * 100 + from.month, to.year * 100 + to.month])
    .select('pe.EmployeeId', 'pb.Year', 'pb.Month', 'pe.GrossSalary', 'pe.NoPayDeduction', 'pe.EPFEmployee', 'pe.EPFEmployer', 'pe.ETF', 'pe.IncomeTax',
      'e.StaffNo', 'e.FullName', 'e.NameWithInitials', 'e.NICNo', 'e.EPFNo', 'e.TINNo', 'e.OrgUnitId')) as EntryRow[];
  if (!companyId) return rows;
  const units = new Map(((await live(db, 'OrgUnits').select('Id', 'ParentOrgUnitId', 'IsCompany', 'LabourAct', 'LabourActRuleId')) as Array<{
    Id: number; ParentOrgUnitId: number | null; IsCompany: boolean; LabourAct: number; LabourActRuleId: number | null;
  }>).map((u) => [u.Id, u]));
  return rows.filter((x) => companyOf(x.OrgUnitId, units)?.Id === companyId);
}

const member = (x: EntryRow) => ({
  employeeId: x.EmployeeId, staffNo: String(x.StaffNo ?? ''), name: x.NameWithInitials || x.FullName, nic: x.NICNo ?? '', memberNo: x.EPFNo ?? '',
});

/** Sums rows per employee. */
function perEmployee<T extends Record<string, number>>(rows: EntryRow[], pick: (x: EntryRow) => T) {
  const map = new Map<number, { row: EntryRow; totals: T; months: Set<number> }>();
  for (const x of rows) {
    const v = pick(x);
    const g = map.get(x.EmployeeId);
    if (!g) { map.set(x.EmployeeId, { row: x, totals: { ...v }, months: new Set([x.Year * 100 + x.Month]) }); continue; }
    for (const k of Object.keys(v)) (g.totals as Record<string, number>)[k] += v[k];
    g.months.add(x.Year * 100 + x.Month);
  }
  return [...map.values()].sort((a, b) => Number(a.row.StaffNo) - Number(b.row.StaffNo));
}

/** EPF monthly return (C-Form). Earnings = contribution base (basic less no-pay plus EPF-liable allowances). */
export async function epfReturn(db: Knex, year: number, month: number, companyId?: number) {
  const rows = (await entries(db, { year, month }, { year, month }, companyId)).filter((x) => Number(x.EPFEmployee) > 0);
  const lines = perEmployee(rows, (x) => ({ earnings: Number(x.EPFEmployee) / EPF_EMPLOYEE, employee: Number(x.EPFEmployee), employer: Number(x.EPFEmployer) }))
    .map(({ row, totals }) => ({
      ...member(row), totalEarnings: r2(totals.earnings), employeeContribution: r2(totals.employee), employerContribution: r2(totals.employer),
      totalContribution: r2(totals.employee + totals.employer), missing: missingIds(row, ['nic', 'memberNo']),
    }));
  return { year, month, lines, totals: sumLines(lines, ['totalEarnings', 'employeeContribution', 'employerContribution', 'totalContribution']) };
}

/** ETF monthly return: 3% of the same earnings, paid by the employer. */
export async function etfReturn(db: Knex, year: number, month: number, companyId?: number) {
  const rows = (await entries(db, { year, month }, { year, month }, companyId)).filter((x) => Number(x.ETF) > 0);
  const lines = perEmployee(rows, (x) => ({ earnings: Number(x.EPFEmployee) > 0 ? Number(x.EPFEmployee) / EPF_EMPLOYEE : Number(x.ETF) / 0.03, etf: Number(x.ETF) }))
    .map(({ row, totals }) => ({ ...member(row), totalEarnings: r2(totals.earnings), contribution: r2(totals.etf), missing: missingIds(row, ['nic', 'memberNo']) }));
  return { year, month, lines, totals: sumLines(lines, ['totalEarnings', 'contribution']) };
}

/** Half-yearly ETF summary (R4): January–June (half 1) or July–December (half 2), per member. */
export async function etfHalfYear(db: Knex, year: number, half: 1 | 2, companyId?: number) {
  const from = { year, month: half === 1 ? 1 : 7 };
  const to = { year, month: half === 1 ? 6 : 12 };
  const rows = (await entries(db, from, to, companyId)).filter((x) => Number(x.ETF) > 0);
  const lines = perEmployee(rows, (x) => ({ etf: Number(x.ETF) }))
    .map(({ row, totals, months }) => ({ ...member(row), months: months.size, contribution: r2(totals.etf), missing: missingIds(row, ['nic', 'memberNo']) }));
  return { year, half, lines, totals: sumLines(lines, ['contribution']) };
}

/** APIT T-10 certificates for a year of assessment starting 1 April of `startYear`. */
export async function apitCertificates(db: Knex, startYear: number, companyId?: number) {
  const rows = await entries(db, { year: startYear, month: 4 }, { year: startYear + 1, month: 3 }, companyId);
  const lines = perEmployee(rows, (x) => ({ income: Number(x.GrossSalary) - Number(x.NoPayDeduction), tax: Number(x.IncomeTax) }))
    .map(({ row, totals, months }) => ({
      ...member(row), tin: row.TINNo ?? '', months: months.size, employmentIncome: r2(totals.income), taxDeducted: r2(totals.tax),
      missing: missingIds(row, ['nic']),
    }));
  return { yearOfAssessment: `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')}`, lines, totals: sumLines(lines, ['employmentIncome', 'taxDeducted']) };
}

function missingIds(row: EntryRow, need: Array<'nic' | 'memberNo'>): string[] {
  const out: string[] = [];
  if (need.includes('nic') && !row.NICNo) out.push('NIC');
  if (need.includes('memberNo') && !row.EPFNo) out.push('EPF member no');
  return out;
}

function sumLines<L extends Record<string, unknown>>(lines: L[], keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, r2(lines.reduce((s, l) => s + Number(l[k] ?? 0), 0))]));
}

/**
 * Deadlines for a month's payroll (Sri Lanka): EPF and ETF contributions by the last day of the
 * following month; APIT deducted in the month remitted by the 15th of the following month; the ETF
 * half-yearly return (R4) after June and December; T-10 certificates and the annual APIT declaration
 * by 30 April after the year of assessment ends on 31 March.
 */
export async function complianceCalendar(db: Knex, year: number, month: number) {
  const nextY = month === 12 ? year + 1 : year;
  const nextM = month === 12 ? 1 : month + 1;
  const lastOfNext = new Date(Date.UTC(nextY, nextM, 0)).toISOString().slice(0, 10);
  const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
  const batches = (await live(db, 'PayrollBatches').where({ Year: year, Month: month }).whereNot('Status', 6).select('Status')) as Array<{ Status: number }>;
  const approved = batches.length > 0 && batches.every((b) => LOCKED.includes(b.Status));
  const items = [
    { key: 'payroll', title: `Approve ${year}-${String(month).padStart(2, '0')} payroll`, due: iso(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate()), done: approved },
    { key: 'apit', title: 'Remit APIT deducted to the Inland Revenue Department', due: iso(nextY, nextM, 15), done: false },
    { key: 'epf', title: 'Pay EPF contributions and submit the C-Form', due: lastOfNext, done: false },
    { key: 'etf', title: 'Pay ETF contributions', due: lastOfNext, done: false },
  ];
  if (month === 6 || month === 12) items.push({ key: 'etf-r4', title: `Submit the ETF half-yearly return (R4) for ${month === 6 ? 'January–June' : 'July–December'}`, due: lastOfNext, done: false });
  if (month === 3) items.push({ key: 't10', title: `Issue T-10 certificates and file the APIT annual declaration for ${year - 1}/${String(year % 100).padStart(2, '0')}`, due: iso(year, 4, 30), done: false });
  const today = new Date().toISOString().slice(0, 10);
  return items.map((i) => ({ ...i, status: i.done ? 'Done' : i.due < today ? 'Overdue' : 'Due' }));
}

/** CSV with a header row, quoting values that need it. */
export function toCsv(headers: Array<[string, string]>, rows: Array<Record<string, unknown>>): string {
  const q = (v: unknown) => { const s = Array.isArray(v) ? v.join('; ') : String(v ?? ''); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [headers.map((h) => q(h[1])).join(','), ...rows.map((r) => headers.map((h) => q(r[h[0]])).join(','))].join('\r\n');
}
