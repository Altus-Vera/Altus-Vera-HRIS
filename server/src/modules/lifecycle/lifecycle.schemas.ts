import { z } from 'zod';
import { zDate, zId, zName, zOptStr } from '../../lib/http.js';

export const nameSchema = z.object({ name: zName(200) });
export const typeFieldSchema = z.object({ fieldName: zName(200), isMandatory: z.boolean().default(false) });
export const typeReasonSchema = z.object({ reasonId: zId });
export const applicationSchema = z.object({
  employeeId: zId,
  typeId: zId,
  reasonId: zId,
  date: zDate,
  effectiveDate: zDate,
  notes: zOptStr(2000),
  /** Proposed employee changes, e.g. { fieldName: 'designationId', newValue: '5' }. */
  changes: z.array(z.object({ fieldName: z.string().max(50), newValue: z.union([z.string().max(100), z.number()]).transform(String) })).max(20).optional(),
});
export const updateApplicationSchema = applicationSchema.omit({ employeeId: true });
export const approveSchema = z.object({ approvedBy: z.string().max(256).nullish() });
export const rejectSchema = z.object({ rejectionReason: z.string().max(1000).default('') });
export const changeSchema = z.object({ fieldName: zName(200), oldValue: zOptStr(2000), newValue: zOptStr(2000) });
