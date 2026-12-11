import { Router, type Request } from 'express';
import { db } from '../../db/knex.js';
import { currentAccess } from '../../lib/access.js';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { intParam } from '../../lib/http.js';
import { actor } from '../../middleware/auth.js';
import { attendanceService } from '../attendance/attendance.service.js';
import { employeeService } from '../employees/employees.service.js';

/**
 * Employee self-service: the signed-in user's own record, leave and payslips. Every call works on
 * the employee linked to the user account (UserProfiles.AssignedEmployeeId), never on an id sent in.
 */
function me(): number {
  const id = currentAccess()?.employeeId;
  if (!id) throw new BusinessRuleError('Your user account is not linked to an employee record. Ask HR to link it.');
  return id;
}

const year = (req: Request) => { const y = Number(req.query.year); return Number.isInteger(y) && y > 2000 ? y : new Date().getFullYear(); };

export const selfServiceRoutes = Router()
  .get('/profile', async (_req, res) => { res.json(await employeeService.get(me())); })
  .get('/leave-balances', async (req, res) => { res.json(await attendanceService.leaveBalances(me(), year(req))); })
  .get('/leave-types', async (_req, res) => {
    res.json((await attendanceService.listLeaveTypes(true)).map((t) => ({ id: t.id, name: t.name })));
  })
  .get('/leaves', async (req, res) => {
    const y = year(req);
    res.json(await attendanceService.listLeaves(undefined, me(), { from: new Date(Date.UTC(y, 0, 1)), to: new Date(Date.UTC(y, 11, 31)) }));
  })
  .post('/leaves', async (req, res) => {
    res.json(await attendanceService.applyLeave({ ...(req.body ?? {}), employeeId: me() }, actor(req)));
  })
  .post('/leaves/:id/cancel', async (req, res) => {
    const leave = await attendanceService.getLeave(intParam(req));
    if (leave.EmployeeId !== me()) throw new NotFoundError('Leave', intParam(req));
    if (leave.Status !== 1) throw new BusinessRuleError('Only pending leave can be cancelled here. Ask HR to cancel approved leave.');
    await attendanceService.cancelLeave(intParam(req), actor(req));
    res.status(204).end();
  })
  .get('/payslips', async (_req, res) => {
    const rows = await db('PayrollEntries as pe').join('PayrollBatches as pb', 'pb.Id', 'pe.PayrollBatchId')
      .where({ 'pe.EmployeeId': me(), 'pe.IsDeleted': false, 'pb.IsDeleted': false }).whereIn('pb.Status', [4, 5])
      .orderByRaw('pb."Year" * 100 + pb."Month" desc')
      .select('pe.Id', 'pb.Year', 'pb.Month', 'pe.BasicSalary', 'pe.TotalAllowances', 'pe.OvertimePay', 'pe.GrossSalary', 'pe.NoPayDeduction',
        'pe.EPFEmployee', 'pe.EPFEmployer', 'pe.ETF', 'pe.IncomeTax', 'pe.LoanDeduction', 'pe.AdvanceDeduction', 'pe.TotalDeductions', 'pe.NetSalary');
    res.json(rows.map((r: Record<string, number>) => ({
      id: r.Id, year: r.Year, month: r.Month, basic: Number(r.BasicSalary), allowances: Number(r.TotalAllowances), overtime: Number(r.OvertimePay),
      gross: Number(r.GrossSalary), noPay: Number(r.NoPayDeduction), epfEmployee: Number(r.EPFEmployee), epfEmployer: Number(r.EPFEmployer),
      etf: Number(r.ETF), apit: Number(r.IncomeTax), loan: Number(r.LoanDeduction), advance: Number(r.AdvanceDeduction),
      totalDeductions: Number(r.TotalDeductions), net: Number(r.NetSalary),
    })));
  });
