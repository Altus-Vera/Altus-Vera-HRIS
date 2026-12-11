import { z } from 'zod';
import { zDate, zId, zName, zOptId, zOptStr } from '../../lib/http.js';

export const nameSchema = z.object({ name: zName() });
export const itemSchema = z.object({
  name: zName(),
  categoryId: zOptId,
  rate: z.number().min(0).nullish(),
  unit: zOptStr(50),
});

export const claimSchema = z.object({
  employeeId: zId,
  claimDate: zDate,
  expenseTypeId: zOptId,
  description: zOptStr(1000),
  lines: z.array(z.object({
    expenseItemId: zOptId,
    description: z.string().max(500).default(''),
    quantity: z.coerce.number().positive('must be greater than 0.').default(1),
    unitRate: z.coerce.number().min(0).default(0),
    receiptNo: zOptStr(100),
  })).min(1, 'must contain at least one line.'),
});

export const rejectSchema = z.object({ reason: zName(1000) });
