import { z } from 'zod';
import type { ResourceDef } from '../../lib/crud.js';
import { ValidationError } from '../../lib/errors.js';
import { zName, zOptId, zOptStr } from '../../lib/http.js';
import { leftJoinLive, type Row } from '../../db/repository.js';

/** Employee master-data lookups served under /api/v1/lookups. */

const nameSchema = z.object({ name: zName(200) });
type NameInput = z.infer<typeof nameSchema>;

const nameOnly = (table: string, entity: string): ResourceDef<NameInput> => ({
  entity,
  table,
  schema: nameSchema,
  toRow: (i) => ({ Name: i.name }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name }),
});

const nameCode = z.object({ name: zName(200), code: zName(20) });
const nameShortCode = z.object({ name: zName(200), shortCode: zOptStr(20) });
const codeName = z.object({ code: zName(20), name: zName(200) });
const grade = z.object({ name: zName(200), rankingOrder: z.number().int() });
const benefit = z.object({ code: zName(20), name: zName(200), isActive: z.boolean() });
const activity = z.object({ name: zName(200), categoryId: zOptId });
const qualification = z.object({ name: zName(200), qualificationTypeId: zOptId });
const department = z.object({ name: zName(200), orgUnitId: zOptId, parentDepartmentId: zOptId });

export const lookupResources: Record<string, ResourceDef<any>> = {
  'employee-categories': nameOnly('EmployeeCategories', 'EmployeeCategory'),
  races: nameOnly('Races', 'Race'),
  religions: nameOnly('Religions', 'Religion'),
  relationships: nameOnly('Relationships', 'Relationship'),
  'expertise-domains': nameOnly('ExpertiseDomains', 'ExpertiseDomain'),
  'membership-types': nameOnly('MembershipTypes', 'MembershipType'),
  'qualification-types': nameOnly('QualificationTypes', 'QualificationType'),
  'qualification-statuses': nameOnly('QualificationStatuses', 'QualificationStatus'),
  'recreational-activity-categories': nameOnly('RecreationalActivityCategories', 'RecreationalActivityCategory'),
  'tax-tables': nameOnly('TaxTables', 'TaxTable'),
  'member-status-descriptions': nameOnly('MemberStatusDescriptions', 'MemberStatusDescription'),
  'employee-asset-types': nameOnly('EmployeeAssetTypes', 'EmployeeAssetType'),
  'employee-request-types': nameOnly('EmployeeRequestTypes', 'EmployeeRequestType'),
  'membership-institutes': nameOnly('MembershipInstitutes', 'MembershipInstitute'),
  nationalities: nameOnly('Nationalities', 'Nationality'),

  currencies: {
    entity: 'Currency',
    table: 'Currencies',
    schema: nameCode,
    toRow: (i: z.infer<typeof nameCode>) => ({ Name: i.name, Code: i.code }),
    toDto: (r: Row) => ({ id: r.Id, name: r.Name, code: r.Code }),
  },
  'job-tasks': {
    entity: 'JobTask',
    table: 'JobTasks',
    schema: nameShortCode,
    toRow: (i: z.infer<typeof nameShortCode>) => ({ Name: i.name, ShortCode: i.shortCode ?? null }),
    toDto: (r: Row) => ({ id: r.Id, name: r.Name, shortCode: r.ShortCode }),
  },
  grades: {
    entity: 'Grade',
    table: 'Grades',
    schema: grade,
    orderBy: [['t.RankingOrder', 'asc']],
    toRow: (i: z.infer<typeof grade>) => ({ Name: i.name, RankingOrder: i.rankingOrder }),
    toDto: (r: Row) => ({ id: r.Id, name: r.Name, rankingOrder: r.RankingOrder }),
  },
  'occupational-grade-descriptions': {
    entity: 'OccupationalGradeDescription',
    table: 'OccupationalGradeDescriptions',
    schema: codeName,
    orderBy: [['t.Code', 'asc']],
    toRow: (i: z.infer<typeof codeName>) => ({ Code: i.code, Name: i.name }),
    toDto: (r: Row) => ({ id: r.Id, code: r.Code, name: r.Name }),
  },
  'benefit-types': {
    entity: 'BenefitType',
    table: 'BenefitTypes',
    schema: benefit,
    orderBy: [['t.Code', 'asc']],
    toRow: (i: z.infer<typeof benefit>) => ({ Code: i.code, Name: i.name, IsActive: i.isActive }),
    toDto: (r: Row) => ({ id: r.Id, code: r.Code, name: r.Name, isActive: r.IsActive }),
  },
  'recreational-activities': {
    entity: 'RecreationalActivity',
    table: 'RecreationalActivities',
    schema: activity,
    select: (q, a) => leftJoinLive(q, 'RecreationalActivityCategories', 'c', `${a}.CategoryId`).select(`${a}.*`, 'c.Name as CategoryName'),
    toRow: (i: z.infer<typeof activity>) => ({ Name: i.name, CategoryId: i.categoryId ?? null }),
    toDto: (r: Row) => ({ id: r.Id, name: r.Name, categoryId: r.CategoryId, categoryName: r.CategoryName ?? null }),
  },
  'qualifications-master': {
    entity: 'QualificationMaster',
    table: 'QualificationsMaster',
    schema: qualification,
    select: (q, a) => leftJoinLive(q, 'QualificationTypes', 'qt', `${a}.QualificationTypeId`).select(`${a}.*`, 'qt.Name as TypeName'),
    toRow: (i: z.infer<typeof qualification>) => ({ Name: i.name, QualificationTypeId: i.qualificationTypeId ?? null }),
    toDto: (r: Row) => ({ id: r.Id, name: r.Name, qualificationTypeId: r.QualificationTypeId, qualificationTypeName: r.TypeName ?? null }),
  },
  departments: {
    entity: 'Department',
    table: 'Departments',
    schema: department,
    select: (q, a) => leftJoinLive(q, 'OrgUnits', 'o', `${a}.OrgUnitId`).select(`${a}.*`, 'o.Name as OrgUnitName'),
    toRow: (i: z.infer<typeof department>) => ({
      Name: i.name,
      ...(i.orgUnitId ? { OrgUnitId: i.orgUnitId } : {}),
      ParentDepartmentId: i.parentDepartmentId ?? null,
    }),
    beforeWrite: (i: z.infer<typeof department>, ctx) => {
      // A department always belongs to an org unit; on update the current one is kept when omitted.
      if (!ctx.id && !i.orgUnitId) throw new ValidationError(["'OrgUnitId' must be greater than 0."]);
    },
    toDto: (r: Row) => ({
      id: r.Id,
      name: r.Name,
      orgUnitId: r.OrgUnitId,
      orgUnitName: r.OrgUnitName ?? null,
      parentDepartmentId: r.ParentDepartmentId,
    }),
  },
};
