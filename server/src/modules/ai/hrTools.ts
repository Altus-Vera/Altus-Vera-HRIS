import type Anthropic from '@anthropic-ai/sdk';
import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { companyOf } from '../../lib/labourAct.js';
import { attritionRisk } from './attritionRisk.js';

/**
 * Read-only HR data the assistant may look up. Results are kept to what HR needs to answer a
 * question: no NIC, passport, bank, address or contact details are ever returned.
 */
export const HR_TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: 'search_employees',
    description: 'Find employees by name, staff number or designation. Returns up to 20 matches with staff number, name, designation, department, company, status and joined date.',
    input_schema: { type: 'object', properties: { query: { type: 'string', description: 'Name, staff number or designation text.' } }, required: ['query'], additionalProperties: false },
    strict: true,
  },
  {
    name: 'employee_profile',
    description: "One employee's HR profile by staff number: service length, probation, status, designation, supervisor, this year's leave entitlement and leave taken, and gratuity eligibility.",
    input_schema: { type: 'object', properties: { staffNo: { type: 'string' } }, required: ['staffNo'], additionalProperties: false },
    strict: true,
  },
  {
    name: 'probation_due',
    description: 'Employees whose probation ends within the next N days (or has already ended without confirmation).',
    input_schema: { type: 'object', properties: { days: { type: 'integer', description: 'Look-ahead window in days, e.g. 30.' } }, required: ['days'], additionalProperties: false },
    strict: true,
  },
  {
    name: 'leave_on_date',
    description: 'Employees on approved or pending leave on a date (YYYY-MM-DD).',
    input_schema: { type: 'object', properties: { date: { type: 'string', description: 'YYYY-MM-DD' } }, required: ['date'], additionalProperties: false },
    strict: true,
  },
  {
    name: 'headcount',
    description: 'Active headcount by company and by Labour Act, plus joiners and leavers in the current year.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
    strict: true,
  },
  {
    name: 'attrition_risk',
    description: 'Employees most at risk of leaving, with a 0-100 score and the reasons behind it (tenure, pay, raises, overtime, leave patterns, probation).',
    input_schema: { type: 'object', properties: { limit: { type: 'integer', description: 'How many employees to return, e.g. 10.' } }, required: ['limit'], additionalProperties: false },
    strict: true,
  },
  {
    name: 'payroll_summary',
    description: 'Totals of a salary batch month: employees paid, gross, deductions, net, EPF, ETF, APIT and overtime, by company.',
    input_schema: { type: 'object', properties: { year: { type: 'integer' }, month: { type: 'integer' } }, required: ['year', 'month'], additionalProperties: false },
    strict: true,
  },
];

const iso = (d: unknown) => (d ? new Date(d as Date).toISOString().slice(0, 10) : null);
const STATUS = ['', 'Active', 'Probation', 'Suspended', 'Resigned', 'Terminated', 'Retired'];
const PROBATION = ['', 'On probation', 'Confirmed'];

async function units(db: Knex) {
  const rows = (await live(db, 'OrgUnits').select('Id', 'Name', 'ParentOrgUnitId', 'IsCompany', 'LabourAct', 'LabourActRuleId')) as Array<{
    Id: number; Name: string; ParentOrgUnitId: number | null; IsCompany: boolean; LabourAct: number; LabourActRuleId: number | null;
  }>;
  return new Map(rows.map((u) => [u.Id, u]));
}

function employeeBase(db: Knex) {
  return live(db, 'Employees', 'e')
    .leftJoin('Designations as d', 'd.Id', 'e.DesignationId')
    .leftJoin('Departments as dp', 'dp.Id', 'e.DepartmentId')
    .select('e.Id', 'e.StaffNo', 'e.FullName', 'e.OrgUnitId', 'e.Status', 'e.IsActive', 'e.JoinedDate', 'e.ResignedDate', 'e.ProbationStatus',
      'e.ProbationExpDate', 'e.SupervisorId', 'd.Title as Designation', 'dp.Name as Department');
}

export async function runHrTool(db: Knex, name: string, input: Record<string, unknown>): Promise<unknown> {
  const unitMap = await units(db);
  const company = (orgUnitId: number | null) => { const c = companyOf(orgUnitId, unitMap); return c ? unitMap.get(c.Id)?.Name ?? null : null; };
  const brief = (e: Record<string, unknown>) => ({
    staffNo: String(e.StaffNo ?? ''), name: e.FullName, designation: e.Designation ?? null, department: e.Department ?? null,
    company: company(e.OrgUnitId as number | null), status: STATUS[Number(e.Status)] ?? null, active: !!e.IsActive, joined: iso(e.JoinedDate),
  });

  switch (name) {
    case 'search_employees': {
      const q = String(input.query ?? '').trim().slice(0, 100);
      if (!q) return [];
      const rows = await employeeBase(db).where((w) => {
        w.whereILike('e.FullName', `%${q}%`).orWhereILike('d.Title', `%${q}%`);
        if (/^\d+$/.test(q)) w.orWhere('e.StaffNo', Number(q));
      }).limit(20);
      return rows.map(brief);
    }
    case 'employee_profile': {
      const staffNo = Number(input.staffNo);
      if (!Number.isInteger(staffNo)) return { error: 'staffNo must be a number' };
      const e = await employeeBase(db).where('e.StaffNo', staffNo).first();
      if (!e) return { error: `No employee with staff number ${staffNo}` };
      const year = new Date().getUTCFullYear();
      const [ent, taken, sup] = await Promise.all([
        live(db, 'LeaveEntitlements', 'le').join('LeaveTypes as lt', 'lt.Id', 'le.LeaveTypeId').where('le.EmployeeId', e.Id)
          .whereRaw('EXTRACT(YEAR FROM le."StartDate")::int = ?', [year]).select('lt.Name', 'le.DaysEntitled'),
        live(db, 'Leaves', 'l').join('LeaveTypes as lt', 'lt.Id', 'l.LeaveTypeId').where('l.EmployeeId', e.Id).whereIn('l.Status', [1, 2])
          .whereRaw('EXTRACT(YEAR FROM l."Date")::int = ?', [year]).groupBy('lt.Name').select('lt.Name').sum({ days: 'l.LeaveDays' }),
        e.SupervisorId ? live(db, 'Employees').where('Id', e.SupervisorId).first('FullName') : null,
      ]);
      const joined = e.JoinedDate ? new Date(e.JoinedDate) : null;
      const years = joined ? Math.floor((Date.now() - joined.getTime()) / (365.25 * 86_400_000)) : null;
      return {
        ...brief(e), supervisor: sup?.FullName ?? null, completedYears: years,
        probation: PROBATION[Number(e.ProbationStatus)] ?? null, probationEnds: iso(e.ProbationExpDate), resigned: iso(e.ResignedDate),
        gratuityEligible: years !== null && years >= 5,
        leave: (ent as Array<{ Name: string; DaysEntitled: number }>).map((x) => ({
          type: x.Name, entitled: Number(x.DaysEntitled), taken: Number((taken as Array<{ Name: string; days: number }>).find((t) => t.Name === x.Name)?.days ?? 0),
        })),
      };
    }
    case 'probation_due': {
      const days = Math.min(Math.max(Number(input.days) || 30, 1), 365);
      const until = new Date(Date.now() + days * 86_400_000);
      const rows = await employeeBase(db).where('e.IsActive', true).where('e.ProbationStatus', 1).whereNotNull('e.ProbationExpDate')
        .where('e.ProbationExpDate', '<=', until).orderBy('e.ProbationExpDate');
      return rows.map((e: Record<string, any>) => ({ ...brief(e), probationEnds: iso(e.ProbationExpDate), overdue: new Date(e.ProbationExpDate) < new Date() }));
    }
    case 'leave_on_date': {
      const date = String(input.date ?? '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'date must be YYYY-MM-DD' };
      const rows = await live(db, 'Leaves', 'l').join('Employees as e', 'e.Id', 'l.EmployeeId').join('LeaveTypes as lt', 'lt.Id', 'l.LeaveTypeId')
        .where('l.Date', date).whereIn('l.Status', [1, 2]).select('e.StaffNo', 'e.FullName', 'lt.Name as LeaveType', 'l.LeaveDays', 'l.Status');
      return rows.map((r: Record<string, unknown>) => ({
        staffNo: String(r.StaffNo), name: r.FullName, leaveType: r.LeaveType, days: Number(r.LeaveDays), status: Number(r.Status) === 2 ? 'Approved' : 'Pending',
      }));
    }
    case 'headcount': {
      const year = new Date().getUTCFullYear();
      const emps = (await live(db, 'Employees').select('OrgUnitId', 'IsActive', 'JoinedDate', 'ResignedDate')) as Array<{
        OrgUnitId: number | null; IsActive: boolean; JoinedDate: Date | null; ResignedDate: Date | null;
      }>;
      const byCompany: Record<string, { active: number; act: string; joinedThisYear: number; leftThisYear: number }> = {};
      for (const e of emps) {
        const c = companyOf(e.OrgUnitId, unitMap);
        const key = c ? unitMap.get(c.Id)!.Name : 'No company';
        const g = (byCompany[key] ??= { active: 0, act: c ? (c.LabourAct === 2 ? 'Wages Board' : 'Shop and Office') : '-', joinedThisYear: 0, leftThisYear: 0 });
        if (e.IsActive) g.active++;
        if (e.JoinedDate && new Date(e.JoinedDate).getUTCFullYear() === year) g.joinedThisYear++;
        if (e.ResignedDate && new Date(e.ResignedDate).getUTCFullYear() === year) g.leftThisYear++;
      }
      return byCompany;
    }
    case 'attrition_risk': {
      const limit = Math.min(Math.max(Number(input.limit) || 10, 1), 50);
      return (await attritionRisk(db)).filter((r) => r.score > 0).slice(0, limit)
        .map(({ staffNo, name, designation, company, score, level, reasons }) => ({ staffNo, name, designation, company, score, level, reasons }));
    }
    case 'payroll_summary': {
      const year = Number(input.year);
      const month = Number(input.month);
      const rows = (await live(db, 'PayrollEntries', 'pe').join('PayrollBatches as pb', 'pb.Id', 'pe.PayrollBatchId').join('Employees as e', 'e.Id', 'pe.EmployeeId')
        .where({ 'pb.Year': year, 'pb.Month': month, 'pb.IsDeleted': false }).whereNot('pb.Status', 6)
        .select('e.OrgUnitId', 'pb.BatchNumber', 'pb.Status', 'pe.GrossSalary', 'pe.TotalDeductions', 'pe.NetSalary', 'pe.EPFEmployee', 'pe.EPFEmployer', 'pe.ETF', 'pe.IncomeTax', 'pe.OvertimePay')) as Array<Record<string, number>>;
      if (!rows.length) return { message: `No salary batch for ${year}-${String(month).padStart(2, '0')}.` };
      const out: Record<string, Record<string, number>> = {};
      for (const r of rows) {
        const key = company(r.OrgUnitId) ?? 'No company';
        const g = (out[key] ??= { employees: 0, gross: 0, deductions: 0, net: 0, epf: 0, etf: 0, apit: 0, overtime: 0 });
        g.employees++;
        g.gross += Number(r.GrossSalary); g.deductions += Number(r.TotalDeductions); g.net += Number(r.NetSalary);
        g.epf += Number(r.EPFEmployee) + Number(r.EPFEmployer); g.etf += Number(r.ETF); g.apit += Number(r.IncomeTax); g.overtime += Number(r.OvertimePay);
      }
      for (const g of Object.values(out)) for (const k of Object.keys(g)) g[k] = Math.round(g[k] * 100) / 100;
      return { batches: [...new Set(rows.map((r) => r.BatchNumber))], byCompany: out };
    }
    default:
      return { error: `Unknown tool ${name}` };
  }
}
