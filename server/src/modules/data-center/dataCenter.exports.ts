import type { Cell } from '../../lib/excel.js';
import { basisName, employmentStatusName, genderName, leaveStatusName, paymentMethodName } from '../../lib/enums.js';
import { fmtDmy, MONTH_NAMES } from '../../lib/format.js';
import { analyticsRepository as repo } from '../analytics/analytics.repository.js';
import { dailyPunches, hhmm } from '../analytics/dailyAttendance.js';
import { tryDate, tryInt } from './parsing.js';

export interface ExportSheet {
  name: string;
  headers: string[];
  rows: Cell[][];
}

type Query = (name: string) => string | undefined;

const yn = (b: unknown) => (b ? 'Yes' : 'No');
const num = (v: unknown) => Number(v ?? 0);
const pad = (n: number) => String(n).padStart(2, '0');
const byStaff = (a: Record<string, unknown>, b: Record<string, unknown>) => num(a.StaffNo) - num(b.StaffNo);

const logFilter = (q: Query) => ({ from: tryDate(q('startDate')), to: tryDate(q('endDate')), staffNo: q('staffNo') || undefined });

export const exportDefs: Record<string, (q: Query) => Promise<ExportSheet>> = {
  async employees() {
    const rows = (await repo.employees()).sort(byStaff);
    return {
      name: 'Employees',
      headers: [
        'Staff No', 'Name with Initials', 'Full Name', 'NIC No', 'Passport No', 'Org Unit', 'Department', 'Designation', 'Grade',
        'Gender', 'Date of Birth', 'Joined Date', 'Employment Basis', 'Status', 'Work Email', 'Mobile Phone', 'EPF', 'ETF', 'PAYE',
        'EPF No', 'Basic Salary', 'Active',
      ],
      rows: rows.map((r) => [
        r.StaffNo, r.NameWithInitials, r.FullName, r.NICNo ?? '', r.PassportNo ?? '', r.OrgUnit, r.Department, r.Designation, r.Grade,
        genderName(r.Gender as number), fmtDmy(r.DateOfBirth as Date), fmtDmy(r.JoinedDate as Date),
        basisName(r.Basis as number), employmentStatusName(r.Status as number), r.WorkEmail, r.MobilePhone ?? '',
        yn(r.EPF), yn(r.ETF), yn(r.Payee), r.EPFNo ?? '', num(r.BasicSalary), yn(r.IsActive),
      ] as Cell[]),
    };
  },

  async 'time-logs'(q) {
    const logs = await repo.timeLogs(logFilter(q));
    return {
      name: 'Time_Logs',
      headers: ['Staff No', 'Name', 'Log Date', 'Log Time', 'Direction', 'Machine Number'],
      rows: logs.map((l) => {
        const t = new Date(l.LogDateTime as Date);
        return [l.StaffNo, l.NameWithInitials, fmtDmy(t), `${hhmm(t)}:${pad(t.getUTCSeconds())}`, l.Direction, l.MachineNumber ?? ''] as Cell[];
      }),
    };
  },

  async attendance(q) {
    const logs = await repo.timeLogs(logFilter(q));
    return {
      name: 'Attendance',
      headers: ['Staff No', 'Name', 'Date', 'In Time', 'Out Time', 'Worked Hours'],
      rows: dailyPunches(logs).map((g) => {
        const worked = g.inTime && g.outTime ? ((g.outTime.getTime() - g.inTime.getTime()) / 3_600_000).toFixed(2) : '-';
        return [g.staffNo, g.name, g.date, hhmm(g.inTime), hhmm(g.outTime), worked];
      }),
    };
  },

  async 'leave-balances'(q) {
    const year = tryInt(q('year')) ?? new Date().getFullYear();
    const rows = await repo.leaveBalances(year, false);
    return {
      name: `Leave_Balances_${year}`,
      headers: ['Staff No', 'Name', 'Leave Type', 'Entitlement (Days)', 'Used (Days)', 'Balance (Days)', 'Start Date', 'End Date'],
      rows: rows.map((r) => [
        r.StaffNo, r.NameWithInitials, r.LeaveType, num(r.DaysEntitled), num(r.Used), num(r.DaysEntitled) - num(r.Used),
        fmtDmy(r.StartDate as Date), fmtDmy(r.EndDate as Date),
      ] as Cell[]),
    };
  },

  async 'leave-usage'(q) {
    const rows = await repo.leaves({ year: tryInt(q('year')) ?? new Date().getFullYear(), month: tryInt(q('month')) });
    return {
      name: 'Leave_Usage',
      headers: ['Staff No', 'Name', 'Leave Type', 'Date', 'Days', 'Status'],
      rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.LeaveType, fmtDmy(r.Date as Date), num(r.LeaveDays), leaveStatusName(r.Status as number)] as Cell[]),
    };
  },

  async 'salary-data'() {
    const rows = (await repo.employees({ activeOnly: true })).sort(byStaff);
    return {
      name: 'Salary_Data',
      headers: ['Staff No', 'Name', 'Org Unit', 'Designation', 'Grade', 'Basic Salary', 'Payment Method', 'EPF', 'ETF', 'PAYE'],
      rows: rows.map((r) => [
        r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Designation, r.Grade, num(r.BasicSalary), paymentMethodName(r.PaymentMethod as number),
        yn(r.EPF), yn(r.ETF), yn(r.Payee),
      ] as Cell[]),
    };
  },

  async 'payroll-summary'(q) {
    const year = tryInt(q('year')) ?? new Date().getFullYear();
    const month = tryInt(q('month'));
    const rows = await repo.payroll({ year, month });
    return {
      name: `Payroll_Summary_${month ? `${MONTH_NAMES[month - 1]}_${year}` : year}`,
      headers: [
        'Year', 'Month', 'Staff No', 'Name', 'Org Unit', 'Basic Salary', 'Total Allowances', 'Gross Salary',
        'Total Deductions', 'EPF (Employee)', 'EPF (Employer)', 'ETF', 'Income Tax', 'Net Salary',
      ],
      rows: rows.map((r) => [
        r.Year, MONTH_NAMES[num(r.Month) - 1], r.StaffNo, r.NameWithInitials, r.OrgUnit, num(r.BasicSalary), num(r.TotalAllowances),
        num(r.GrossSalary), num(r.TotalDeductions), num(r.EPFEmployee), num(r.EPFEmployer), num(r.ETFAmount), num(r.IncomeTax), num(r.NetSalary),
      ] as Cell[]),
    };
  },
};

export const templates: Record<string, [string, string[]]> = {
  'time-logs': ['TimeLogs_Import_Template', ['EmployeeId', 'LogDateTime (yyyy-MM-dd HH:mm:ss)', 'Direction (In/Out)', 'MachineNumber']],
  'leave-balances': ['LeaveBalances_Import_Template', ['EmployeeId', 'LeaveTypeId', 'DaysEntitled', 'StartDate (yyyy-MM-dd)', 'EndDate (yyyy-MM-dd)']],
  employees: ['Employees_Import_Template', [
    'StaffNo', 'FullName', 'NameWithInitials', 'CallingTitle (Mr/Mrs/Miss/Dr/Rev/Prof)', 'CallingName', 'DateOfBirth (yyyy-MM-dd)',
    'Gender (Male/Female/Other)', 'WorkEmail', 'JoinedDate (yyyy-MM-dd)', 'OrgUnitId', 'EmploymentBasis (Permanent/Contract/Casual)',
    'NICNo', 'MobilePhone', 'BasicSalary', 'EPF (true/false)', 'ETF (true/false)', 'Payee (true/false)', 'DesignationId', 'GradeId',
  ]],
  'bank-accounts': ['BankAccounts_Import_Template', ['StaffNo', 'Bank', 'Branch', 'AccountNo', 'AccountType']],
  dependents: ['Dependents_Import_Template', ['StaffNo', 'Name', 'Relationship', 'DateOfBirth (yyyy-MM-dd)', 'Telephone']],
  'emergency-contacts': ['EmergencyContacts_Import_Template', ['StaffNo', 'Name', 'Relationship', 'MobileNo', 'HomeTelNo', 'PriorityOrder']],
  qualifications: ['Qualifications_Import_Template', ['StaffNo', 'Type', 'Qualification', 'Year']],
  experiences: ['Experiences_Import_Template', ['StaffNo', 'Type', 'Company', 'Designation', 'StartDate (yyyy-MM-dd)', 'EndDate (yyyy-MM-dd)']],
  expertise: ['Expertise_Import_Template', ['StaffNo', 'Domain', 'Area', 'Description']],
  memberships: ['Memberships_Import_Template', ['StaffNo', 'Type', 'Institute', 'Title']],
  assets: ['Assets_Import_Template', ['StaffNo', 'Type', 'Status', 'IssuedDate (yyyy-MM-dd)', 'ReturnedDate (yyyy-MM-dd)']],
  'misc-activities': ['MiscActivities_Import_Template', ['StaffNo', 'Activity', 'Remarks']],
  leaves: ['Leaves_Import_Template', ['StaffNo', 'LeaveTypeCode', 'Date (yyyy-MM-dd)', 'LeaveDays', 'Reason']],
  'employee-holidays': ['EmployeeHolidays_Import_Template', ['StaffNo', 'Date (yyyy-MM-dd)', 'Description']],
};
