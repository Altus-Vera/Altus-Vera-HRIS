import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';
import { EmploymentStatus, LeaveStatus, PaymentMethod } from '../../lib/enums.js';
import { logger } from '../../lib/logger.js';
import { hashPassword } from '../../lib/password.js';
import { db } from '../knex.js';
import { insertRow, insertRows, live, type Row } from '../repository.js';
import { BANKS, COST_CENTERS, DEPARTMENTS, DESIGNATIONS, EMPLOYEES, GRADES, LEAVE_TYPES, LEAVES, ORG_UNITS, ROLES } from './data.js';

/**
 * Idempotent demo seed. Each block runs only when its data is missing, so it is safe to run
 * against a database that already holds data. Run `npm run migrate` first.
 */
const BY = 'seed';
const utc = (y: number, m: number, d: number, h = 0, min = 0) => new Date(Date.UTC(y, m - 1, d, h, min));
const dateOf = (s: string) => utc(Number(s.slice(0, 4)), Number(s.slice(5, 7)), Number(s.slice(8, 10)));
const round2 = (n: number) => Math.round(n * 100) / 100;

async function seedRolesAndAdmin() {
  for (const name of ROLES) {
    let role = await db('AspNetRoles').where('NormalizedName', name.toUpperCase()).first('Id');
    if (!role) {
      role = { Id: randomUUID() };
      await db('AspNetRoles').insert({ Id: role.Id, Name: name, NormalizedName: name.toUpperCase(), ConcurrencyStamp: randomUUID() });
      logger.info({ role: name }, 'Created role');
    }
    if (!(await db('UserRoles').where('AspNetRoleId', role.Id).first('Id'))) {
      await insertRow(db, 'UserRoles', { Name: name, IsSuperUser: name === 'Admin', AspNetRoleId: role.Id }, BY);
    }
  }

  const username = env.SEED_ADMIN_USERNAME;
  const email = env.SEED_ADMIN_EMAIL;
  if (await db('AspNetUsers').where('NormalizedUserName', username.toUpperCase()).first('Id')) return;
  if (!env.SEED_ADMIN_PASSWORD) {
    logger.warn('SEED_ADMIN_PASSWORD is not set; skipping the admin account.');
    return;
  }
  const userId = randomUUID();
  await db('AspNetUsers').insert({
    Id: userId, UserName: username, NormalizedUserName: username.toUpperCase(), Email: email, NormalizedEmail: email.toUpperCase(),
    EmailConfirmed: true, PasswordHash: await hashPassword(env.SEED_ADMIN_PASSWORD), SecurityStamp: randomUUID().replace(/-/g, '').toUpperCase(),
    ConcurrencyStamp: randomUUID(), PhoneNumberConfirmed: false, TwoFactorEnabled: false, LockoutEnabled: true, AccessFailedCount: 0,
  });
  const adminRole = await db('AspNetRoles').where('NormalizedName', 'ADMIN').first('Id');
  await db('AspNetUserRoles').insert({ UserId: userId, RoleId: adminRole.Id });
  const userRole = await db('UserRoles').where('AspNetRoleId', adminRole.Id).first('Id');
  await insertRow(db, 'UserProfiles', {
    AspNetUserId: userId, Name: 'Administrator', UserRoleId: userRole?.Id ?? null, IsActive: true, RestrictLoginTimes: false, ShowAllAttendanceData: true,
  }, BY);
  logger.info('Created admin account');
}

async function seedReferenceData() {
  if (!(await live(db, 'OrgUnits').where('Abbreviation', 'HO').first('Id'))) {
    for (const o of ORG_UNITS) {
      await insertRow(db, 'OrgUnits', {
        Name: o.name, Abbreviation: o.abbr, Address: o.address, PhoneNo: 'phone' in o ? o.phone : null, Email: o.email,
        IsActive: true, IsCompany: 'isCompany' in o,
      }, BY);
    }
  }
  const units = new Map((await live(db, 'OrgUnits').select('Id', 'Abbreviation')).map((u: Row) => [u.Abbreviation, u.Id]));
  const unit = (abbr: string) => units.get(abbr) as number;

  if (!(await live(db, 'Departments').where('Name', 'Software Development').first('Id'))) {
    await insertRows(db, 'Departments', DEPARTMENTS.map(([name, abbr]) => ({ Name: name, OrgUnitId: unit(abbr) })), BY);
  }
  if (!(await live(db, 'Designations').where('Code', 'CEO').first('Id'))) {
    await insertRows(db, 'Designations', DESIGNATIONS.map(([title, code, abbr]) => ({ Title: title, Code: code, OrgUnitId: unit(abbr) })), BY);
  }
  if (!(await live(db, 'Grades').where('Name', 'like', 'Grade A%').first('Id'))) {
    await insertRows(db, 'Grades', GRADES.map((name, i) => ({ Name: name, RankingOrder: i + 1 })), BY);
  }
  if (!(await live(db, 'CostCenters').where('Code', 'CC-IT').first('Id'))) {
    await insertRows(db, 'CostCenters', COST_CENTERS.map(([code, name, abbr]) => ({ Code: code, Name: name, OrgUnitId: unit(abbr) })), BY);
  }
  if (!(await live(db, 'LeaveTypes').where('Code', 'AL').first('Id'))) {
    await insertRows(db, 'LeaveTypes', LEAVE_TYPES.map(([name, code, short, mins]) => ({
      Name: name, Code: code, IsShortLeave: short, ShortLeaveMinutes: mins, IsActive: true,
    })), BY);
  }
}

async function seedEmployees() {
  if (await live(db, 'Employees').first('Id')) return;
  const byKey = async (table: string, key: string) => new Map((await live(db, table).select('Id', key)).map((r: Row) => [r[key], r.Id as number]));
  const [units, deps, desigs] = await Promise.all([byKey('OrgUnits', 'Abbreviation'), byKey('Departments', 'Name'), byKey('Designations', 'Code')]);
  const grades = (await live(db, 'Grades').select('Id', 'Name')) as Row[];
  const grade = (letter: string) => grades.find((g) => String(g.Name).startsWith(`Grade ${letter}`))?.Id ?? null;
  if (!units.get('HO') || !deps.get('Administration') || !desigs.get('CEO') || !grade('A')) {
    logger.warn('Reference data is not in the expected shape; skipping the employee seed.');
    return;
  }

  const ids: number[] = [];
  for (const [staffNo, full, initials, title, dob, gender, email, joined, abbr, basis, dep, desig, g, salary] of EMPLOYEES) {
    const isEPF = salary < 300000;
    ids.push(await insertRow(db, 'Employees', {
      EmployeeNumber: '', StaffNo: staffNo, FullName: full, NameWithInitials: initials, CallingTitle: title, CallingName: full.split(' ')[0],
      DateOfBirth: dateOf(dob), Gender: gender, WorkEmail: email, JoinedDate: dateOf(joined), OrgUnitId: units.get(abbr), Basis: basis,
      EPFNo: `EPF001${String(staffNo).padStart(3, '0')}`, NICNo: `NIC${String(staffNo).padStart(9, '0')}V`,
      LivingAddress: 'Colombo, Sri Lanka', PermanentAddress: 'Colombo, Sri Lanka', MobilePhone: `+9477${String(staffNo).padStart(7, '0')}`,
      DepartmentId: deps.get(dep), DesignationId: desigs.get(desig), GradeId: grade(g), SalaryGradeId: grade(g),
      Status: EmploymentStatus.Active, IsActive: true, MaritalStatus: 1, ProbationStatus: 2, StaffCategory: 1, ShiftType: 1, PunchMode: 1,
      SalaryMethod: 1, PaymentMethod: PaymentMethod.BankTransfer, OTMethod: 1, BasicSalary: salary, EPF: isEPF, ETF: isEPF, Payee: false,
      AllowWebAccess: false, CustomOTRate: false, DeductLate: false, DeductNoPay: false, FlexiHours: false, HolidayOT: false,
      IsResigned: false, PayAsDailyWage: false, PayEarlyOT: false, PayOT: false,
    }, BY));
  }

  await insertRows(db, 'EmployeeBankAccounts', ids.map((id, i) => ({
    EmployeeId: id, Bank: BANKS[i % BANKS.length], Branch: 'Colombo', AccountNo: `1234${String(id).padStart(6, '0')}`, AccountType: 'Savings', IsActive: true,
  })), BY);

  const year = new Date().getUTCFullYear();
  const types = new Map((await live(db, 'LeaveTypes').select('Id', 'Code')).map((t: Row) => [t.Code, t.Id as number]));
  const entitlements = ids.flatMap((id) => (
    [['AL', 14], ['SL', 7], ['CL', 7]] as const).map(([code, days]) => ({
    EmployeeId: id, LeaveTypeId: types.get(code), StartDate: utc(year, 1, 1), EndDate: utc(year, 12, 31), DaysEntitled: days,
  })));
  await insertRows(db, 'LeaveEntitlements', entitlements, BY);
  await insertRows(db, 'Leaves', LEAVES.map(([idx, code, m, d, days]) => ({
    EmployeeId: ids[idx], LeaveTypeId: types.get(code), Date: utc(year, m, d), LeaveDays: days, Reason: 'Personal reasons',
    Status: LeaveStatus.Approved, ApprovedByUserId: 'admin', ApprovedAt: new Date(),
  })), BY);
  logger.info({ employees: ids.length }, 'Seeded employees');
}

async function seedAttendance() {
  if (await live(db, 'TimeLogs').first('Id')) return;
  const ids = (await live(db, 'Employees').orderBy('StaffNo').select('Id')).map((r: Row) => r.Id as number);
  const now = new Date();
  const logs: Row[] = [];
  for (let offset = 59; offset >= 0; offset--) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
    if (day.getUTCDay() === 0 || day.getUTCDay() === 6) continue;
    for (const id of ids) {
      if ((id * 31 + offset * 7) % 10 === 0) continue; // ~90% attendance
      const inMin = 510 + ((id * 3 + offset * 2) % 50); // 08:30–09:19
      const outMin = 1020 + ((id * 5 + offset * 3) % 60); // 17:00–17:59
      const at = (mins: number) => new Date(day.getTime() + mins * 60_000);
      logs.push({ EmployeeId: id, LogDateTime: at(inMin), Direction: 'In', MachineNumber: 'M001', EnrollNumber: String(id), IsIgnored: false });
      logs.push({ EmployeeId: id, LogDateTime: at(outMin), Direction: 'Out', MachineNumber: 'M001', EnrollNumber: String(id), IsIgnored: false });
    }
  }
  await insertRows(db, 'TimeLogs', logs, BY);
  logger.info({ timeLogs: logs.length }, 'Seeded attendance');
}

async function seedPayroll() {
  if (await live(db, 'PayrollBatches').first('Id')) return;
  const emps = (await live(db, 'Employees').orderBy('StaffNo').select('Id', 'BasicSalary', 'EPF', 'ETF', 'Payee')) as Row[];
  const now = new Date();
  const year = now.getUTCFullYear();
  for (let month = 1; month <= Math.min(now.getUTCMonth() + 1, 10); month++) {
    const entries = emps.map((e) => {
      const basic = Number(e.BasicSalary);
      const allowances = round2(basic * 0.1);
      const gross = basic + allowances;
      const epfEmp = e.EPF ? round2(gross * 0.08) : 0;
      const epfEmpr = e.EPF ? round2(gross * 0.12) : 0;
      const etf = e.ETF ? round2(gross * 0.03) : 0;
      const tax = e.Payee ? round2(Math.max(0, (gross - 100000) * 0.06)) : 0;
      const deductions = round2(epfEmp + tax);
      return {
        EmployeeId: e.Id, BasicSalary: basic, TotalAllowances: allowances, GrossSalary: gross, TotalDeductions: deductions, NetSalary: round2(gross - deductions),
        EPFEmployee: epfEmp, EPFEmployer: epfEmpr, ETF: etf, IncomeTax: tax, OvertimePay: 0, NoPayDeduction: 0, LoanDeduction: 0, AdvanceDeduction: 0,
      };
    });
    const sum = (k: 'GrossSalary' | 'TotalDeductions' | 'NetSalary') => round2(entries.reduce((s, x) => s + x[k], 0));
    const batchId = await insertRow(db, 'PayrollBatches', {
      BatchNumber: `PB-${year}-${String(month).padStart(2, '0')}`, Year: year, Month: month, Status: 1,
      TotalGross: sum('GrossSalary'), TotalDeductions: sum('TotalDeductions'), TotalNet: sum('NetSalary'),
    }, BY);
    await insertRows(db, 'PayrollEntries', entries.map((x) => ({ ...x, PayrollBatchId: batchId })), BY);
  }
  logger.info('Seeded payroll batches');
}

try {
  await seedRolesAndAdmin();
  await seedReferenceData();
  await seedEmployees();
  await seedAttendance();
  await seedPayroll();
  logger.info('Seed complete');
} catch (err) {
  logger.error({ err }, 'Seed failed');
  process.exitCode = 1;
} finally {
  await db.destroy();
}
