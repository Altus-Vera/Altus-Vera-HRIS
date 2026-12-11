import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/knex.js';
import { BusinessRuleError, ValidationError } from '../../lib/errors.js';
import { costPlan, costPlanSchema } from './costPlanner.js';
import { gratuityReport } from './gratuity.js';
import { batchAnomalies } from './payrollAnomalies.js';
import { apitCertificates, complianceCalendar, epfReturn, etfHalfYear, etfReturn, toCsv } from './statutory.js';
import { proposeOT } from './otCalculation.js';
import { assertMonthOpen } from './payroll.resources.js';

const approveOTSchema = z.object({
  items: z.array(z.object({
    employeeId: z.number().int().positive(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    otHours: z.number().positive().max(24),
  })).max(5000),
});
import { resourceRouter, resourceService } from '../../lib/crud.js';
import { intParam, parse } from '../../lib/http.js';
import { actor } from '../../middleware/auth.js';
import * as r from './payroll.resources.js';
import { payrollService as svc } from './payroll.service.js';

const noPay = resourceService(r.noPayAdjustments);

export const payrollRoutes = Router()
  .use('/advance-payments', resourceRouter(r.advancePayments))
  // Statutory returns from approved payroll: EPF C-Form, ETF monthly and half-yearly (R4), APIT T-10.
  .get('/statutory/:kind', async (req, res) => {
    const n = (k: string) => { const v = Number(req.query[k]); return Number.isInteger(v) && v > 0 ? v : undefined; };
    const year = n('year');
    const companyId = n('companyId');
    if (!year) throw new ValidationError(["'year' is required."]);
    const month = n('month');
    const kind = String(req.params.kind);
    let data: { lines: Array<Record<string, unknown>> };
    let headers: Array<[string, string]>;
    const who: Array<[string, string]> = [['staffNo', 'Staff No'], ['name', 'Name'], ['nic', 'NIC'], ['memberNo', 'EPF Member No']];
    if (kind === 'epf' || kind === 'etf') {
      if (!month || month > 12) throw new ValidationError(["'month' is required."]);
      data = kind === 'epf' ? await epfReturn(db, year, month, companyId) : await etfReturn(db, year, month, companyId);
      headers = kind === 'epf'
        ? [...who, ['totalEarnings', 'Total Earnings'], ['employeeContribution', 'Employee 8%'], ['employerContribution', 'Employer 12%'], ['totalContribution', 'Total']]
        : [...who, ['totalEarnings', 'Total Earnings'], ['contribution', 'ETF 3%']];
    } else if (kind === 'etf-r4') {
      const half = n('half');
      if (half !== 1 && half !== 2) throw new ValidationError(["'half' must be 1 or 2."]);
      data = await etfHalfYear(db, year, half, companyId);
      headers = [...who, ['months', 'Months'], ['contribution', 'ETF Contribution']];
    } else if (kind === 'apit') {
      data = await apitCertificates(db, year, companyId);
      headers = [...who.slice(0, 3), ['tin', 'TIN'], ['months', 'Months'], ['employmentIncome', 'Employment Income'], ['taxDeducted', 'APIT Deducted']];
    } else if (kind === 'calendar') {
      if (!month || month > 12) throw new ValidationError(["'month' is required."]);
      res.json(await complianceCalendar(db, year, month));
      return;
    } else {
      throw new ValidationError(['Unknown return. Use epf, etf, etf-r4, apit or calendar.']);
    }
    if (req.query.format === 'csv') {
      res.type('text/csv').attachment(`${kind}-${year}${month ? `-${String(month).padStart(2, '0')}` : ''}.csv`).send(toCsv(headers, data.lines));
      return;
    }
    res.json(data);
  })
  // What-if salary increments: annual employer cost and gratuity liability, before and after.
  .post('/cost-planner', async (req, res) => {
    res.json(await costPlan(db, parse(costPlanSchema, req.body)));
  })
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
  .post('/approved-ot-hours/approve-proposals', async (req, res) => {
    const items = parse(approveOTSchema, req.body).items;
    const by = actor(req);
    let created = 0;
    for (const it of items) {
      const m = { year: Number(it.date.slice(0, 4)), month: Number(it.date.slice(5, 7)) };
      await assertMonthOpen(db, it.employeeId, m.year, m.month);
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
  .post('/salary-batches/process', async (req, res) => {
    res.json(await svc.processBatch(req.body, actor(req)));
  })
  // Pre-approval checks; critical findings must be acknowledged to approve.
  .get('/salary-batches/:id/anomalies', async (req, res) => {
    res.json(await batchAnomalies(db, intParam(req)));
  })
  .post('/salary-batches/:id/approve', async (req, res) => {
    const id = intParam(req);
    const { counts } = await batchAnomalies(db, id);
    if (counts.critical > 0 && req.body?.acknowledgeCritical !== true) {
      throw new BusinessRuleError(`This batch has ${counts.critical} critical payroll issue(s). Review them, then approve with acknowledgement.`);
    }
    await svc.transition(id, 'approve', actor(req));
    res.status(204).end();
  })
  .post('/salary-batches/:id/freeze', async (req, res) => {
    await svc.transition(intParam(req), 'freeze', actor(req));
    res.status(204).end();
  })
  .post('/bank-transfer/generate', async (req, res) => {
    const f = await svc.bankTransferFile(req.body);
    res.status(200).type('text/csv; charset=utf-8').attachment(f.fileName).send(f.content);
  });
