import { CallingTitle, EmploymentBasis, Gender, LeaveStatus } from '../../lib/enums.js';
import { newEmployeeRow } from '../employees/employees.service.js';
import { dataCenterRepository as repo } from './dataCenter.repository.js';
import { enumByName, nullIfEmpty, tryDate, tryDateTime, tryDecimal, tryInt } from './parsing.js';

export interface ImportResult {
  imported: number;
  skipped: number;
  updated?: number;
  total: number;
}

/** Handles one parsed row; returns what happened to it. */
type RowHandler = (c: string[], by: string) => Promise<'imported' | 'updated' | 'skipped'>;

export interface ImportDef {
  columns: number;
  handle: RowHandler;
  reportsUpdates?: boolean;
}

const blank = (s: string | undefined) => !s || !s.trim();

/** Rows keyed by staff number that add one child record when the employee exists. */
const child = (
  columns: number,
  required: number[],
  table: string,
  toRow: (c: string[]) => Record<string, unknown> | undefined,
): ImportDef => ({
  columns,
  async handle(c, by) {
    if (blank(c[0]) || required.some((i) => blank(c[i]))) return 'skipped';
    const employeeId = await repo.employeeIdByStaffNo(c[0]);
    if (!employeeId) return 'skipped';
    const row = toRow(c);
    if (!row) return 'skipped';
    await repo.insert(table, { EmployeeId: employeeId, ...row }, by);
    return 'imported';
  },
});

export const importDefs: Record<string, ImportDef> = {
  'time-logs': {
    columns: 4,
    async handle(c, by) {
      const employeeId = tryInt(c[0]) ?? 0;
      const at = tryDateTime(c[1]);
      if (!employeeId || !at) return 'skipped';
      if (await repo.exists('TimeLogs', { EmployeeId: employeeId, LogDateTime: at })) return 'skipped';
      if (!(await repo.exists('Employees', { Id: employeeId }))) return 'skipped';
      await repo.insert('TimeLogs', {
        EmployeeId: employeeId, LogDateTime: at, Direction: nullIfEmpty(c[2]) ?? 'In', MachineNumber: nullIfEmpty(c[3]),
        EnrollNumber: null, IsIgnored: false,
      }, by);
      return 'imported';
    },
  },

  'leave-balances': {
    columns: 5,
    reportsUpdates: true,
    async handle(c, by) {
      const employeeId = tryInt(c[0]) ?? 0;
      const leaveTypeId = tryInt(c[1]) ?? 0;
      const days = tryDecimal(c[2]) ?? 0;
      const start = tryDate(c[3]);
      const end = tryDate(c[4]) ?? new Date(Date.UTC(1, 0, 1));
      if (!employeeId || !leaveTypeId || !start) return 'skipped';
      const [emp, lt] = await Promise.all([repo.exists('Employees', { Id: employeeId }), repo.exists('LeaveTypes', { Id: leaveTypeId })]);
      if (!emp || !lt) return 'skipped';
      const row = { LeaveTypeId: leaveTypeId, StartDate: start, EndDate: end, DaysEntitled: days };
      const existing = await repo.first('LeaveEntitlements', { EmployeeId: employeeId, LeaveTypeId: leaveTypeId, StartDate: start });
      if (existing) {
        await repo.update('LeaveEntitlements', 'LeaveEntitlement', existing.Id as number, row, by);
        return 'updated';
      }
      await repo.insert('LeaveEntitlements', { EmployeeId: employeeId, ...row }, by);
      return 'imported';
    },
  },

  employees: {
    columns: 19,
    async handle(c, by) {
      const staffNo = tryInt(c[0]) ?? 0;
      const fullName = c[1];
      const joined = tryDate(c[8]);
      const orgUnitId = tryInt(c[9]) ?? 0;
      if (!staffNo || blank(fullName) || blank(c[7]) || !joined || !orgUnitId) return 'skipped';
      if (await repo.exists('Employees', { StaffNo: staffNo })) return 'skipped';
      if (!(await repo.exists('OrgUnits', { Id: orgUnitId }))) return 'skipped';
      const desig = tryInt(c[17]) ?? 0;
      const grade = tryInt(c[18]) ?? 0;
      const designationId = desig > 0 && (await repo.exists('Designations', { Id: desig })) ? desig : null;
      const gradeId = grade > 0 && (await repo.exists('Grades', { Id: grade })) ? grade : null;
      const callingName = nullIfEmpty(c[4]) ?? fullName.split(' ')[0];
      const base = newEmployeeRow({
        staffNo,
        fullName,
        nameWithInitials: nullIfEmpty(c[2]) ?? fullName,
        callingTitle: enumByName(CallingTitle, c[3], CallingTitle.Mr),
        callingName,
        dateOfBirth: '0001-01-01',
        gender: enumByName(Gender, c[6], Gender.Male),
        workEmail: c[7],
        joinedDate: '0001-01-01',
        orgUnitId,
        basis: enumByName(EmploymentBasis, c[10], EmploymentBasis.Permanent),
      });
      const bool = (s: string) => s.trim().toLowerCase() === 'true';
      await repo.insert('Employees', {
        ...base,
        DateOfBirth: tryDate(c[5]) ?? new Date(Date.UTC(1, 0, 1)),
        JoinedDate: joined,
        NICNo: nullIfEmpty(c[11]),
        MobilePhone: nullIfEmpty(c[12]),
        BasicSalary: tryDecimal(c[13]) ?? 0,
        EPF: bool(c[14]),
        ETF: bool(c[15]),
        Payee: bool(c[16]),
        DesignationId: designationId,
        GradeId: gradeId,
      }, by);
      return 'imported';
    },
  },

  'bank-accounts': {
    columns: 5,
    async handle(c, by) {
      if (blank(c[0]) || blank(c[1]) || blank(c[3])) return 'skipped';
      const employeeId = await repo.employeeIdByStaffNo(c[0]);
      if (!employeeId) return 'skipped';
      if (await repo.exists('EmployeeBankAccounts', { EmployeeId: employeeId, AccountNo: c[3] })) return 'skipped';
      await repo.insert('EmployeeBankAccounts', {
        EmployeeId: employeeId, Bank: c[1], Branch: c[2] ?? '', AccountNo: c[3], AccountType: c[4] || 'Savings', IsActive: true,
      }, by);
      return 'imported';
    },
  },

  dependents: child(5, [1], 'EmployeeDependents', (c) => ({
    Name: c[1], Relationship: c[2] ?? '', DateOfBirth: tryDate(c[3]) ?? null, Telephone: nullIfEmpty(c[4]),
  })),
  'emergency-contacts': child(6, [1], 'EmployeeEmergencyContacts', (c) => ({
    Name: c[1], Relationship: c[2] ?? '', MobileNo: nullIfEmpty(c[3]), HomeTelNo: nullIfEmpty(c[4]), PriorityOrder: tryInt(c[5]) ?? 1,
  })),
  qualifications: child(4, [2], 'EmployeeQualifications', (c) => ({ Type: c[1] ?? '', Qualification: c[2], Year: tryInt(c[3]) ?? null })),
  experiences: child(6, [2], 'EmployeeExperiences', (c) => ({
    Type: c[1] ?? '', Company: c[2], Designation: c[3] ?? '', StartDate: tryDate(c[4]) ?? null, EndDate: tryDate(c[5]) ?? null,
  })),
  expertise: child(4, [1], 'EmployeeExpertise', (c) => ({ Domain: c[1], Area: c[2] ?? '', Description: nullIfEmpty(c[3]) })),
  memberships: child(4, [2], 'EmployeeMemberships', (c) => ({ Type: c[1] ?? '', Institute: c[2], Title: c[3] ?? '' })),
  assets: child(5, [1], 'EmployeeAssets', (c) => ({
    Type: c[1], Status: c[2] || 'Assigned', IssuedDate: tryDate(c[3]) ?? null, ReturnedDate: tryDate(c[4]) ?? null,
  })),
  'misc-activities': child(3, [1], 'EmployeeMiscActivities', (c) => ({ Activity: c[1], Remarks: nullIfEmpty(c[2]) })),

  leaves: {
    columns: 5,
    async handle(c, by) {
      const date = tryDate(c[2]);
      if (blank(c[0]) || !date) return 'skipped';
      const days = tryDecimal(c[3]) ?? 1;
      const employeeId = await repo.employeeIdByStaffNo(c[0]);
      if (!employeeId) return 'skipped';
      const lt = await repo.first('LeaveTypes', { Code: c[1] });
      if (!lt) return 'skipped';
      if (await repo.exists('Leaves', { EmployeeId: employeeId, LeaveTypeId: lt.Id, Date: date })) return 'skipped';
      await repo.insert('Leaves', {
        EmployeeId: employeeId, LeaveTypeId: lt.Id, Date: date, LeaveDays: days, CoverPersonId: null,
        Reason: nullIfEmpty(c[4]), Status: LeaveStatus.Pending,
      }, by);
      return 'imported';
    },
  },

  'employee-holidays': {
    columns: 3,
    async handle(c, by) {
      const date = tryDate(c[1]);
      if (blank(c[0]) || !date) return 'skipped';
      const employeeId = await repo.employeeIdByStaffNo(c[0]);
      if (!employeeId) return 'skipped';
      if (await repo.exists('EmployeeHolidays', { EmployeeId: employeeId, Date: date })) return 'skipped';
      await repo.insert('EmployeeHolidays', { EmployeeId: employeeId, Date: date, Description: nullIfEmpty(c[2]) }, by);
      return 'imported';
    },
  },
};

export async function runImport(def: ImportDef, rows: string[][], by: string): Promise<ImportResult> {
  let imported = 0;
  let updated = 0;
  let skipped = 0;
  for (const r of rows) {
    const cells = [...r];
    while (cells.length < def.columns) cells.push('');
    const outcome = await def.handle(cells, by);
    if (outcome === 'imported') imported++;
    else if (outcome === 'updated') updated++;
    else skipped++;
  }
  return def.reportsUpdates
    ? { imported, updated, skipped, total: imported + updated + skipped }
    : { imported, skipped, total: imported + skipped };
}
