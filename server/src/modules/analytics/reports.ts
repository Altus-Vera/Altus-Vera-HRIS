import type { Row } from '../../db/repository.js';
import type { Cell } from '../../lib/excel.js';
import {
  basisName,
  employmentStatusName,
  genderName,
  LeaveStatus,
  leaveStatusName,
  PaymentMethod,
} from '../../lib/enums.js';
import { fmtDayMonth, fmtDmy, fmtN2, MONTH_NAMES, today } from '../../lib/format.js';
import { analyticsRepository as repo, type ReportFilter } from './analytics.repository.js';
import { dailyPunches, hhmm } from './dailyAttendance.js';

export interface ReportResult {
  title: string;
  headers: string[];
  rows: Cell[][];
}

/** Query-string parameters, matched case-insensitively like the previous API. */
export type Params = (name: string) => string | undefined;

const int = (p: Params, name: string): number | undefined => {
  const v = p(name);
  if (v === undefined || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isInteger(n) ? n : undefined;
};
const yearOr = (p: Params) => int(p, 'year') ?? new Date().getFullYear();
const yn = (b: unknown) => (b ? 'Yes' : 'No');
const num = (v: unknown) => Number(v ?? 0);
const empty = (title: string): ReportResult => ({ title, headers: [], rows: [] });

const monthOf = (d: Date) => new Date(d).getUTCMonth() + 1;
const yearOf = (d: Date) => new Date(d).getUTCFullYear();
const inPeriod = (d: unknown, year: number, month?: number) =>
  !!d && yearOf(d as Date) === year && (month === undefined || monthOf(d as Date) === month);
const byDate = (col: string) => (a: Row, b: Row) => new Date(a[col] as Date).getTime() - new Date(b[col] as Date).getTime();
const byStaff = (a: Row, b: Row) => num(a.StaffNo) - num(b.StaffNo);

// ── Dynamic reports ─────────────────────────────────────────────────────────

async function birthdayList(p: Params): Promise<ReportResult> {
  const month = int(p, 'month');
  const rows = (await repo.employees({ activeOnly: true }))
    .filter((e) => month === undefined || monthOf(e.DateOfBirth as Date) === month)
    .sort((a, b) => {
      const da = new Date(a.DateOfBirth as Date);
      const dbb = new Date(b.DateOfBirth as Date);
      return da.getUTCMonth() - dbb.getUTCMonth() || da.getUTCDate() - dbb.getUTCDate();
    });
  return {
    title: 'Birthday List',
    headers: ['Staff No', 'Name with Initials', 'Date of Birth'],
    rows: rows.map((r) => [r.StaffNo as number, r.NameWithInitials as string, fmtDayMonth(r.DateOfBirth as Date)]),
  };
}

async function employeeDesignations(): Promise<ReportResult> {
  const rows = (await repo.employees({ activeOnly: true })).sort(byStaff);
  return {
    title: 'Employee Designations',
    headers: ['Staff No', 'Name', 'Org Unit', 'Designation'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Designation] as Cell[]),
  };
}

async function employeeGeneralMaster(p: Params): Promise<ReportResult> {
  const rows = (await repo.employees({ activeOnly: true, orgUnitId: int(p, 'OrgUnitId') })).sort(byStaff);
  return {
    title: 'Employee General Master',
    headers: ['Staff No', 'Name', 'NIC No', 'Org Unit', 'Department', 'Designation', 'Joined Date', 'Gender', 'Mobile'],
    rows: rows.map((r) => [
      r.StaffNo, r.NameWithInitials, r.NICNo ?? '', r.OrgUnit, r.Department, r.Designation,
      fmtDmy(r.JoinedDate as Date), genderName(r.Gender as number), r.MobilePhone ?? '',
    ] as Cell[]),
  };
}

async function employeeMasterWork(p: Params): Promise<ReportResult> {
  const rows = (await repo.employees({ activeOnly: true, orgUnitId: int(p, 'OrgUnitId'), departmentId: int(p, 'DepartmentId') })).sort(byStaff);
  return {
    title: 'Employee Master (Work)',
    headers: ['Staff No', 'Name', 'Org Unit', 'Department', 'Designation', 'Basis', 'Status', 'Joined Date', 'EPF', 'ETF'],
    rows: rows.map((r) => [
      r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Department, r.Designation, basisName(r.Basis as number),
      employmentStatusName(r.Status as number), fmtDmy(r.JoinedDate as Date), yn(r.EPF), yn(r.ETF),
    ] as Cell[]),
  };
}

async function newlyAppointed(): Promise<ReportResult> {
  const t = today();
  const cutoff = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 3, t.getUTCDate()));
  const rows = (await repo.employees({ activeOnly: true }))
    .filter((e) => new Date(e.JoinedDate as Date) >= cutoff)
    .sort((a, b) => byDate('JoinedDate')(b, a));
  return {
    title: 'Newly Appointed Employees',
    headers: ['Staff No', 'Name', 'Org Unit', 'Designation', 'Joined Date', 'Basis'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Designation, fmtDmy(r.JoinedDate as Date), basisName(r.Basis as number)] as Cell[]),
  };
}

async function timeSheet(p: Params): Promise<ReportResult> {
  const logs = await repo.timeLogs({ employeeId: int(p, 'EmployeeId'), month: int(p, 'Month'), year: new Date().getFullYear() });
  return {
    title: 'Time Sheet',
    headers: ['Staff No', 'Name', 'Date', 'In Time', 'Out Time'],
    rows: dailyPunches(logs).map((g) => [g.staffNo, g.name, g.date, hhmm(g.inTime), hhmm(g.outTime)]),
  };
}

async function variableDeductions(): Promise<ReportResult> {
  const rows = (await repo.employees({ activeOnly: true })).sort(byStaff);
  return {
    title: 'Variable Deductions',
    headers: ['Staff No', 'Name', 'Basic Salary', 'EPF', 'ETF', 'PAYE'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, fmtN2(num(r.BasicSalary)), yn(r.EPF), yn(r.ETF), yn(r.Payee)] as Cell[]),
  };
}

// ── Coded reports: workforce ────────────────────────────────────────────────

async function headCount(): Promise<ReportResult> {
  const [units, emps] = await Promise.all([repo.orgUnits(), repo.employees({ activeOnly: true })]);
  return {
    title: 'Head Count Report',
    headers: ['Org Unit', 'Head Count'],
    rows: units.map((u) => [u.Name as string, emps.filter((e) => e.OrgUnitId === u.Id).length]),
  };
}

async function departmentStrength(): Promise<ReportResult> {
  const [deps, emps] = await Promise.all([repo.departments(), repo.employees({ activeOnly: true })]);
  return {
    title: 'Department Strength',
    headers: ['Department', 'Head Count'],
    rows: deps.map((d) => [d.Name as string, emps.filter((e) => e.DepartmentId === d.Id).length]),
  };
}

async function employeeService(): Promise<ReportResult> {
  const t = today().getTime();
  const rows = (await repo.employees({ activeOnly: true })).sort(byDate('JoinedDate'));
  return {
    title: 'Employee Service Report',
    headers: ['Staff No', 'Name', 'Designation', 'Joined Date', 'Years of Service'],
    rows: rows.map((r) => {
      const years = (t - new Date(r.JoinedDate as Date).getTime()) / 86_400_000 / 365.25;
      return [r.StaffNo, r.NameWithInitials, r.Designation, fmtDmy(r.JoinedDate as Date), years.toFixed(1)] as Cell[];
    }),
  };
}

async function staffTurnover(p: Params): Promise<ReportResult> {
  const year = yearOr(p);
  const month = int(p, 'month');
  const rows = (await repo.employees())
    .filter((e) => e.IsResigned && inPeriod(e.ResignedDate, year, month))
    .sort(byDate('ResignedDate'));
  return {
    title: 'Staff Turnover Report',
    headers: ['Staff No', 'Name', 'Joined Date', 'Resigned Date'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, fmtDmy(r.JoinedDate as Date), fmtDmy(r.ResignedDate as Date)] as Cell[]),
  };
}

const dateMilestone = (title: string, col: string, label: string, activeOnly: boolean) => async (p: Params): Promise<ReportResult> => {
  const year = yearOr(p);
  const month = int(p, 'month');
  const rows = (await repo.employees({ activeOnly }))
    .filter((e) => inPeriod(e[col], year, month))
    .sort(byDate(col));
  return {
    title,
    headers: ['Staff No', 'Name', 'Designation', 'Joined Date', label],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.Designation, fmtDmy(r.JoinedDate as Date), fmtDmy(r[col] as Date)] as Cell[]),
  };
};

async function gradeWiseSalary(): Promise<ReportResult> {
  const groups = new Map<string, { count: number; total: number }>();
  for (const e of await repo.employees({ activeOnly: true })) {
    const key = (e.Grade as string) || 'Ungraded';
    const g = groups.get(key) ?? { count: 0, total: 0 };
    g.count++;
    g.total += num(e.BasicSalary);
    groups.set(key, g);
  }
  return {
    title: 'Grade Wise Salary',
    headers: ['Grade', 'Head Count', 'Total Basic Salary'],
    rows: [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, v.count, fmtN2(v.total)]),
  };
}

async function costCenterReport(p: Params): Promise<ReportResult> {
  const rows = (await repo.employees({ activeOnly: true, orgUnitId: int(p, 'OrgUnitId') })).sort(byStaff);
  return {
    title: 'Cost Center Report',
    headers: ['Staff No', 'Name', 'Org Unit', 'Cost Center', 'Basic Salary'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.OrgUnit, r.CostCenter, fmtN2(num(r.BasicSalary))] as Cell[]),
  };
}

async function incrementReport(p: Params): Promise<ReportResult> {
  const rows = (await repo.employees({ activeOnly: true, orgUnitId: int(p, 'OrgUnitId') })).sort(byStaff);
  return {
    title: 'Increment Report',
    headers: ['Staff No', 'Name', 'Org Unit', 'Designation', 'Basic Salary'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Designation, fmtN2(num(r.BasicSalary))] as Cell[]),
  };
}

// ── Coded reports: leave & attendance ───────────────────────────────────────

async function leaveBalance(p: Params): Promise<ReportResult> {
  const rows = await repo.leaveBalances(yearOr(p), true);
  return {
    title: 'Leave Balance Report',
    headers: ['Staff No', 'Name', 'Leave Type', 'Entitlement', 'Used', 'Balance'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.LeaveType, num(r.DaysEntitled), num(r.Used), num(r.DaysEntitled) - num(r.Used)] as Cell[]),
  };
}

async function leaveUsage(p: Params): Promise<ReportResult> {
  const rows = await repo.leaves({ year: yearOr(p), month: int(p, 'month') });
  return {
    title: 'Leave Usage Report',
    headers: ['Staff No', 'Name', 'Leave Type', 'Date', 'Days', 'Status'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.LeaveType, fmtDmy(r.Date as Date), num(r.LeaveDays), leaveStatusName(r.Status as number)] as Cell[]),
  };
}

async function absenteeism(p: Params): Promise<ReportResult> {
  const rows = await repo.leaves({ year: yearOr(p), month: int(p, 'month'), status: LeaveStatus.Approved });
  return {
    title: 'Absenteeism Report',
    headers: ['Staff No', 'Name', 'Leave Type', 'Date', 'Days'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.LeaveType, fmtDmy(r.Date as Date), num(r.LeaveDays)] as Cell[]),
  };
}

async function attendanceRegister(p: Params): Promise<ReportResult> {
  const logs = await repo.timeLogs({ year: yearOr(p), month: int(p, 'month') });
  return {
    title: 'Attendance Register',
    headers: ['Staff No', 'Name', 'Date', 'In Time', 'Out Time', 'Worked Hours'],
    rows: dailyPunches(logs).map((g) => {
      let worked = '-';
      if (g.inTime && g.outTime) {
        const mins = Math.trunc((g.outTime.getTime() - g.inTime.getTime()) / 60_000);
        worked = `${Math.trunc(mins / 60)}h ${mins % 60}m`;
      }
      return [g.staffNo, g.name, g.date, hhmm(g.inTime), hhmm(g.outTime), worked];
    }),
  };
}

async function lateArrivals(p: Params): Promise<ReportResult> {
  const logs = (await repo.timeLogs({ year: yearOr(p), month: int(p, 'month'), direction: 'In' })).filter((l) => {
    const t = new Date(l.LogDateTime as Date);
    return t.getUTCHours() > 9 || (t.getUTCHours() === 9 && t.getUTCMinutes() >= 15);
  });
  return {
    title: 'Late Arrivals Report',
    headers: ['Staff No', 'Name', 'Date', 'In Time'],
    rows: logs.map((l) => [l.StaffNo, l.NameWithInitials, fmtDmy(l.LogDateTime as Date), hhmm(new Date(l.LogDateTime as Date))] as Cell[]),
  };
}

async function earlyDeparture(p: Params): Promise<ReportResult> {
  const logs = (await repo.timeLogs({ year: yearOr(p), month: int(p, 'month'), direction: 'Out' })).filter(
    (l) => new Date(l.LogDateTime as Date).getUTCHours() < 17,
  );
  return {
    title: 'Early Departure Report',
    headers: ['Staff No', 'Name', 'Date', 'Out Time'],
    rows: logs.map((l) => [l.StaffNo, l.NameWithInitials, fmtDmy(l.LogDateTime as Date), hhmm(new Date(l.LogDateTime as Date))] as Cell[]),
  };
}

async function overtime(p: Params): Promise<ReportResult> {
  const STANDARD_HOURS = 8.5;
  const logs = await repo.timeLogs({ year: yearOr(p), month: int(p, 'month') });
  const rows: Cell[][] = [];
  for (const g of dailyPunches(logs)) {
    if (!g.inTime || !g.outTime) continue;
    const ot = (g.outTime.getTime() - g.inTime.getTime()) / 3_600_000 - STANDARD_HOURS;
    if (ot <= 0) continue;
    const h = Math.trunc(ot);
    rows.push([g.staffNo, g.name, g.date, `${h}h ${Math.trunc((ot - h) * 60)}m`]);
  }
  return { title: 'Overtime Report', headers: ['Staff No', 'Name', 'Date', 'OT Hours'], rows };
}

// ── Coded reports: payroll ──────────────────────────────────────────────────

const payrollRows = async (p: Params, extra: ReportFilter = {}) =>
  (await repo.payroll({ year: yearOr(p), month: int(p, 'month'), ...extra })).sort(byStaff);

async function paySlip(p: Params): Promise<ReportResult> {
  const rows = await payrollRows(p, { employeeId: int(p, 'EmployeeId') });
  return {
    title: 'Pay Slip',
    headers: ['Staff No', 'Name', 'Month', 'Gross Salary', 'Total Deductions', 'Net Salary'],
    rows: rows.map((r) => [
      r.StaffNo, r.NameWithInitials, MONTH_NAMES[num(r.Month) - 1], fmtN2(num(r.GrossSalary)), fmtN2(num(r.TotalDeductions)), fmtN2(num(r.NetSalary)),
    ] as Cell[]),
  };
}

async function salarySummary(p: Params): Promise<ReportResult> {
  const rows = await payrollRows(p);
  return {
    title: 'Salary Summary',
    headers: ['Staff No', 'Name', 'Org Unit', 'Gross Salary', 'Deductions', 'Net Salary'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.OrgUnit, fmtN2(num(r.GrossSalary)), fmtN2(num(r.TotalDeductions)), fmtN2(num(r.NetSalary))] as Cell[]),
  };
}

async function epfReport(p: Params): Promise<ReportResult> {
  const rows = (await payrollRows(p)).filter((r) => r.EPF);
  return {
    title: 'EPF Report',
    headers: ['Staff No', 'EPF No', 'Name', 'Gross Salary', 'Employee EPF (8%)', 'Employer EPF (12%)', 'Total EPF'],
    rows: rows.map((r) => [
      r.StaffNo, r.EPFNo ?? '', r.NameWithInitials, fmtN2(num(r.GrossSalary)), fmtN2(num(r.EPFEmployee)), fmtN2(num(r.EPFEmployer)),
      fmtN2(num(r.EPFEmployee) + num(r.EPFEmployer)),
    ] as Cell[]),
  };
}

async function etfReport(p: Params): Promise<ReportResult> {
  const rows = (await payrollRows(p)).filter((r) => r.ETF);
  return {
    title: 'ETF Report',
    headers: ['Staff No', 'Name', 'Gross Salary', 'ETF (3%)'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, fmtN2(num(r.GrossSalary)), fmtN2(num(r.ETFAmount))] as Cell[]),
  };
}

async function payeeTax(p: Params): Promise<ReportResult> {
  const rows = (await payrollRows(p)).filter((r) => r.Payee);
  return {
    title: 'PAYE Tax Report',
    headers: ['Staff No', 'Name', 'TIN No', 'Gross Salary', 'PAYE Tax'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, r.TINNo ?? '', fmtN2(num(r.GrossSalary)), fmtN2(num(r.IncomeTax))] as Cell[]),
  };
}

async function bankTransferList(p: Params): Promise<ReportResult> {
  const [rows, accounts] = await Promise.all([payrollRows(p), repo.activeBankAccounts()]);
  const out: Cell[][] = [];
  for (const r of rows.filter((x) => x.PaymentMethod === PaymentMethod.BankTransfer)) {
    const accs = accounts.filter((a) => a.EmployeeId === r.EmployeeId);
    for (const a of accs.length ? accs : [undefined]) {
      out.push([r.StaffNo as number, r.NameWithInitials as string, (a?.Bank as string) ?? '', (a?.AccountNo as string) ?? '', fmtN2(num(r.NetSalary))]);
    }
  }
  return { title: 'Bank Transfer List', headers: ['Staff No', 'Name', 'Bank', 'Account No', 'Net Salary'], rows: out };
}

async function cashSalaryList(p: Params): Promise<ReportResult> {
  const rows = (await payrollRows(p)).filter((r) => r.PaymentMethod === PaymentMethod.Cash);
  return {
    title: 'Cash Salary List',
    headers: ['Staff No', 'Name', 'Net Salary'],
    rows: rows.map((r) => [r.StaffNo, r.NameWithInitials, fmtN2(num(r.NetSalary))] as Cell[]),
  };
}

// ── Dispatch ────────────────────────────────────────────────────────────────

type Builder = (p: Params) => Promise<ReportResult>;

export const dynamicReports: Record<string, Builder> = {
  BirthdayListReport: birthdayList,
  EmployeeDesignations: employeeDesignations,
  EmployeeGeneralMaster: employeeGeneralMaster,
  EmployeeMasterWork: employeeMasterWork,
  NewlyAppointedEmployees: newlyAppointed,
  TimeSheet: timeSheet,
  VariableDeductions: variableDeductions,
};

export const codedReports: Record<string, Builder> = {
  PaySlip: paySlip,
  SalarySummary: salarySummary,
  EPFReport: epfReport,
  ETFReport: etfReport,
  PayeeTaxReport: payeeTax,
  HeadCountReport: headCount,
  StaffTurnoverReport: staffTurnover,
  EmployeeServiceReport: employeeService,
  AbsenteeismReport: absenteeism,
  LeaveBalanceReport: leaveBalance,
  LeaveUsageReport: leaveUsage,
  OvertimeReport: overtime,
  AttendanceRegister: attendanceRegister,
  LateArrivalsReport: lateArrivals,
  EarlyDepartureReport: earlyDeparture,
  CostCenterReport: costCenterReport,
  GradeWiseSalary: gradeWiseSalary,
  DepartmentStrength: departmentStrength,
  BankTransferList: bankTransferList,
  CashSalaryList: cashSalaryList,
  LoanStatementReport: async () => empty('Loan Statement Report'),
  IncrementReport: incrementReport,
  ConfirmationReport: dateMilestone('Confirmation Report', 'ProbationConfirmedDate', 'Confirmed Date', false),
  ContractExpiryReport: dateMilestone('Contract Expiry Report', 'ContractExpDate', 'Contract Expiry', true),
  ProbationExpiryReport: dateMilestone('Probation Expiry Report', 'ProbationExpDate', 'Probation Expiry', true),
};

export async function buildReport(kind: 'dynamic' | 'coded', name: string, p: Params): Promise<ReportResult> {
  const table = kind === 'dynamic' ? dynamicReports : codedReports;
  const builder = Object.hasOwn(table, name) ? table[name] : undefined;
  return builder ? builder(p) : empty(name);
}

