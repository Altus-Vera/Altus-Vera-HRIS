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
    const res = await api.post('/payroll/no-pay-adjustments', { employeeId: empId, year: 2097, month: 3, numberOfDays: 1 });
    expect(res.status).toBe(422);
    expect(res.body.errors.join(' ')).toMatch(/approved/);
    await db('PayrollBatches').where({ Id: (batchId as { Id: number }).Id ?? batchId }).delete();
    await db('ApprovedOTHours').where({ EmployeeId: empId }).delete();
  });
});
