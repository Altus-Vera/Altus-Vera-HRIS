import { describe, expect, it } from 'vitest';
import { api, useCleanup } from './helpers.js';

useCleanup();

describe('lifecycle applications change the employee on approval', () => {
  it('promotion, confirmation and resignation', async () => {
    const [unit] = (await api.get('/organization/org-units')).body;
    const empId = (await api.post('/employees', {
      staffNo: 60000 + Math.floor(Math.random() * 9000), fullName: 'Vitest Life', nameWithInitials: 'V. Life', callingTitle: 'Mr',
      callingName: 'Life', dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'life@example.com', joinedDate: '2024-01-01', orgUnitId: unit.id, basis: 'Contract',
    })).body as number;
    const types = (await api.get('/lifecycle/application-types')).body as Array<{ id: number; name: string }>;
    const type = (n: string) => types.find((t) => t.name === n)!.id;
    const rres = (await api.post('/lifecycle/reasons', { name: 'Vitest reason' })).body;
    const reasonId = (rres.id ?? rres) as number;
    const dres = (await api.post('/employees/designations', { title: 'Vitest Senior', code: 'VSR', orgUnitId: unit.id })).body;
    const designationId = (dres.id ?? dres) as number;
    const base = { employeeId: empId, reasonId, date: '2025-01-10', effectiveDate: '2025-02-01' };

    // Invalid changes are refused up front.
    expect((await api.post('/lifecycle/applications', { ...base, typeId: type('Promotion'), changes: [{ fieldName: 'fullName', newValue: 'x' }] })).status).toBe(400);
    expect((await api.post('/lifecycle/applications', { ...base, typeId: type('Promotion'), changes: [{ fieldName: 'designationId', newValue: '999999' }] })).status).toBe(400);

    // Promotion: designation and salary change on approval, old values recorded.
    const promoRes = await api.post('/lifecycle/applications', {
      ...base, typeId: type('Promotion'), changes: [{ fieldName: 'designationId', newValue: String(designationId) }, { fieldName: 'basicSalary', newValue: '120000' }],
    });
    expect(promoRes.status, JSON.stringify(promoRes.body)).toBe(200);
    const promo = (promoRes.body.id ?? promoRes.body) as number;
    expect((await api.post('/lifecycle/applications', { ...base, typeId: type('Promotion') })).status).toBe(422); // one pending per type
    const detail = (await api.get(`/lifecycle/applications/${promo}`)).body;
    expect(detail.changes).toHaveLength(2);
    expect((await api.post(`/lifecycle/applications/${promo}/approve`, {})).status).toBe(204);
    let emp = (await api.get(`/employees/${empId}`)).body;
    expect(emp.designationId).toBe(designationId);
    expect(Number(emp.basicSalary)).toBe(120000);
    expect((await api.post(`/lifecycle/applications/${promo}/approve`, {})).status).toBe(422); // not twice

    // Confirmation: probation confirmed, permanent, active.
    const cres = (await api.post('/lifecycle/applications', { ...base, typeId: type('Confirmation') })).body;
    const conf = (cres.id ?? cres) as number;
    await api.post(`/lifecycle/applications/${conf}/approve`, {});
    emp = (await api.get(`/employees/${empId}`)).body;
    expect(emp).toMatchObject({ probationStatus: 'Confirmed', probationConfirmedDate: '2025-02-01', basis: 'Permanent', status: 'Active' });

    // Resignation with a past effective date: resigned and inactive.
    const rsres = (await api.post('/lifecycle/applications', { ...base, typeId: type('Resignation') })).body;
    const resign = (rsres.id ?? rsres) as number;
    await api.post(`/lifecycle/applications/${resign}/approve`, {});
    emp = (await api.get(`/employees/${empId}`)).body;
    expect(emp).toMatchObject({ isResigned: true, resignedDate: '2025-02-01', status: 'Resigned', isActive: false });
  });
});
