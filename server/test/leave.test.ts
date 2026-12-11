import { describe, expect, it } from 'vitest';
import { earnedLeave } from '../src/modules/attendance/leaveRules.js';
import { api, useCleanup } from './helpers.js';

useCleanup();

describe('leave earned under the Shop and Office Act', () => {
  const full = { annual: 14, casual: 7, sick: 0 };
  it('annual leave is earned the year after joining, by quarter', () => {
    expect(earnedLeave(full, new Date('2025-02-10'), 2026, true).annual).toBe(14);
    expect(earnedLeave(full, new Date('2025-05-10'), 2026, true).annual).toBe(10);
    expect(earnedLeave(full, new Date('2025-08-10'), 2026, true).annual).toBe(7);
    expect(earnedLeave(full, new Date('2025-11-10'), 2026, true).annual).toBe(4);
    expect(earnedLeave(full, new Date('2025-11-10'), 2025, true).annual).toBe(0);
    expect(earnedLeave(full, new Date('2020-11-10'), 2026, true).annual).toBe(14);
  });
  it('casual leave in the joining year is one day per two completed months', () => {
    expect(earnedLeave(full, new Date('2026-01-01'), 2026, true).casual).toBe(6);
    expect(earnedLeave(full, new Date('2026-07-15'), 2026, true).casual).toBe(2);
    expect(earnedLeave(full, new Date('2025-07-15'), 2026, true).casual).toBe(7);
  });
  it('no pro-rata when the profile does not ask for it', () => {
    expect(earnedLeave(full, new Date('2026-07-15'), 2026, false)).toEqual(full);
  });
});

describe('leave application rules', () => {
  it('blocks Sundays, holidays, duplicates, missing balance and extra short leave', async () => {
    const [unit] = (await api.get('/organization/org-units')).body;
    const emp = (await api.post('/employees', {
      staffNo: 70000 + Math.floor(Math.random() * 9000), fullName: 'Vitest Leave', nameWithInitials: 'V. Leave', callingTitle: 'Miss',
      callingName: 'Leave', dateOfBirth: '1990-01-01', gender: 'Female', workEmail: 'leave@example.com', joinedDate: '2020-01-01', orgUnitId: unit.id, basis: 'Permanent',
    })).body as number;
    const types = (await api.get('/attendance/leave-types')).body as Array<{ id: number; code: string }>;
    const t = (code: string) => types.find((x) => x.code === code)!.id;
    const apply = (code: string, date: string, leaveDays = 1) => api.post('/attendance/leaves', { employeeId: emp, leaveTypeId: t(code), date, leaveDays });
    const error = async (p: Promise<{ status: number; body: { errors?: string[] } }>) => { const r = await p; expect(r.status).toBe(422); return r.body.errors!.join(' '); };

    // 2099-01-05 is a Monday, 2099-01-04 a Sunday.
    expect(await error(apply('AL', '2099-01-05'))).toMatch(/Not enough Annual Leave balance/);
    await api.post('/attendance/leave-entitlements', { employeeId: emp, leaveTypeId: t('AL'), startDate: '2099-01-01', endDate: '2099-12-31', daysEntitled: 1.5 });
    const first = await apply('AL', '2099-01-05');
    expect(first.status).toBe(200);
    expect(await error(apply('CL', '2099-01-05'))).toMatch(/already has 1 day/);
    expect(await error(apply('AL', '2099-01-06'))).toMatch(/0.5 day\(s\) left of 1.5/);
    expect((await apply('AL', '2099-01-06', 0.5)).status).toBe(200);
    expect(await error(apply('DL', '2099-01-04'))).toMatch(/Sunday/);
    expect(await error(apply('DL', '2099-01-07', 2))).toMatch(/0.5 \(half day\) or 1/);

    await api.post('/attendance/company-holidays', { date: '2099-01-08', description: 'Vitest Poya', isPoyaDay: true });
    expect(await error(apply('DL', '2099-01-08'))).toMatch(/holiday/);

    expect((await apply('STL', '2099-01-12', 0.25)).status).toBe(200);
    expect((await apply('STL', '2099-01-13', 0.25)).status).toBe(200);
    expect(await error(apply('STL', '2099-01-14', 0.25))).toMatch(/Only 2 short leaves/);

    // Approval re-checks the balance.
    const leaveId = first.body.id ?? first.body;
    expect((await api.post(`/attendance/leaves/${leaveId}/approve`)).status).toBeLessThan(300);
  });
});
