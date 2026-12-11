import { describe, expect, it } from 'vitest';
import { db } from '../src/db/knex.js';
import { completedYears, gratuityAmount } from '../src/modules/payroll/gratuity.js';
import { api, useCleanup } from './helpers.js';

useCleanup();

describe('gratuity (Payment of Gratuity Act 1983)', () => {
  it('counts completed years only', () => {
    expect(completedYears(new Date('2020-06-15'), new Date('2025-06-14'))).toBe(4);
    expect(completedYears(new Date('2020-06-15'), new Date('2025-06-15'))).toBe(5);
  });
  it('half a month per year, or 14 days of wages for daily-paid', () => {
    expect(gratuityAmount(6, 100_000, null, false)).toBe(300_000);
    expect(gratuityAmount(6, 0, 2_000, true)).toBe(6 * 14 * 2_000);
  });
  it('report flags short service', async () => {
    const rows = (await api.get('/payroll/gratuity?asOf=2026-12-31')).body as Array<{ completedYears: number; eligible: boolean; reason: string | null; amount: number }>;
    expect(Array.isArray(rows)).toBe(true);
    for (const r of rows) {
      if (r.completedYears < 5) expect(r).toMatchObject({ eligible: false, amount: 0 });
      if (r.eligible) expect(r.amount).toBeGreaterThan(0);
    }
  });
});

describe('OT from attendance and payroll month lock', () => {
  it('proposes OT by Act rules, approves it, and locks approved months', async () => {
    const [unit] = (await api.get('/organization/org-units')).body;
    const empId = (await api.post('/employees', {
      staffNo: 50000 + Math.floor(Math.random() * 9000), fullName: 'Vitest OT', nameWithInitials: 'V. OT', callingTitle: 'Mr',
      callingName: 'OT', dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'ot@example.com', joinedDate: '2020-01-01', orgUnitId: unit.id, basis: 'Permanent',
    })).body as number;
    const emp = (await api.get(`/employees/${empId}`)).body;
    await api.put(`/employees/${empId}`, { ...emp, payOT: true });

    // Monday 2097-03-04: 08:00–19:30 = 11.5 h − 1 h meal = 10.5 h worked → 2.5 h OT (8 h normal).
    // Sunday 2097-03-03: 08:00–12:10 = 4.17 h (no meal) → all 4 h OT (rounded down to half hours).
    for (const [t, dir] of [['2097-03-04T08:00', 'In'], ['2097-03-04T19:30', 'Out'], ['2097-03-03T08:00', 'In'], ['2097-03-03T12:10', 'Out']]) {
      expect((await api.post('/attendance/time-logs', { logDateTime: t, direction: dir, employeeId: empId })).status).toBe(200);
    }
    const proposals = ((await api.get('/payroll/approved-ot-hours/proposals?year=2097&month=3')).body as Array<{ employeeId: number; date: string; otHours: number; dayType: string }>)
      .filter((p) => p.employeeId === empId);
    expect(proposals).toEqual([
      expect.objectContaining({ date: '2097-03-03', otHours: 4, dayType: 'Sunday' }),
      expect.objectContaining({ date: '2097-03-04', otHours: 2.5, dayType: 'Working day' }),
    ]);
    const approved = await api.post('/payroll/approved-ot-hours/approve-proposals', { items: proposals.map((p) => ({ employeeId: empId, date: p.date, otHours: p.otHours })) });
    expect(approved.body).toEqual({ created: 2 });
    expect((await api.post('/payroll/approved-ot-hours/approve-proposals', { items: [{ employeeId: empId, date: '2097-03-04', otHours: 2.5 }] })).body).toEqual({ created: 0 });

    // Once March 2097 payroll is approved, its inputs are locked.
    const now = new Date();
    const [batchId] = await db('PayrollBatches').insert({
      BatchNumber: 'PB-2097-03-T', Year: 2097, Month: 3, Status: 4, TotalGross: 0, TotalDeductions: 0, TotalNet: 0, CreatedAt: now, CreatedBy: 'vitest', IsDeleted: false,
    }).returning('Id');
    const bid = (batchId as { Id: number }).Id ?? (batchId as unknown as number);
    // The lock is per employee: it applies once the employee is in an approved batch.
    await db('PayrollEntries').insert({
      PayrollBatchId: bid, EmployeeId: empId, BasicSalary: 0, TotalAllowances: 0, GrossSalary: 0, TotalDeductions: 0, NetSalary: 0,
      EPFEmployee: 0, EPFEmployer: 0, ETF: 0, IncomeTax: 0, OvertimePay: 0, NoPayDeduction: 0, LoanDeduction: 0, AdvanceDeduction: 0,
      CreatedAt: now, CreatedBy: 'vitest', IsDeleted: false,
    });
    const res = await api.post('/payroll/no-pay-adjustments', { employeeId: empId, year: 2097, month: 3, numberOfDays: 1 });
    expect(res.status).toBe(422);
    expect(res.body.errors.join(' ')).toMatch(/approved/);
    await db('PayrollEntries').where({ PayrollBatchId: bid }).delete();
    await db('PayrollBatches').where({ Id: bid }).delete();
    await db('ApprovedOTHours').where({ EmployeeId: empId }).delete();
  });
});

describe('payroll per company', () => {
  it('processes companies separately and never pays an employee twice in a month', async () => {
    const company = (await api.post('/organization/org-units', { name: 'Vitest Pay Co', abbreviation: 'VPC', isCompany: true, labourAct: 'ShopAndOffice' })).body as number;
    const empId = (await api.post('/employees', {
      staffNo: 40000 + Math.floor(Math.random() * 9000), fullName: 'Vitest Pay', nameWithInitials: 'V. Pay', callingTitle: 'Mr',
      callingName: 'Pay', dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'pay@example.com', joinedDate: '2020-01-01', orgUnitId: company, basis: 'Permanent',
    })).body as number;

    const res = await api.post('/payroll/salary-batches/process', { year: 2096, month: 5, companyId: company });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const id = res.body as number;
    const entries = await db('PayrollEntries').where({ PayrollBatchId: id }).select('EmployeeId');
    expect(entries.map((e: { EmployeeId: number }) => e.EmployeeId)).toEqual([empId]);

    // Same company again, or every company, overlaps the batch just made.
    expect((await api.post('/payroll/salary-batches/process', { year: 2096, month: 5, companyId: company })).status).toBe(422);
    const all = await api.post('/payroll/salary-batches/process', { year: 2096, month: 5 });
    expect(all.status).toBe(422);
    expect(all.body.errors.join(' ')).toMatch(/already in the 2096-05 payroll/);

    const listed = (await api.get(`/payroll/salary-batches?from=2096-05-01&to=2096-05-31&companyId=${company}`)).body;
    expect(listed).toEqual([expect.objectContaining({ id, company: 'Vitest Pay Co' })]);

    // A unit that is not a company is refused.
    const dept = (await api.post('/organization/org-units', { name: 'Vitest Pay Dept', abbreviation: 'VPD', parentOrgUnitId: company })).body as number;
    expect((await api.post('/payroll/salary-batches/process', { year: 2096, month: 6, companyId: dept })).status).toBe(422);

    await db('PayrollEntries').where({ PayrollBatchId: id }).delete();
    await db('PayrollBatches').where({ Id: id }).delete();
  });
});

describe('statutory returns from approved payroll', () => {
  it('EPF, ETF, R4, APIT T-10 and the compliance calendar', async () => {
    const company = (await api.post('/organization/org-units', { name: 'Vitest Stat Co', abbreviation: 'VSC', isCompany: true, labourAct: 'ShopAndOffice' })).body as number;
    const empId = (await api.post('/employees', {
      staffNo: 30000 + Math.floor(Math.random() * 9000), fullName: 'Vitest Stat', nameWithInitials: 'V. Stat', callingTitle: 'Mr',
      callingName: 'Stat', dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'stat@example.com', joinedDate: '2020-01-01', orgUnitId: company, basis: 'Permanent',
    })).body as number;
    const emp = (await api.get(`/employees/${empId}`)).body;
    await api.put(`/employees/${empId}`, { ...emp, basicSalary: 250000, epf: true, etf: true, payee: true, nicNo: '199012345678' });

    const id = (await api.post('/payroll/salary-batches/process', { year: 2094, month: 5, companyId: company })).body as number;
    const q = `year=2094&month=5&companyId=${company}`;
    expect((await api.get(`/payroll/statutory/epf?${q}`)).body.lines).toEqual([]); // not approved yet
    await api.post(`/payroll/salary-batches/${id}/approve`);

    const epf = (await api.get(`/payroll/statutory/epf?${q}`)).body;
    expect(epf.lines).toEqual([expect.objectContaining({
      employeeId: empId, nic: '199012345678', totalEarnings: 250000, employeeContribution: 20000, employerContribution: 30000, totalContribution: 50000, missing: ['EPF member no'],
    })]);
    expect(epf.totals.totalContribution).toBe(50000);
    expect((await api.get(`/payroll/statutory/etf?${q}`)).body.lines[0]).toMatchObject({ totalEarnings: 250000, contribution: 7500 });
    expect((await api.get(`/payroll/statutory/etf-r4?year=2094&half=1&companyId=${company}`)).body.lines[0]).toMatchObject({ months: 1, contribution: 7500 });
    const apit = (await api.get(`/payroll/statutory/apit?year=2094&companyId=${company}`)).body;
    expect(apit.yearOfAssessment).toBe('2094/95');
    expect(apit.lines[0]).toMatchObject({ employmentIncome: 250000, months: 1 });
    expect(apit.lines[0].taxDeducted).toBeGreaterThan(0);

    const csv = await api.get(`/payroll/statutory/epf?${q}&format=csv`);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text.split('\r\n')[0]).toBe('Staff No,Name,NIC,EPF Member No,Total Earnings,Employee 8%,Employer 12%,Total');

    const cal = (await api.get('/payroll/statutory/calendar?year=2094&month=6')).body as Array<{ key: string; due: string }>;
    expect(cal.map((c) => c.key)).toEqual(['payroll', 'apit', 'epf', 'etf', 'etf-r4']);
    expect(cal.find((c) => c.key === 'apit')!.due).toBe('2094-07-15');
    expect(cal.find((c) => c.key === 'epf')!.due).toBe('2094-07-31');

    await db('PayrollEntries').where({ PayrollBatchId: id }).delete();
    await db('PayrollBatches').where({ Id: id }).delete();
  });
});

describe('payroll anomaly check before approval', () => {
  it('flags minimum wage and net pay jumps, and needs acknowledgement for critical issues', async () => {
    const company = (await api.post('/organization/org-units', { name: 'Vitest Anom Co', abbreviation: 'VAC', isCompany: true, labourAct: 'ShopAndOffice' })).body as number;
    const empId = (await api.post('/employees', {
      staffNo: 20000 + Math.floor(Math.random() * 9000), fullName: 'Vitest Anom', nameWithInitials: 'V. Anom', callingTitle: 'Mr',
      callingName: 'Anom', dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'anom@example.com', joinedDate: '2020-01-01', orgUnitId: company, basis: 'Permanent',
    })).body as number;
    const emp = (await api.get(`/employees/${empId}`)).body;
    await api.put(`/employees/${empId}`, { ...emp, basicSalary: 15000 });

    const m1 = (await api.post('/payroll/salary-batches/process', { year: 2093, month: 1, companyId: company })).body as number;
    const a1 = (await api.get(`/payroll/salary-batches/${m1}/anomalies`)).body;
    expect(a1.anomalies.map((a: { code: string }) => a.code)).toEqual(['min-wage', 'new']);
    expect(a1.counts).toEqual({ critical: 1, warning: 0, info: 1 });
    expect((await api.post(`/payroll/salary-batches/${m1}/approve`, {})).status).toBe(422);
    expect((await api.post(`/payroll/salary-batches/${m1}/approve`, { acknowledgeCritical: true })).status).toBe(204);

    await api.put(`/employees/${empId}`, { ...emp, basicSalary: 60000 });
    const m2 = (await api.post('/payroll/salary-batches/process', { year: 2093, month: 2, companyId: company })).body as number;
    const a2 = (await api.get(`/payroll/salary-batches/${m2}/anomalies`)).body;
    expect(a2.counts.critical).toBe(0);
    const change = a2.anomalies.find((a: { code: string }) => a.code === 'net-change');
    expect(change.message).toMatch(/Net pay rose .*basic pay \+Rs 45,000\.00/);
    expect((await api.post(`/payroll/salary-batches/${m2}/approve`, {})).status).toBe(204);

    for (const id of [m1, m2]) {
      await db('PayrollEntries').where({ PayrollBatchId: id }).delete();
      await db('PayrollBatches').where({ Id: id }).delete();
    }
  });
});
