import type { Request } from 'express';
import { PayrollStatus } from '../../lib/enums.js';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { fmtDateTime } from '../../lib/format.js';
import { parse, strQuery } from '../../lib/http.js';
import { db } from '../../db/knex.js';
import { loadLabourContext } from '../../lib/labourAct.js';
import { deactivateResigned } from '../lifecycle/lifecycleChanges.js';
import { calculateEarnings, EPF_EMPLOYEE, EPF_EMPLOYER, ETF_RATE, monthlyAPIT } from './payCalculation.js';
import { payrollRepository as repo } from './payroll.repository.js';
import { bankTransferFileSchema, processBatchSchema } from './payroll.schemas.js';

const STATUS_NAMES: Record<number, string> = { 1: 'Draft', 2: 'Processing', 3: 'Processed', 4: 'Approved', 5: 'Frozen', 6: 'Cancelled' };
const round2 = (n: number) => Math.round(n * 100) / 100;



const periodKey = (v?: string) => (v && /^\d{4}-\d{2}/.test(v) ? Number(v.slice(0, 4)) * 100 + Number(v.slice(5, 7)) : undefined);

/** Monthly instalment (principal + interest) of a loan for a period, or 0 outside its schedule. */
export function loanInstalment(
  loan: { Amount: unknown; NoOfInstallments: unknown; InterestRate: unknown; InterestType: unknown; FirstInstallmentYear: unknown; FirstInstallmentMonth: unknown },
  year: number,
  month: number,
): number {
  const n = Number(loan.NoOfInstallments);
  const index = (year * 12 + month) - (Number(loan.FirstInstallmentYear) * 12 + Number(loan.FirstInstallmentMonth));
  if (index < 0 || index >= n) return 0;
  const amount = Number(loan.Amount);
  const rate = Number(loan.InterestRate) / 100;
  const principal = amount / n;
  const interest = String(loan.InterestType).toLowerCase() === 'reducing'
    ? (amount - principal * index) * rate / 12
    : amount * rate / 12;
  return round2(principal + interest);
}

export const payrollService = {
  async listBatches(req: Request) {
    const num = (k: string) => { const v = Number(strQuery(req, k)); return Number.isInteger(v) && v > 0 ? v : undefined; };
    const rows = await repo.batches({
      fromKey: periodKey(strQuery(req, 'from')), toKey: periodKey(strQuery(req, 'to')), companyId: num('companyId'), payGroupId: num('payGroupId'),
    });
    return rows.map((r) => ({
      id: r.Id, batchNo: r.BatchNumber, processedDate: fmtDateTime((r.ProcessedAt ?? r.CreatedAt) as Date), processedBy: r.ProcessedByUserId ?? r.CreatedBy,
      year: r.Year, month: r.Month, company: r.CompanyName ?? 'All', department: null, subDepartment: null, payGroup: r.PayGroupName ?? null, employee: null,
      status: STATUS_NAMES[r.Status as number] ?? String(r.Status),
    }));
  },

  /** Calculates pay for every active employee in scope and stores a processed batch. */
  async processBatch(body: unknown, by: string): Promise<number> {
    const i = parse(processBatchSchema, body);
    // Resignations whose effective date has passed leave the payroll.
    await deactivateResigned(db);
    let companyId = i.companyId ?? undefined;
    if (companyId) {
      const unit = await repo.orgUnit(companyId);
      if (!unit?.IsCompany) throw new BusinessRuleError('The selected org unit is not a company.');
    }
    if (i.payGroupId) {
      const pg = await repo.payGroup(i.payGroupId);
      if (!pg) throw new NotFoundError('PayGroup', i.payGroupId);
      if (companyId && pg.CompanyId !== companyId) throw new BusinessRuleError('The pay group belongs to another company.');
      companyId = pg.CompanyId as number;
    }
    const scope = companyId ? await repo.orgUnitSubtree(companyId) : undefined;
    const periodStart = new Date(Date.UTC(i.year, i.month - 1, 1));
    const periodLast = new Date(Date.UTC(i.year, i.month, 0));
    const [emps, allowances, deductions, noPay, loans, epfAllowances, approvedOT, holidays, labour] = await Promise.all([
      repo.activeEmployees(scope, i.payGroupId ?? undefined),
      repo.sumByEmployee('VariableAllowanceEntries', i.year, i.month),
      repo.sumByEmployee('VariableDeductionEntries', i.year, i.month),
      repo.noPayDays(i.year, i.month),
      repo.activeLoans(),
      repo.epfAllowances(i.year, i.month),
      repo.approvedOT(periodStart, periodLast),
      repo.holidayDates(periodStart, periodLast),
      loadLabourContext(db),
    ]);
    if (!emps.length) throw new BusinessRuleError('There are no active employees in the selected scope.');
    // Batches may be run per company or pay group, but an employee is paid only once a month.
    const period = `${i.year}-${String(i.month).padStart(2, '0')}`;
    const paid = await repo.paidInMonth(i.year, i.month, emps.map((e) => e.Id as number));
    if (paid.length) {
      const batches = [...new Set(paid.map((p) => p.BatchNumber))].join(', ');
      throw new BusinessRuleError(`${paid.length} employee(s) in this scope are already in the ${period} payroll (${batches}). Cancel that batch or choose another company or pay group.`);
    }
    const advances = await repo.openAdvances(periodLast);

    // e.g. PB-209605-ALL-1, PB-209605-C12-1, PB-209605-C12G3-2 (a scope can be re-run after cancelling); max 20 chars.
    const prefix = `PB-${i.year}${String(i.month).padStart(2, '0')}-${companyId ? `C${companyId}${i.payGroupId ? `G${i.payGroupId}` : ''}` : 'ALL'}-`;
    const batchNumber = `${prefix}${(await repo.countBatchNumbers(prefix)) + 1}`;

    return repo.transaction(async (trx) => {
      const entries = [];
      let totalGross = 0;
      let totalDeductions = 0;
      let totalNet = 0;
      for (const e of emps) {
        const id = e.Id as number;
        const rule = labour.ruleOfUnit(e.OrgUnitId as number | null);
        if (!rule) throw new BusinessRuleError('No Labour Act rule profile is configured. Add one under Organization → Labour Act Rules.');
        const pay = calculateEarnings({
          basicSalary: Number(e.BasicSalary ?? 0), payAsDailyWage: !!e.PayAsDailyWage, dailyWage: e.DailyWage === null ? null : Number(e.DailyWage),
          payOT: !!e.PayOT, holidayOT: !!e.HolidayOT, customOTRate: !!e.CustomOTRate,
          otRate1: e.OTRate1 === null ? null : Number(e.OTRate1), otRate2: e.OTRate2 === null ? null : Number(e.OTRate2),
        }, rule, noPay.get(id) ?? 0, approvedOT.get(id) ?? [], holidays);
        const basic = pay.basicEarnings;
        const allowance = allowances.get(id) ?? 0;
        const gross = round2(basic + allowance + pay.overtimePay);
        const noPayDeduction = pay.noPayDeduction;
        // EPF/ETF on earnings liable for EPF (basic less no-pay, plus EPF-liable allowances); OT is excluded.
        const epfBase = Math.max(0, basic - noPayDeduction + (epfAllowances.get(id) ?? 0));
        const epfEmployee = e.EPF ? round2(epfBase * EPF_EMPLOYEE) : 0;
        const epfEmployer = e.EPF ? round2(epfBase * EPF_EMPLOYER) : 0;
        const etf = e.ETF ? round2(epfBase * ETF_RATE) : 0;
        // APIT on taxable employment income for the month (gross less no-pay) for employees liable to it.
        const tax = e.Payee ? monthlyAPIT(gross - noPayDeduction) : 0;
        const loanDeduction = round2(loans.filter((l) => l.EmployeeId === id).reduce((sum, l) => sum + loanInstalment(l as never, i.year, i.month), 0));
        let advanceDeduction = 0;
        for (const a of advances.filter((x) => x.EmployeeId === id)) {
          const outstanding = Number(a.Amount) - Number(a.Deducted);
          advanceDeduction += outstanding;
          await repo.markAdvanceDeducted(trx, a.Id as number, Number(a.Amount), by);
        }
        advanceDeduction = round2(advanceDeduction);
        const other = deductions.get(id) ?? 0;
        const totalDed = round2(epfEmployee + tax + noPayDeduction + loanDeduction + advanceDeduction + other);
        const net = round2(gross - totalDed);
        totalGross += gross;
        totalDeductions += totalDed;
        totalNet += net;
        entries.push({
          EmployeeId: id, BasicSalary: basic, TotalAllowances: allowance, GrossSalary: gross, TotalDeductions: totalDed, NetSalary: net,
          EPFEmployee: epfEmployee, EPFEmployer: epfEmployer, ETF: etf, IncomeTax: tax, OvertimePay: pay.overtimePay, NoPayDeduction: noPayDeduction,
          LoanDeduction: loanDeduction, AdvanceDeduction: advanceDeduction,
        });
      }
      const batchId = await repo.createBatch(trx, {
        BatchNumber: batchNumber,
        CompanyId: companyId ?? null, PayGroupId: i.payGroupId ?? null, Year: i.year, Month: i.month, Status: PayrollStatus.Processed,
        ProcessedAt: new Date(), ProcessedByUserId: by, TotalGross: round2(totalGross), TotalDeductions: round2(totalDeductions), TotalNet: round2(totalNet),
      }, by);
      await repo.insertEntries(trx, entries.map((x) => ({ ...x, PayrollBatchId: batchId })), by);
      return batchId;
    });
  },

  async transition(id: number, to: 'approve' | 'freeze', by: string): Promise<void> {
    const batch = await repo.batch(id);
    if (!batch) throw new NotFoundError('PayrollBatch', id);
    const [from, next, label] = to === 'approve'
      ? [PayrollStatus.Processed, PayrollStatus.Approved, 'Only processed batches can be approved.']
      : [PayrollStatus.Approved, PayrollStatus.Paid, 'Only approved batches can be frozen.'];
    if (batch.Status !== from) throw new BusinessRuleError(label);
    await repo.setStatus(id, next, by);
  },

  /** Bank transfer file (CSV) of net pay for bank-paid employees in the chosen batches. */
  async bankTransferFile(body: unknown): Promise<{ fileName: string; content: string }> {
    const i = parse(bankTransferFileSchema, body);
    let ids = i.batchIds;
    if (!ids.length) {
      const key = i.year * 100 + i.month;
      ids = (await repo.batches({ fromKey: key, toKey: key })).map((b) => b.Id as number);
    }
    const lines = ids.length ? await repo.transferLines(ids) : [];
    const seen = new Set<unknown>();
    const esc = (v: unknown) => {
      const t = v === null || v === undefined ? '' : String(v);
      return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
    const out = ['Staff No,Name,Bank,Branch,Account No,Amount'];
    for (const l of lines) {
      if (seen.has(l.StaffNo)) continue;
      seen.add(l.StaffNo);
      out.push([l.StaffNo, l.NameWithInitials, l.Bank, l.Branch, l.AccountNo, Number(l.NetSalary).toFixed(2)].map(esc).join(','));
    }
    const type = i.transferType.replace(/[^A-Za-z0-9_-]/g, '') || 'Transfer';
    return { fileName: `BankTransfer_${type}_${i.year}${String(i.month).padStart(2, '0')}.csv`, content: `${out.join('\r\n')}\r\n` };
  },
};

