import type { Request } from 'express';
import type { Knex } from 'knex';
import type { z } from 'zod';
import { leftJoinLive, type Row } from '../../db/repository.js';
import type { ResourceDef } from '../../lib/crud.js';
import { kids } from '../../lib/crud.js';
import { BusinessRuleError, ValidationError } from '../../lib/errors.js';
import { fmtDate, parseDateOnly } from '../../lib/format.js';
import { strQuery } from '../../lib/http.js';
import { employeeDto, nameOnly, withEmployee } from '../../lib/joins.js';
import * as s from './payroll.schemas.js';

const num = (v: unknown) => Number(v ?? 0);
const d = (v: string | null | undefined) => (v ? parseDateOnly(v) : null);

/** `from`/`to` (yyyy-MM-dd) query filters on a date column. */
const dateRange = (col: string) => (q: Knex.QueryBuilder, req: Request, a: string) => {
  const from = strQuery(req, 'from');
  const to = strQuery(req, 'to');
  if (from) q.where(`${a}.${col}`, '>=', from.slice(0, 10));
  if (to) q.where(`${a}.${col}`, '<=', to.slice(0, 10));
};

/** `from`/`to` filters on Year/Month columns, compared as yyyyMM. */
const periodRange = (q: Knex.QueryBuilder, req: Request, a: string) => {
  const key = (v?: string) => (v && /^\d{4}-\d{2}/.test(v) ? Number(v.slice(0, 4)) * 100 + Number(v.slice(5, 7)) : undefined);
  const from = key(strQuery(req, 'from'));
  const to = key(strQuery(req, 'to'));
  if (from) q.whereRaw(`(${a}.[Year] * 100 + ${a}.[Month]) >= ?`, [from]);
  if (to) q.whereRaw(`(${a}.[Year] * 100 + ${a}.[Month]) <= ?`, [to]);
};

const employeeSelect = (q: Knex.QueryBuilder, a: string) => withEmployee(q, a).select(`${a}.*`);

export const loanTypes: ResourceDef<z.infer<typeof s.nameSchema>> = nameOnly('LoanType', 'LoanTypes', s.nameSchema);
export const salaryGrades: ResourceDef<z.infer<typeof s.nameSchema>> = nameOnly('SalaryGrade', 'SalaryGrades', s.nameSchema);

/** Pay inputs cannot change once the month's salary batch is approved or frozen. */
/** Once an employee's payroll for a month is approved, their inputs for that month cannot change. */
export async function assertMonthOpen(db: Knex, employeeId: number, year: number, month: number): Promise<void> {
  const locked = await db('PayrollEntries as pe').join('PayrollBatches as pb', 'pb.Id', 'pe.PayrollBatchId')
    .where({ 'pe.EmployeeId': employeeId, 'pe.IsDeleted': false, 'pb.Year': year, 'pb.Month': month, 'pb.IsDeleted': false })
    .whereIn('pb.Status', [4, 5]).first('pb.BatchNumber');
  if (locked) throw new BusinessRuleError(`Payroll for ${year}-${String(month).padStart(2, '0')} is approved (${locked.BatchNumber}); this employee's inputs can no longer change.`);
}
const monthOf = (date: string) => ({ year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) });

export const advancePayments: ResourceDef<z.infer<typeof s.advancePaymentSchema>> = {
  entity: 'AdvancePayment',
  table: 'AdvancePayments',
  schema: s.advancePaymentSchema,
  select: employeeSelect,
  filter: dateRange('Date'),
  orderBy: [['t.Date', 'desc']],
  toRow: (i) => ({ EmployeeId: i.employeeId, Date: d(i.date), Amount: i.amount, Remarks: i.remarks ?? null }),
  toDto: (r: Row) => ({ id: r.Id, ...employeeDto(r), date: fmtDate(r.Date as Date), amount: num(r.Amount), deducted: num(r.Deducted), remarks: r.Remarks }),
};

export const approvedOTHours: ResourceDef<z.infer<typeof s.approvedOTHourSchema>> = {
  entity: 'ApprovedOTHour',
  table: 'ApprovedOTHours',
  schema: s.approvedOTHourSchema,
  select: employeeSelect,
  filter: dateRange('Date'),
  orderBy: [['t.Date', 'desc']],
  beforeWrite: async (i, { db }) => { const m = monthOf(i.date); await assertMonthOpen(db, i.employeeId, m.year, m.month); },
  toRow: (i) => ({ EmployeeId: i.employeeId, Date: d(i.date), MaxOTHours: i.maxOTHours }),
  toDto: (r: Row) => ({ id: r.Id, ...employeeDto(r), date: fmtDate(r.Date as Date), maxOTHours: num(r.MaxOTHours) }),
};

export const noPayAdjustments: ResourceDef<z.infer<typeof s.noPayAdjustmentSchema>> = {
  entity: 'NoPayAdjustment',
  table: 'NoPayAdjustments',
  schema: s.noPayAdjustmentSchema,
  select: employeeSelect,
  filter: periodRange,
  orderBy: [['t.Year', 'desc'], ['t.Month', 'desc']],
  beforeWrite: async (i, { db }) => { await assertMonthOpen(db, i.employeeId, i.year, i.month); },
  toRow: (i) => ({ EmployeeId: i.employeeId, Year: i.year, Month: i.month, NumberOfDays: i.numberOfDays, Remarks: i.remarks ?? null }),
  toDto: (r: Row) => ({
    id: r.Id, ...employeeDto(r), year: r.Year, month: r.Month, numberOfDays: num(r.NumberOfDays), remarks: r.Remarks,
  }),
};

export const loans: ResourceDef<z.infer<typeof s.loanSchema>> = {
  entity: 'Loan',
  table: 'Loans',
  schema: s.loanSchema,
  select: (q, a) => leftJoinLive(employeeSelect(q, a), 'LoanTypes', 'lt', `${a}.LoanTypeId`).select('lt.Name as LoanTypeName'),
  orderBy: [['t.Id', 'desc']],
  toRow: (i) => ({
    EmployeeId: i.employeeId, LoanTypeId: i.loanTypeId, IssuedDate: d(i.issuedDate), Amount: i.amount, NoOfInstallments: i.noOfInstallments,
    InterestRate: i.interestRate, InterestType: i.interestType, FirstInstallmentYear: i.firstInstallmentYear,
    FirstInstallmentMonth: i.firstInstallmentMonth, Notes: i.notes ?? null, Status: 'Active',
  }),
  toDto: (r: Row) => ({
    id: r.Id, ...employeeDto(r), loanTypeId: r.LoanTypeId, loanTypeName: r.LoanTypeName ?? '', issuedDate: fmtDate(r.IssuedDate as Date),
    amount: num(r.Amount), noOfInstallments: r.NoOfInstallments, interestRate: num(r.InterestRate), interestType: r.InterestType,
    firstInstallmentYear: r.FirstInstallmentYear, firstInstallmentMonth: r.FirstInstallmentMonth, notes: r.Notes, status: r.Status,
  }),
};

export const allowances: ResourceDef<z.infer<typeof s.allowanceSchema>> = {
  entity: 'Allowance',
  table: 'Allowances',
  schema: s.allowanceSchema,
  orderBy: [['t.DisplaySequence', 'asc'], ['t.Name', 'asc']],
  toRow: (i) => ({
    Name: i.name, DisplaySequence: i.displaySequence, Basis: i.basis, Type: i.type, EvaluationMethod: i.evaluationMethod,
    DeductNoPay: i.deductNoPay, ConsiderForBasic: i.considerForBasic, ConsiderForEPF: i.considerForEPF, ConsiderForPayee: i.considerForPayee,
    ConsiderForPayslip: i.considerForPayslip, AttendanceAllowance: i.attendanceAllowance, Remarks: i.remarks ?? null,
  }),
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, displaySequence: r.DisplaySequence, basis: r.Basis, type: r.Type, evaluationMethod: r.EvaluationMethod,
    deductNoPay: r.DeductNoPay, considerForBasic: r.ConsiderForBasic, considerForEPF: r.ConsiderForEPF, considerForPayee: r.ConsiderForPayee,
    considerForPayslip: r.ConsiderForPayslip, attendanceAllowance: r.AttendanceAllowance, remarks: r.Remarks,
  }),
};

export const deductions: ResourceDef<z.infer<typeof s.deductionSchema>> = {
  entity: 'Deduction',
  table: 'Deductions',
  schema: s.deductionSchema,
  toRow: (i) => ({
    Name: i.name, Basis: i.basis, Type: i.type, EvaluationMethod: i.evaluationMethod, ConsiderForPayslip: i.considerForPayslip, Remarks: i.remarks ?? null,
  }),
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, basis: r.Basis, type: r.Type, evaluationMethod: r.EvaluationMethod, considerForPayslip: r.ConsiderForPayslip, remarks: r.Remarks,
  }),
};

/** Variable allowance/deduction entries; the employee is fixed after creation. */
const variableEntry = <T extends { employeeId?: number; year: number; month: number; amount: number }>(
  entity: string, table: string, schema: z.ZodType<T>, itemTable: string, itemCol: string, itemKey: 'allowance' | 'deduction',
): ResourceDef<T> => ({
  entity,
  table,
  schema,
  select: (q, a) => leftJoinLive(employeeSelect(q, a), itemTable, 'it', `${a}.${itemCol}`).select('it.Name as ItemName'),
  filter: periodRange,
  orderBy: [['t.Year', 'desc'], ['t.Month', 'desc'], ['emp.StaffNo', 'asc']],
  beforeWrite: async (i, ctx) => {
    if (!ctx.id && !i.employeeId) throw new ValidationError(['employeeId is required.']);
    const existing = ctx.id ? await ctx.db(table).where('Id', ctx.id).first('EmployeeId', 'Year', 'Month') : undefined;
    const employeeId = (i.employeeId ?? existing?.EmployeeId) as number;
    await assertMonthOpen(ctx.db, employeeId, i.year, i.month);
    // Moving an entry out of a locked month is a change to that month too.
    if (existing) await assertMonthOpen(ctx.db, employeeId, existing.Year, existing.Month);
  },
  toRow: (i) => ({
    ...(i.employeeId ? { EmployeeId: i.employeeId } : {}),
    [itemCol]: (i as Record<string, unknown>)[`${itemKey}Id`], Year: i.year, Month: i.month, Amount: i.amount,
  }),
  toDto: (r: Row) => ({
    id: r.Id, ...employeeDto(r), [`${itemKey}Id`]: r[itemCol], [`${itemKey}Name`]: r.ItemName ?? '', year: r.Year, month: r.Month, amount: num(r.Amount),
  }),
});

export const variableAllowanceEntries = variableEntry('VariableAllowanceEntry', 'VariableAllowanceEntries', s.variableAllowanceSchema, 'Allowances', 'AllowanceId', 'allowance');
export const variableDeductionEntries = variableEntry('VariableDeductionEntry', 'VariableDeductionEntries', s.variableDeductionSchema, 'Deductions', 'DeductionId', 'deduction');

export const payGroups: ResourceDef<z.infer<typeof s.payGroupSchema>> = {
  entity: 'PayGroup',
  table: 'PayGroups',
  schema: s.payGroupSchema,
  select: (q, a) => leftJoinLive(q, 'OrgUnits', 'o', `${a}.CompanyId`).select(`${a}.*`, 'o.Name as CompanyName'),
  toRow: (i) => ({ Name: i.name, CompanyId: i.companyId }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, companyId: r.CompanyId, companyName: r.CompanyName ?? '' }),
};

export const taxYears: ResourceDef<z.infer<typeof s.taxYearSchema>> = {
  entity: 'TaxYear',
  table: 'TaxYears',
  schema: s.taxYearSchema,
  orderBy: [['t.StartDate', 'desc']],
  toRow: (i) => ({ Name: i.name, StartDate: d(i.startDate), EndDate: d(i.endDate) }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, startDate: fmtDate(r.StartDate as Date), endDate: fmtDate(r.EndDate as Date) }),
};

export const bankTransferDefinitions: ResourceDef<z.infer<typeof s.bankTransferDefinitionSchema>> = {
  entity: 'BankTransferDefinition',
  table: 'BankTransferDefinitions',
  schema: s.bankTransferDefinitionSchema,
  toRow: (i) => ({ Name: i.name, IsActive: i.isActive, Description: i.description ?? null }),
  children: [{
    key: 'payrollItems',
    table: 'BankTransferDefinitionItems',
    parentColumn: 'BankTransferDefinitionId',
    rows: (i) => i.payrollItems.map((p) => ({ Name: p.name })),
    toDto: (c) => ({ name: c.Name }),
  }],
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, isActive: r.IsActive, description: r.Description, payrollItems: kids(r, 'payrollItems') }),
};
