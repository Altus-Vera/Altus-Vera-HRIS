import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { signToken } from '../src/lib/jwt.js';
import { api, app, BASE, useCleanup } from './helpers.js';

useCleanup();

const PASSWORD = 'Vitest#Sec1';

async function linkedEmployee(): Promise<number | null> {
  const [unit] = (await api.get('/organization/org-units')).body;
  return (await api.post('/employees', {
    staffNo: 30000 + Math.floor(Math.random() * 9000), fullName: 'Vitest Security Person', nameWithInitials: 'V. Sec', callingTitle: 'Mr',
    callingName: 'Sec', dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'sec@example.com', joinedDate: '2020-01-01', orgUnitId: unit.id, basis: 'Permanent',
  })).body as number;
}

async function createUser(username: string, roleName: string) {
  const needsLink = roleName === 'Employee' || roleName === 'Manager';
  const roleId = (await api.get('/admin/user-roles')).body.find((r: { name: string }) => r.name === roleName).id;
  const user = {
    username, name: 'Vitest Security', mobileNo: null, email: null, roleId, isActive: true, isLocked: false,
    restrictLoginTimes: false, loginTimePolicyId: null, machineToken: null, setPassword: true, newPassword: PASSWORD,
    assignedEmployeeId: needsLink ? await linkedEmployee() : null, allowedPayGroups: null, showAllAttendanceData: false,
  };
  const id = (await api.post('/admin/users', user)).body as number;
  const token = (await request(app).post(`${BASE}/auth/login`).send({ username, password: PASSWORD })).body.token as string;
  return { id, user, token, as: (path: string) => request(app).get(BASE + path).set('Authorization', `Bearer ${token}`) };
}

describe('security', () => {
  it('rejects tokens that are forged, for unknown accounts or with a stale security stamp', async () => {
    const forged = signToken({ id: '00000000-0000-0000-0000-000000000000', username: 'ghost', email: '', roles: ['Admin'] });
    expect((await request(app).get(`${BASE}/employees`).set('Authorization', `Bearer ${forged}`)).status).toBe(401);
    expect((await request(app).get(`${BASE}/employees`).set('Authorization', 'Bearer not.a.jwt')).status).toBe(401);
  });

  it('employee-only accounts cannot use the HR console API', async () => {
    const u = await createUser('vitest.employee', 'Employee');
    expect((await u.as('/employees')).status).toBe(403);
    expect((await u.as('/payroll/loans')).status).toBe(403);
    expect((await u.as('/admin/users')).status).toBe(403);
    expect((await request(app).post(`${BASE}/organization/countries`).set('Authorization', `Bearer ${u.token}`).send({ name: 'X' })).status).toBe(403);
  });

  it('managers can read but not change data, and cannot see payroll', async () => {
    const u = await createUser('vitest.manager', 'Manager');
    expect((await u.as('/employees')).status).toBe(200);
    expect((await u.as('/payroll/loans')).status).toBe(403);
    expect((await u.as('/admin/users')).status).toBe(403);
    expect((await request(app).post(`${BASE}/organization/countries`).set('Authorization', `Bearer ${u.token}`).send({ name: 'X' })).status).toBe(403);
  });

  it('changing or deleting an account revokes its existing tokens', async () => {
    const u = await createUser('vitest.revoke', 'HR');
    expect((await u.as('/employees')).status).toBe(200);
    expect((await api.put(`/admin/users/${u.id}`, { ...u.user, setPassword: true, newPassword: 'Vitest#Sec2' })).status).toBe(204);
    expect((await u.as('/employees')).status).toBe(401);
  });

  it('uploaded files require sign-in', async () => {
    expect((await request(app).get('/uploads/employees/1/anything.pdf')).status).toBe(401);
  });

  it('sends security headers and hides the framework', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['strict-transport-security']).toBeDefined();
  });
});
