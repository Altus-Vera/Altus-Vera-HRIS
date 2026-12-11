import { z } from 'zod';
import { zDate, zId, zName, zOptId, zOptStr, zOptTime, zTime } from '../../lib/http.js';

export const shiftSchema = z.object({
  name: zName(200),
  description: zOptStr(500),
  startDate: zDate,
  endDate: zDate,
  startTime: zTime,
  endTime: zTime,
  includeSaturdays: z.boolean().default(false),
  includeSundays: z.boolean().default(false),
}).refine((s) => s.endDate.slice(0, 10) >= s.startDate.slice(0, 10), { message: 'must be on or after the start date.', path: ['endDate'] })
  .refine((s) => {
    const days = (Date.parse(s.endDate.slice(0, 10)) - Date.parse(s.startDate.slice(0, 10))) / 86_400_000;
    return days <= 731;
  }, { message: 'range must not exceed two years.', path: ['endDate'] });

export const rosterShiftSchema = z.object({
  name: zName(100),
  code: zName(20),
  description: zOptStr(500),
  startTime: zOptTime,
  endTime: zOptTime,
  colorCode: zOptStr(20),
});

export const rosterSchema = z.object({ name: zName(200), month: zDate, rosterShiftId: zId });
export const rosterEntrySchema = z.object({ employeeId: zId, day: z.number().int().min(1).max(31), rosterShiftId: zOptId });

export const shiftEntrySchema = z.object({
  employeeId: zId,
  workingDate: zDate,
  onTime: zTime,
  offTime: zTime,
  durationHours: z.number().finite().min(0).max(24),
});
export const updateShiftEntrySchema = shiftEntrySchema.omit({ employeeId: true });

export const timeLogSchema = z.object({
  logDateTime: z.string().min(1, 'must not be empty.'),
  direction: zName(10),
  machineNumber: zOptStr(50),
  enrollNumber: zOptStr(50),
  employeeId: zOptId,
});
export const toggleIgnoredSchema = z.object({ isIgnored: z.boolean() });

export const companyHolidaySchema = z.object({
  date: zDate,
  description: zOptStr(500),
  isStatutory: z.boolean().default(false),
  isPoyaDay: z.boolean().default(false),
});
/** Simplified holiday form (Attendance › Config › Holidays). */
export const holidayAliasSchema = z.object({
  name: zName(200),
  date: zDate,
  description: zOptStr(500),
  isRecurringAnnually: z.boolean().optional(),
});

export const specialWorkingDaySchema = z.object({ date: zDate, description: zOptStr(500), locationId: zOptId });
export const employeeHolidaySchema = z.object({ employeeId: zId, date: zDate, description: zOptStr(500) });
export const updateEmployeeHolidaySchema = employeeHolidaySchema.omit({ employeeId: true });

export const leaveTypeSchema = z.object({
  name: zName(100),
  code: zName(20),
  isShortLeave: z.boolean().default(false),
  shortLeaveMinutes: z.number().int().nullish(),
  isActive: z.boolean().optional(),
});

export const leaveEntitlementSchema = z.object({
  employeeId: zId,
  leaveTypeId: zId,
  startDate: zDate,
  endDate: zDate,
  daysEntitled: z.number().finite().min(0),
});
export const updateLeaveEntitlementSchema = leaveEntitlementSchema.omit({ employeeId: true });

export const leaveBalanceSchema = z.object({
  employeeId: zId,
  year: z.number().int().min(1900).max(2999),
  leaveType: zName(100),
  entitled: z.number().finite().min(0),
});

export const applyLeaveSchema = z.object({
  employeeId: zId,
  leaveTypeId: zId,
  date: zDate,
  leaveDays: z.number().finite().positive('must be greater than 0.'),
  coverPersonId: zOptId,
  reason: zOptStr(1000),
});
export const rejectLeaveSchema = z.object({ reason: z.string().max(1000).default('') });

export const generateEntitlementsSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  employeeId: zOptId,
  orgUnitId: zOptId,
});
