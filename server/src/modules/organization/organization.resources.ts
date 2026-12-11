import type { z } from 'zod';
import type { ResourceDef } from '../../lib/crud.js';
import { leftJoinLive, type Row } from '../../db/repository.js';
import { costCenterSchema, countrySchema, labourActRuleSchema, levelSchema, locationSchema } from './organization.schemas.js';
import { enumName, SalaryMethod } from '../../lib/enums.js';
import { BusinessRuleError } from '../../lib/errors.js';

export const costCenters: ResourceDef<z.infer<typeof costCenterSchema>> = {
  entity: 'CostCenter',
  table: 'CostCenters',
  schema: costCenterSchema,
  select: (q, a) => leftJoinLive(q, 'OrgUnits', 'o', `${a}.OrgUnitId`).select(`${a}.*`, 'o.Name as OrgUnitName'),
  toRow: (i) => ({ Code: i.code, Name: i.name, Description: i.description ?? null, OrgUnitId: i.orgUnitId ?? null }),
  toDto: (r: Row) => ({
    id: r.Id, code: r.Code, name: r.Name, description: r.Description, orgUnitId: r.OrgUnitId, orgUnitName: r.OrgUnitName ?? null,
  }),
};

export const countries: ResourceDef<z.infer<typeof countrySchema>> = {
  entity: 'Country',
  table: 'Countries',
  schema: countrySchema,
  toRow: (i) => ({ Name: i.name }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name }),
};

export const locations: ResourceDef<z.infer<typeof locationSchema>> = {
  entity: 'Location',
  table: 'Locations',
  schema: locationSchema,
  select: (q, a) => leftJoinLive(q, 'Countries', 'c', `${a}.CountryId`).select(`${a}.*`, 'c.Name as CountryName'),
  toRow: (i) => ({ Name: i.name, CountryId: i.countryId }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, countryId: r.CountryId, countryName: r.CountryName ?? '' }),
};

export const levels: ResourceDef<z.infer<typeof levelSchema>> = {
  entity: 'OrgUnitLevel',
  table: 'OrgUnitLevels',
  schema: levelSchema,
  orderBy: [['t.LevelId', 'asc']],
  toRow: (i) => ({ Name: i.name, LevelId: i.levelId }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, levelId: r.LevelId }),
};

/** Rule profiles per Labour Act (and wages board trade) used by attendance, payroll and leave. */
export const labourActRules: ResourceDef<z.infer<typeof labourActRuleSchema>> = {
  entity: 'LabourActRule',
  table: 'LabourActRules',
  schema: labourActRuleSchema,
  orderBy: [['t.LabourAct', 'asc'], ['t.Name', 'asc']],
  toRow: (i) => ({
    LabourAct: i.labourAct, Trade: i.trade ?? null, Name: i.name, PayAsDailyWage: i.payAsDailyWage,
    NormalHoursPerDay: i.normalHoursPerDay, NormalHoursPerWeek: i.normalHoursPerWeek, MonthlyHourDivisor: i.monthlyHourDivisor,
    NoPayDayDivisor: i.noPayDayDivisor, OTMultiplier: i.otMultiplier, HolidayMultiplier: i.holidayMultiplier,
    MaxOTHoursPerWeek: i.maxOTHoursPerWeek ?? null, AnnualLeaveDays: i.annualLeaveDays, CasualLeaveDays: i.casualLeaveDays,
    SickLeaveDays: i.sickLeaveDays, ProRataFirstYear: i.proRataFirstYear, Remarks: i.remarks ?? null,
  }),
  toDto: (r: Row) => ({
    id: r.Id, labourAct: enumName(SalaryMethod, r.LabourAct), trade: r.Trade, name: r.Name, payAsDailyWage: r.PayAsDailyWage,
    normalHoursPerDay: Number(r.NormalHoursPerDay), normalHoursPerWeek: Number(r.NormalHoursPerWeek),
    monthlyHourDivisor: Number(r.MonthlyHourDivisor), noPayDayDivisor: Number(r.NoPayDayDivisor),
    otMultiplier: Number(r.OTMultiplier), holidayMultiplier: Number(r.HolidayMultiplier),
    maxOTHoursPerWeek: r.MaxOTHoursPerWeek === null ? null : Number(r.MaxOTHoursPerWeek),
    annualLeaveDays: Number(r.AnnualLeaveDays), casualLeaveDays: Number(r.CasualLeaveDays), sickLeaveDays: Number(r.SickLeaveDays),
    proRataFirstYear: r.ProRataFirstYear, remarks: r.Remarks,
  }),
  beforeWrite: async (i, { id, db }) => {
    if (!id) return;
    // A profile in use by a company must keep that company's Act.
    const clash = await db('OrgUnits').where({ LabourActRuleId: id, IsDeleted: false }).whereNot('LabourAct', i.labourAct).first('Name');
    if (clash) throw new BusinessRuleError(`Company '${clash.Name}' uses this profile under a different Labour Act.`);
  },
};
