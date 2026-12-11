import { describe, expect, it } from 'vitest';
import { db } from '../src/db/knex.js';
import type { LabourRule } from '../src/lib/labourAct.js';
import { calculateEarnings, monthlyAPIT } from '../src/modules/payroll/payCalculation.js';
import { api, useCleanup } from './helpers.js';

useCleanup();

const shopAndOffice: LabourRule = {
  id: 1, labourAct: 1, name: 'S&O', payAsDailyWage: false, normalHoursPerDay: 8, normalHoursPerWeek: 45,
  monthlyHourDivisor: 240, noPayDayDivisor: 30, otMultiplier: 1.5, holidayMultiplier: 2, maxOTHoursPerWeek: 12,
  annualLeaveDays: 14, casualLeaveDays: 7, sickLeaveDays: 0, proRataFirstYear: true,
};
const wagesBoard: LabourRule = { ...shopAndOffice, id: 2, labourAct: 2, payAsDailyWage: true, noPayDayDivisor: 25, maxOTHoursPerWeek: null };
const emp = { basicSalary: 48_000, payAsDailyWage: false, dailyWage: null, payOT: true, holidayOT: true, customOTRate: false, otRate1: null, otRate2: null };

describe('pay calculation by Labour Act', () => {
  it('Shop and Office: hourly = basic / 240, OT × 1.5, holiday OT × holiday rate, weekly cap', () => {
    const r = calculateEarnings(emp, shopAndOffice, 2, [
      { date: '2098-03-03', hours: 10 }, { date: '2098-03-04', hours: 5 }, // same week: capped at 12
      { date: '2098-03-10', hours: 4 }, // holiday
    ], new Set(['2098-03-10']));
    expect(r.hourlyRate).toBe(200);
    expect(r.noPayDeduction).toBe(3200); // 48000 / 30 × 2
    expect(r.normalOTHours).toBe(12);
    expect(r.holidayOTHours).toBe(4);
    expect(r.overtimePay).toBe(200 * (12 * 1.5 + 4 * 2));
  });

  it('Wages Board: daily wage × payable days, no separate no-pay, hourly = wage / 8', () => {
    const r = calculateEarnings({ ...emp, dailyWage: 2000 }, wagesBoard, 3, [{ date: '2098-03-02', hours: 20 }], new Set());
    expect(r.basicEarnings).toBe(2000 * 22);
    expect(r.noPayDeduction).toBe(0);
    expect(r.overtimePay).toBe(250 * 20 * 1.5); // no weekly cap
  });

  it('no OT is paid when the employee is not on OT', () => {
    expect(calculateEarnings({ ...emp, payOT: false }, shopAndOffice, 0, [{ date: '2098-03-02', hours: 5 }], new Set()).overtimePay).toBe(0);
  });
});

describe('APIT (from 1 April 2025)', () => {
  it('applies the monthly relief and progressive slabs', () => {
    expect(monthlyAPIT(150_000)).toBe(0);
    expect(monthlyAPIT(200_000)).toBe(3000); // 50,000 × 6 %
    expect(monthlyAPIT(233_333.33)).toBe(5000); // full 6 % slab
    expect(monthlyAPIT(275_000)).toBe(round(5000 + 41_666.67 * 0.18));
    expect(monthlyAPIT(500_000)).toBe(round(5000 + 41_666.67 * (0.18 + 0.24 + 0.30) + (500_000 - 358_333.33) * 0.36));
  });
});
const round = (n: number) => Math.round(n * 100) / 100;

describe('Labour Act flow', () => {
  it('company Act drives employees, leave entitlements and payroll', async () => {
    // Rule profile for a wages board trade.
    const ruleId = (await api.post('/organization/labour-act-rules', {
      labourAct: 'WagesBoard', trade: 'Vitest trade', name: 'Vitest WB', payAsDailyWage: false,
      normalHoursPerDay: 8, normalHoursPerWeek: 48, monthlyHourDivisor: 200, noPayDayDivisor: 25, otMultiplier: 2,
      holidayMultiplier: 3, maxOTHoursPerWeek: null, annualLeaveDays: 10, casualLeaveDays: 5, sickLeaveDays: 3, proRataFirstYear: true,
    })).body as number;
    expect(typeof ruleId).toBe('number');

    // Company (Shop and Office) with a department below it, and an employee in the department.
    const company = (await api.post('/organization/org-units', { name: 'Vitest Co', abbreviation: 'VCO', isCompany: true, labourAct: 'ShopAndOffice' })).body as number;
    const dept = (await api.post('/organization/org-units', { name: 'Vitest Dept', abbreviation: 'VDP', parentOrgUnitId: company })).body as number;
    const createdEmp = await api.post('/employees', {
      staffNo: 80000 + Math.floor(Math.random() * 9000), fullName: 'Vitest Act', nameWithInitials: 'V. Act', callingTitle: 'Mr',
      callingName: 'Act', dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'act@example.com', joinedDate: '2025-07-01', orgUnitId: dept, basis: 'Permanent',
    });
    expect(createdEmp.status, JSON.stringify(createdEmp.body)).toBe(201);
    const empId = createdEmp.body as number;
    expect((await api.get(`/employees/${empId}`)).body.salaryMethod).toBe('ShopAndOffice');

    // A profile of another Act is refused; switching the company to Wages Board moves the employee with it.
    expect((await api.put(`/organization/org-units/${company}`, { name: 'Vitest Co', abbreviation: 'VCO', isCompany: true, labourAct: 'ShopAndOffice', labourActRuleId: ruleId })).status).toBe(422);
    expect((await api.put(`/organization/org-units/${company}`, { name: 'Vitest Co', abbreviation: 'VCO', isCompany: true, labourAct: 'WagesBoard', labourActRuleId: ruleId })).status).toBe(204);
    const emp = (await api.get(`/employees/${empId}`)).body;
    expect(emp.salaryMethod).toBe('WagesBoard');

    // Sending a different Act on the employee is ignored: the company decides.
    expect((await api.put(`/employees/${empId}`, { ...emp, salaryMethod: 'ShopAndOffice', basicSalary: 40_000, payOT: true, epf: true, etf: true })).status).toBe(204);
    expect((await api.get(`/employees/${empId}`)).body.salaryMethod).toBe('WagesBoard');

    // Leave (Shop and Office rules): joined 1 July 2025 → no annual leave that year, casual 1 day per 2 months
    // (scaled to the profile's 5 days), sick pro-rata; the next year annual leave is the Jul–Sep share (7 of 14).
    const gen = (await api.post('/attendance/leave-entitlements/generate', { year: 2025, employeeId: empId })).body;
    expect(gen).toMatchObject({ employees: 1, created: 2 });
    const daysFor = async (y: number) => Object.fromEntries(
      ((await api.get(`/attendance/leave-entitlements?employeeId=${empId}&year=${y}`)).body as Array<{ leaveTypeName: string; daysEntitled: number }>)
        .map((x) => [x.leaveTypeName, Number(x.daysEntitled)]));
    expect(await daysFor(2025)).toEqual({ 'Casual Leave': 2, 'Sick Leave': 1.5 });
    expect((await api.post('/attendance/leave-entitlements/generate', { year: 2025, employeeId: empId })).body).toMatchObject({ created: 0, updated: 2 });
    await api.post('/attendance/leave-entitlements/generate', { year: 2026, employeeId: empId });
    expect(await daysFor(2026)).toEqual({ 'Annual Leave': 5, 'Casual Leave': 5, 'Sick Leave': 3 });

    // Payroll for the company's pay group uses the profile: OT 4 h × (40000 / 200) × 2.
    const payGroupId = (await api.post('/payroll/pay-groups', { name: 'Vitest PG', companyId: company })).body;
    const pg = typeof payGroupId === 'number' ? payGroupId : payGroupId.id;
    const cur = (await api.get(`/employees/${empId}`)).body;
    expect((await api.put(`/employees/${empId}`, { ...cur, payGroupId: pg })).status).toBe(204);
    expect((await api.post('/payroll/approved-ot-hours', { employeeId: empId, date: '2098-08-04', maxOTHours: 4 })).status).toBeLessThan(300);
    const batch = await api.post('/payroll/salary-batches/process', { year: 2098, month: 8, payGroupId: pg });
    expect(batch.status).toBe(200);
    const entries = await db('PayrollEntries').where({ PayrollBatchId: batch.body });
    expect(entries).toHaveLength(1);
    expect(Number(entries[0].OvertimePay)).toBe(1600);
    expect(Number(entries[0].EPFEmployee)).toBe(3200); // 8 % of 40000; OT is not EPF-liable
    await db('PayrollEntries').where({ PayrollBatchId: batch.body }).delete();
    await db('PayrollBatches').where({ Id: batch.body }).delete();
    await db('Employees').where({ Id: empId }).update({ PayGroupId: null });
    await db('OrgUnits').whereIn('Id', [company, dept]).update({ LabourActRuleId: null });
  });
});
