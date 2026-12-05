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
