import type { z } from 'zod';
import type { ResourceDef } from '../../lib/crud.js';
import { leftJoinLive, type Row } from '../../db/repository.js';
import { costCenterSchema, countrySchema, levelSchema, locationSchema } from './organization.schemas.js';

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
