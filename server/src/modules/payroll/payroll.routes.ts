import { Router } from 'express';
import { resourceRouter, resourceService } from '../../lib/crud.js';
import { intParam } from '../../lib/http.js';
import { actor, requireRoles } from '../../middleware/auth.js';
import * as r from './payroll.resources.js';
import { payrollService as svc } from './payroll.service.js';

const noPay = resourceService(r.noPayAdjustments);
const writers = requireRoles('Admin', 'HR');

export const payrollRoutes = Router()
  .use('/advance-payments', resourceRouter(r.advancePayments))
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
