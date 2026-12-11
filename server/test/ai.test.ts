import { describe, expect, it } from 'vitest';
import { db } from '../src/db/knex.js';
import { HR_TOOLS, runHrTool } from '../src/modules/ai/hrTools.js';
import { api, useCleanup } from './helpers.js';

useCleanup();

describe('AI HR assistant', () => {
  it('is off unless enabled', async () => {
    expect((await api.get('/ai/status')).body).toEqual({ enabled: false });
    const res = await api.post('/ai/assistant', { question: 'Who is on leave today?' });
    expect(res.status).toBe(422);
  });

  it('tools answer from HR data without personal identifiers', async () => {
    const [unit] = (await api.get('/organization/org-units')).body;
    const staffNo = 10000 + Math.floor(Math.random() * 9000);
    await api.post('/employees', {
      staffNo, fullName: 'Vitest Ai Person', nameWithInitials: 'V. Ai', callingTitle: 'Mr', callingName: 'Ai',
      dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'ai@example.com', joinedDate: '2019-01-01', orgUnitId: unit.id, basis: 'Permanent', nicNo: '199099999999',
    });
    const found = (await runHrTool(db, 'search_employees', { query: 'Vitest Ai' })) as Array<Record<string, unknown>>;
    expect(found).toEqual([expect.objectContaining({ staffNo: String(staffNo), name: 'Vitest Ai Person' })]);
    const profile = (await runHrTool(db, 'employee_profile', { staffNo: String(staffNo) })) as Record<string, unknown>;
    expect(profile).toMatchObject({ staffNo: String(staffNo), gratuityEligible: true });
    expect(JSON.stringify(profile)).not.toContain('199099999999');
    expect(await runHrTool(db, 'headcount', {})).toBeTypeOf('object');
    expect(await runHrTool(db, 'leave_on_date', { date: 'bad' })).toEqual({ error: 'date must be YYYY-MM-DD' });
    expect(HR_TOOLS.map((t) => t.name)).toContain('probation_due');
    expect(Array.isArray(await runHrTool(db, 'probation_due', { days: 30 }))).toBe(true);
  });
});

describe('attrition risk', () => {
  it('scores new joiners and explains why', async () => {
    const company = (await api.post('/organization/org-units', { name: 'Vitest Risk Co', abbreviation: 'VRC', isCompany: true, labourAct: 'ShopAndOffice' })).body as number;
    const joined = new Date(Date.now() - 100 * 86_400_000).toISOString().slice(0, 10);
    const empId = (await api.post('/employees', {
      staffNo: 11000 + Math.floor(Math.random() * 8000), fullName: 'Vitest Risk', nameWithInitials: 'V. Risk', callingTitle: 'Mr', callingName: 'Risk',
      dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'risk@example.com', joinedDate: joined, orgUnitId: company, basis: 'Permanent',
    })).body as number;
    const rows = (await api.get(`/ai/attrition-risk?companyId=${company}`)).body as Array<{ employeeId: number; score: number; level: string; reasons: string[] }>;
    expect(rows).toEqual([expect.objectContaining({ employeeId: empId, score: 20, level: 'Low', reasons: ['Less than a year of service.'] })]);
  });
});
