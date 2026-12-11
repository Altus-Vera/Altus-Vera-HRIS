import { z } from 'zod';
import { fmtDate, parseDateOnly } from '../../lib/format.js';
import { zName, zOptDate, zOptStr } from '../../lib/http.js';
import type { Row } from '../../db/repository.js';

/**
 * Employee sub-records (dependents, contacts, bank accounts, …). Each is a child table keyed
 * by EmployeeId with the same list/add/update/delete behaviour.
 */
export interface SubRecordDef {
  entity: string;
  table: string;
  schema: z.ZodObject;
  /** Columns written on add (and on update unless `toUpdateRow` is given). */
  toRow: (i: any) => Row;
  toUpdateRow?: (i: any) => Row;
  toDto: (r: Row) => unknown;
  orderBy: Array<{ column: string; order: 'asc' | 'desc' }>;
}

const d = (v: string | null | undefined) => (v ? parseDateOnly(v) : null);

export const subRecords: Record<string, SubRecordDef> = {
  dependents: {
    entity: 'EmployeeDependent',
    table: 'EmployeeDependents',
    schema: z.object({ name: zName(200), relationship: zName(100), dateOfBirth: zOptDate, telephone: zOptStr(30) }),
    toRow: (i) => ({ Name: i.name, Relationship: i.relationship, DateOfBirth: d(i.dateOfBirth), Telephone: i.telephone ?? null }),
    toDto: (r) => ({ id: r.Id, name: r.Name, relationship: r.Relationship, dateOfBirth: fmtDate(r.DateOfBirth as Date), telephone: r.Telephone }),
    orderBy: [{ column: 'Name', order: 'asc' }],
  },
  'emergency-contacts': {
    entity: 'EmployeeEmergencyContact',
    table: 'EmployeeEmergencyContacts',
    schema: z.object({
      name: zName(200), relationship: zName(100), mobileNo: zOptStr(30), homeTelNo: zOptStr(30),
      priorityOrder: z.number().int().default(1),
    }),
    toRow: (i) => ({ Name: i.name, Relationship: i.relationship, MobileNo: i.mobileNo ?? null, HomeTelNo: i.homeTelNo ?? null, PriorityOrder: i.priorityOrder }),
    toDto: (r) => ({ id: r.Id, name: r.Name, relationship: r.Relationship, mobileNo: r.MobileNo, homeTelNo: r.HomeTelNo, priorityOrder: r.PriorityOrder }),
    orderBy: [{ column: 'PriorityOrder', order: 'asc' }],
  },
  'bank-accounts': {
    entity: 'EmployeeBankAccount',
    table: 'EmployeeBankAccounts',
    schema: z.object({
      bank: zName(200), branch: z.string().max(200).default(''), accountNo: zName(50), accountType: z.string().max(50).default(''),
      isActive: z.boolean().optional(),
    }),
    toRow: (i) => ({ Bank: i.bank, Branch: i.branch, AccountNo: i.accountNo, AccountType: i.accountType, IsActive: true }),
    toUpdateRow: (i) => ({ Bank: i.bank, Branch: i.branch, AccountNo: i.accountNo, AccountType: i.accountType, IsActive: i.isActive ?? true }),
    toDto: (r) => ({ id: r.Id, bank: r.Bank, branch: r.Branch, accountNo: r.AccountNo, accountType: r.AccountType, isActive: r.IsActive }),
    orderBy: [{ column: 'Bank', order: 'asc' }],
  },
  qualifications: {
    entity: 'EmployeeQualification',
    table: 'EmployeeQualifications',
    schema: z.object({ type: z.string().max(100).default(''), qualification: zName(300), year: z.number().int().nullish() }),
    toRow: (i) => ({ Type: i.type, Qualification: i.qualification, Year: i.year ?? null }),
    toDto: (r) => ({ id: r.Id, type: r.Type, qualification: r.Qualification, year: r.Year }),
    orderBy: [{ column: 'Year', order: 'desc' }],
  },
  experiences: {
    entity: 'EmployeeExperience',
    table: 'EmployeeExperiences',
    schema: z.object({
      type: z.string().max(100).default(''), company: zName(200), designation: z.string().max(200).default(''),
      startDate: zOptDate, endDate: zOptDate,
    }),
    toRow: (i) => ({ Type: i.type, Company: i.company, Designation: i.designation, StartDate: d(i.startDate), EndDate: d(i.endDate) }),
    toDto: (r) => ({
      id: r.Id, type: r.Type, company: r.Company, designation: r.Designation,
      startDate: fmtDate(r.StartDate as Date), endDate: fmtDate(r.EndDate as Date),
    }),
    orderBy: [{ column: 'StartDate', order: 'desc' }],
  },
  expertise: {
    entity: 'EmployeeExpertise',
    table: 'EmployeeExpertise',
    schema: z.object({ domain: zName(200), area: z.string().max(200).default(''), description: zOptStr(500) }),
    toRow: (i) => ({ Domain: i.domain, Area: i.area, Description: i.description ?? null }),
    toDto: (r) => ({ id: r.Id, domain: r.Domain, area: r.Area, description: r.Description }),
    orderBy: [{ column: 'Domain', order: 'asc' }],
  },
  memberships: {
    entity: 'EmployeeMembership',
    table: 'EmployeeMemberships',
    schema: z.object({ type: z.string().max(100).default(''), institute: zName(200), title: z.string().max(200).default('') }),
    toRow: (i) => ({ Type: i.type, Institute: i.institute, Title: i.title }),
    toDto: (r) => ({ id: r.Id, type: r.Type, institute: r.Institute, title: r.Title }),
    orderBy: [{ column: 'Institute', order: 'asc' }],
  },
  assets: {
    entity: 'EmployeeAsset',
    table: 'EmployeeAssets',
    schema: z.object({ type: zName(100), status: z.string().max(50).default('Assigned'), issuedDate: zOptDate, returnedDate: zOptDate }),
    toRow: (i) => ({ Type: i.type, Status: i.status, IssuedDate: d(i.issuedDate), ReturnedDate: d(i.returnedDate) }),
    toDto: (r) => ({
      id: r.Id, type: r.Type, status: r.Status, issuedDate: fmtDate(r.IssuedDate as Date), returnedDate: fmtDate(r.ReturnedDate as Date),
    }),
    orderBy: [{ column: 'IssuedDate', order: 'desc' }],
  },
  attachments: {
    entity: 'EmployeeAttachment',
    table: 'EmployeeAttachments',
    schema: z.object({ name: zName(300), description: zOptStr(500) }),
    toRow: (i) => ({ Name: i.name, Description: i.description ?? null }),
    toDto: (r) => ({ id: r.Id, name: r.Name, filePath: r.FilePath, description: r.Description }),
    orderBy: [{ column: 'Name', order: 'asc' }],
  },
  'misc-activities': {
    entity: 'EmployeeMisc',
    table: 'EmployeeMiscActivities',
    schema: z.object({ activity: zName(300), remarks: zOptStr(1000) }),
    toRow: (i) => ({ Activity: i.activity, Remarks: i.remarks ?? null }),
    toDto: (r) => ({ id: r.Id, activity: r.Activity, remarks: r.Remarks }),
    orderBy: [{ column: 'Activity', order: 'asc' }],
  },
};
