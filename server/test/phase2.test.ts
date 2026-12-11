import { describe, expect, it } from 'vitest';
import { db } from '../src/db/knex.js';
import { api, useCleanup } from './helpers.js';

useCleanup();

async function makeEmployee(tag: string, extra: Record<string, unknown> = {}) {
  const company = (await api.post('/organization/org-units', { name: `Vitest ${tag} Co`, abbreviation: tag.slice(0, 3).toUpperCase(), isCompany: true, labourAct: 'ShopAndOffice' })).body as number;
  const staffNo = 12000 + Math.floor(Math.random() * 8000);
  const id = (await api.post('/employees', {
    staffNo, fullName: `Vitest ${tag}`, nameWithInitials: `V. ${tag}`, callingTitle: 'Mr', callingName: tag, dateOfBirth: '1990-01-01', gender: 'Male',
    workEmail: `${tag.toLowerCase()}@example.com`, joinedDate: '2015-01-01', orgUnitId: company, basis: 'Permanent',
  })).body as number;
  const emp = (await api.get(`/employees/${id}`)).body;
  await api.put(`/employees/${id}`, { ...emp, basicSalary: 100000, epf: true, etf: true, ...extra });
  return { company, staffNo, id };
}

describe('cost planner', () => {
  it('adds EPF/ETF to the increment and raises gratuity with salary', async () => {
    const { company } = await makeEmployee('Plan');
    const r = (await api.post('/payroll/cost-planner', { increasePercent: 10, increaseAmount: 0, companyId: company })).body;
    expect(r.total).toMatchObject({ employees: 1, basicNow: 100000, basicNew: 110000, annualNow: 12 * 115000, annualNew: 12 * 126500, annualIncrease: 12 * 11500 });
    expect(r.total.gratuityNew).toBeGreaterThan(r.total.gratuityNow);
    const min = (await api.post('/payroll/cost-planner', { increasePercent: 0, increaseAmount: 0, minimumBasic: 150000, companyId: company })).body;
    expect(min.total).toMatchObject({ raisedToMinimum: 1, basicNew: 150000 });
  });
});

describe('attendance anomalies', () => {
  it('flags missing punches and OT above punches', async () => {
    const { id } = await makeEmployee('Att', { payOT: true });
    await api.post('/attendance/time-logs', { logDateTime: '2091-05-06T08:00', direction: 'In', employeeId: id });
    await api.post('/attendance/time-logs', { logDateTime: '2091-05-07T08:00', direction: 'In', employeeId: id });
    await api.post('/attendance/time-logs', { logDateTime: '2091-05-07T17:00', direction: 'Out', employeeId: id });
    await db('ApprovedOTHours').insert({ EmployeeId: id, Date: '2091-05-07', MaxOTHours: 4, CreatedAt: new Date(), CreatedBy: 'vitest', IsDeleted: false });
    const r = (await api.get('/attendance/anomalies?from=2091-05-01&to=2091-05-31')).body;
    const mine = r.anomalies.filter((a: { employeeId: number }) => a.employeeId === id).map((a: { code: string; date: string }) => `${a.code}@${a.date}`);
    expect(mine.sort()).toEqual(['missing-punch@2091-05-06', 'ot-exceeds-punches@2091-05-07']);
    expect((await api.get('/attendance/anomalies?from=2091-01-01&to=2091-12-31')).status).toBe(400);
    await db('ApprovedOTHours').where({ EmployeeId: id }).delete();
  });
});

describe('letters', () => {
  it('drafts from the employee record; AI rewrite needs AI enabled', async () => {
    const { staffNo } = await makeEmployee('Letter');
    const r = (await api.post('/ai/letters', { type: 'increment', staffNo, newSalary: 120000, effectiveDate: '2026-01-01' })).body;
    expect(r.ai).toBe(false);
    expect(r.text).toContain('from Rs. 100,000.00 to Rs. 120,000.00 per month with effect from 1 January 2026');
    expect(r.text).toContain('Vitest Letter Co');
    const types = (await api.get('/ai/letter-types')).body;
    expect(types.map((t: { key: string }) => t.key)).toContain('service');
    expect((await api.post('/ai/letters', { type: 'service', staffNo, aiInstructions: 'Sinhala' })).status).toBe(422);
  });
});
