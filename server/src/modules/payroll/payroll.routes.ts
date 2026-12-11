import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/knex.js';
import { BusinessRuleError, ValidationError } from '../../lib/errors.js';
import { gratuityReport } from './gratuity.js';
import { proposeOT } from './otCalculation.js';

const approveOTSchema = z.object({
  items: z.array(z.object({
    employeeId: z.number().int().positive(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    otHours: z.number().positive().max(24),
  })).max(5000),
});
import { resourceRouter, resourceService } from '../../lib/crud.js';
import { intParam, parse } from '../../lib/http.js';
import { actor, requireRoles } from '../../middleware/auth.js';
import * as r from './payroll.resources.js';
import { payrollService as svc } from './payroll.service.js';

const noPay = resourceService(r.noPayAdjustments);
const writers = requireRoles('Admin', 'HR');

export const payrollRoutes = Router()
  .use('/advance-payments', resourceRouter(r.advancePayments))
  // Gratuity (Payment of Gratuity Act 1983) as of a date, for all employees or one.
  .get('/gratuity', async (req, res) => {
    const asOf = typeof req.query.asOf === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.asOf) ? new Date(`${req.query.asOf}T00:00:00Z`) : new Date();
    const emp = req.query.employeeId ? Number(req.query.employeeId) : undefined;
    res.json(await gratuityReport(db, asOf, emp));
  })
  // OT proposed from time logs; approving writes the selected days as approved OT hours.
  .get('/approved-ot-hours/proposals', async (req, res) => {
    const year = Number(req.query.year), month = Number(req.query.month);
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
      throw new ValidationError(["'year' and 'month' are required."]);
    }
    const unit = req.query.orgUnitId ? Number(req.query.orgUnitId) : undefined;
    const rows = await proposeOT(db, year, month, unit);
    const names = new Map((await db('Employees').whereIn('Id', [...new Set(rows.map((x) => x.employeeId))]).select('Id', 'StaffNo', 'FullName'))
      .map((e: { Id: number; StaffNo: number; FullName: string }) => [e.Id, e]));
    res.json(rows.map((x) => ({ ...x, employeeNo: String(names.get(x.employeeId)?.StaffNo ?? ''), employeeName: names.get(x.employeeId)?.FullName ?? '' })));
  })
  .post('/approved-ot-hours/approve-proposals', writers, async (req, res) => {
    const items = parse(approveOTSchema, req.body).items;
    const by = actor(req);
    let created = 0;
    for (const it of items) {
      const m = { year: Number(it.date.slice(0, 4)), month: Number(it.date.slice(5, 7)) };
      const locked = await db('PayrollBatches').where({ Year: m.year, Month: m.month, IsDeleted: false }).whereIn('Status', [4, 5]).first('Id');
      if (locked) throw new BusinessRuleError(`Payroll for ${it.date.slice(0, 7)} is already approved.`);
      const exists = await db('ApprovedOTHours').where({ EmployeeId: it.employeeId, Date: it.date, IsDeleted: false }).first('Id');
      if (exists) continue;
      await db('ApprovedOTHours').insert({ EmployeeId: it.employeeId, Date: it.date, MaxOTHours: it.otHours, CreatedAt: new Date(), CreatedBy: by, IsDeleted: false });
      created++;
    }
    res.json({ created });
  })
  .use('/approved-ot-hours', resourceRouter(r.approvedOTHours))
  .use('/no-pay-adjustments', resourceRouter(r.noPayAdjustments))
  .get('/approved-no-pay', async (req, res) => {
    // Approved no-pay days per employee and month, taken from the no-pay adjustments.
    const rows = (await noPay.list(req)) as Array<Record<string, unknown>>;
    res.json(rows.map((x) => ({
      id: x.id, employeeId: x.employeeId, employeeNo: x.employeeNo, employeeName: x.employeeName,
      date: `${x.year}-${String(x.month).padStart(2, '0')}-01`, noPayDays: x.numberOfDays,
    })));
  })
  .use('/loans', resourceRouter(r.loans))
  .use('/loan-types', resourceRouter(r.loanTypes))
  .use('/allowances', resourceRouter(r.allowances))
  .use('/deductions', resourceRouter(r.deductions))
  .use('/variable-allowance-entries', resourceRouter(r.variableAllowanceEntries))
  .use('/variable-deduction-entries', resourceRouter(r.variableDeductionEntries))
  .use('/pay-groups', resourceRouter(r.payGroups))
  .use('/salary-grades', resourceRouter(r.salaryGrades))
  .use('/bank-transfer-definitions', resourceRouter(r.bankTransferDefinitions))
  .use('/tax-years', resourceRouter(r.taxYears))
  .get('/salary-batches', async (req, res) => {
    res.json(await svc.listBatches(req));
  })
  .post('/salary-batches/process', writers, async (req, res) => {
    res.json(await svc.processBatch(req.body, actor(req)));
  })
  .post('/salary-batches/:id/approve', writers, async (req, res) => {
    await svc.transition(intParam(req), 'approve', actor(req));
    res.status(204).end();
  })
  .post('/salary-batches/:id/freeze', writers, async (req, res) => {
    await svc.transition(intParam(req), 'freeze', actor(req));
    res.status(204).end();
  })
  .post('/bank-transfer/generate', writers, async (req, res) => {
    const f = await svc.bankTransferFile(req.body);
    res.status(200).type('text/csv; charset=utf-8').attachment(f.fileName).send(f.content);
  });
