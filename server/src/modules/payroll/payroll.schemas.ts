import { z } from 'zod';
import { zDate, zId, zMoney, zName, zOptDate, zOptStr } from '../../lib/http.js';

const year = z.number().int().min(1900).max(9999);
const month = z.number().int().min(1).max(12);
const flag = z.boolean().default(false);

export const nameSchema = z.object({ name: zName() });

export const advancePaymentSchema = z.object({ employeeId: zId, date: zDate, amount: zMoney.positive('must be greater than 0.'), remarks: zOptStr() });
export const approvedOTHourSchema = z.object({ employeeId: zId, date: zDate, maxOTHours: z.number().min(0).max(24) });
export const noPayAdjustmentSchema = z.object({ employeeId: zId, year, month, numberOfDays: z.number().min(0).max(31), remarks: zOptStr() });

export const loanSchema = z.object({
  employeeId: zId,
  loanTypeId: zId,
  issuedDate: zOptDate,
  amount: zMoney.positive('must be greater than 0.'),
  noOfInstallments: z.number().int().min(1).max(600),
  interestRate: z.number().min(0).max(100).default(0),
  interestType: z.string().trim().min(1).max(30).default('Flat'),
  firstInstallmentYear: year,
  firstInstallmentMonth: month,
  notes: zOptStr(1000),
});

export const allowanceSchema = z.object({
  name: zName(),
  displaySequence: z.number().int().default(0),
  basis: z.string().max(50).default(''),
  type: z.string().max(50).default(''),
  evaluationMethod: z.string().max(50).default(''),
  deductNoPay: flag,
  considerForBasic: flag,
  considerForEPF: flag,
  considerForPayee: flag,
  considerForPayslip: flag,
  attendanceAllowance: flag,
  remarks: zOptStr(),
});

export const deductionSchema = z.object({
  name: zName(),
  basis: z.string().max(50).default(''),
  type: z.string().max(50).default(''),
  evaluationMethod: z.string().max(50).default(''),
  considerForPayslip: flag,
  remarks: zOptStr(),
});

const entry = { employeeId: zId.optional(), year, month, amount: zMoney };
export const variableAllowanceSchema = z.object({ ...entry, allowanceId: zId });
export const variableDeductionSchema = z.object({ ...entry, deductionId: zId });

export const payGroupSchema = z.object({ name: zName(), companyId: zId });
export const taxYearSchema = z
  .object({ name: zName(100), startDate: zDate, endDate: zDate })
  .refine((v) => v.endDate >= v.startDate, { message: 'must be on or after the start date.', path: ['endDate'] });

export const bankTransferDefinitionSchema = z.object({
  name: zName(),
  isActive: z.boolean().default(true),
  description: zOptStr(),
  payrollItems: z.array(z.object({ name: zName() })).default([]),
});

export const processBatchSchema = z.object({ year, month, companyId: z.number().int().nullish(), payGroupId: z.number().int().nullish() });
export const bankTransferFileSchema = z.object({
  year,
  month,
  transferType: z.string().max(50).default('SLIPS'),
  batchIds: z.array(z.number().int()).default([]),
});
