import { z } from 'zod';
import { zId, zName, zOptId, zOptStr } from '../../lib/http.js';

const optEmail = z
  .string()
  .max(200)
  .nullish()
  .refine((v) => !v || z.email().safeParse(v).success, 'is not a valid email address.');

export const orgUnitSchema = z.object({
  name: zName(200),
  abbreviation: zName(50),
  orgUnitLevelId: zOptId,
  locationId: zOptId,
  parentOrgUnitId: zOptId,
  address: zOptStr(500),
  phoneNo: zOptStr(50),
  faxNo: zOptStr(50),
  email: optEmail,
  isActive: z.boolean().default(true),
  isCompany: z.boolean().default(false),
  /** Shop and Office (1) or Wages Board (2); accepts the name or the number. Applies when the unit is a company. */
  labourAct: z.preprocess(
    (v) => (typeof v === 'string' ? ({ shopandoffice: 1, wagesboard: 2 } as Record<string, number>)[v.toLowerCase()] ?? Number(v) : v),
    z.union([z.literal(1), z.literal(2)], { message: 'must be ShopAndOffice or WagesBoard.' }),
  ).default(1),
  labourActRuleId: zOptId,
});
export type OrgUnitInput = z.infer<typeof orgUnitSchema>;

export const costCenterSchema = z.object({
  code: zName(20),
  name: zName(200),
  description: zOptStr(500),
  orgUnitId: zOptId,
});
export const countrySchema = z.object({ name: zName(100) });
export const locationSchema = z.object({ name: zName(200), countryId: zId });
export const levelSchema = z.object({ name: zName(100), levelId: zId });

export const labourActRuleSchema = z.object({
  labourAct: z.preprocess(
    (v) => (typeof v === 'string' ? ({ shopandoffice: 1, wagesboard: 2 } as Record<string, number>)[v.toLowerCase()] ?? Number(v) : v),
    z.union([z.literal(1), z.literal(2)], { message: 'must be ShopAndOffice or WagesBoard.' }),
  ),
  trade: zOptStr(100),
  name: zName(200),
  payAsDailyWage: z.boolean().default(false),
  normalHoursPerDay: z.number().positive().max(24),
  normalHoursPerWeek: z.number().positive().max(168),
  monthlyHourDivisor: z.number().positive().max(1000),
  noPayDayDivisor: z.number().positive().max(31),
  otMultiplier: z.number().min(1).max(5),
  holidayMultiplier: z.number().min(1).max(5),
  maxOTHoursPerWeek: z.number().min(0).max(100).nullish(),
  annualLeaveDays: z.number().min(0).max(60),
  casualLeaveDays: z.number().min(0).max(60),
  sickLeaveDays: z.number().min(0).max(60),
  proRataFirstYear: z.boolean().default(true),
  remarks: zOptStr(500),
});
