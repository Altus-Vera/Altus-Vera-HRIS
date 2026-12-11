import { z } from 'zod';
import { zName, zOptId, zOptStr } from '../../lib/http.js';

/** Minimum password policy for accounts created or reset from the admin screen. */
const password = z.string()
  .min(8, 'must be at least 8 characters.')
  .max(128, 'must be 128 characters or fewer.')
  .regex(/[A-Z]/, 'must contain an upper-case letter.')
  .regex(/[a-z]/, 'must contain a lower-case letter.')
  .regex(/\d/, 'must contain a digit.');

export const userSchema = z.object({
  username: z.string().trim().min(3, 'must be at least 3 characters.').max(256).regex(/^[A-Za-z0-9._@-]+$/, 'may contain only letters, digits and . _ @ -'),
  name: zName(),
  mobileNo: zOptStr(30),
  email: z.string().trim().email('must be a valid email address.').max(256).nullish().or(z.literal('').transform(() => null)),
  roleId: zOptId,
  isActive: z.boolean().default(true),
  isLocked: z.boolean().default(false),
  restrictLoginTimes: z.boolean().default(false),
  loginTimePolicyId: zOptId,
  machineToken: zOptStr(200),
  setPassword: z.boolean().default(false),
  newPassword: password.nullish(),
  assignedEmployeeId: zOptId,
  allowedPayGroups: zOptStr(500),
  showAllAttendanceData: z.boolean().default(false),
});
export type UserInput = z.infer<typeof userSchema>;

export const roleSchema = z.object({
  name: zName(256),
  isSuperUser: z.boolean().default(false),
  description: z.string().max(300).nullish(),
  /** 1 all, 2 own company, 3 own department, 4 direct reports, 5 self. */
  dataScope: z.number().int().min(1).max(5).default(5),
  fieldGroups: z.array(z.enum(['identity', 'contact', 'personal', 'salary', 'bank'])).default([]),
  systemPrivileges: z.array(z.object({
    module: zName(100),
    canView: z.boolean().default(false),
    canAdd: z.boolean().default(false),
    canEdit: z.boolean().default(false),
    canDelete: z.boolean().default(false),
    canApprove: z.boolean().default(false),
  })).default([]),
});

const hour = z.number().int().min(0).max(23).nullish();
const minute = z.number().int().min(0).max(59).nullish();
export const loginTimePolicySchema = z.object({
  name: zName(),
  entries: z.array(z.object({
    dayType: zName(20), wholeDay: z.boolean().default(false), startHour: hour, startMinute: minute, endHour: hour, endMinute: minute,
  })).default([]),
});

export const evaluationScriptSchema = z.object({ name: zName(), scriptType: zName(50), scriptContent: z.string().max(100_000).nullish() });
export const reprocessSchema = z.object({ ids: z.array(z.number().int()).nullish() });
