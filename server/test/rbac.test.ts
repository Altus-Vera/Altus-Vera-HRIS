import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { db } from '../src/db/knex.js';
import { api, app, BASE, useCleanup } from './helpers.js';

useCleanup();

const PASSWORD = 'Vitest#Rbac1';
let seq = 0;

let unit = 0;
async function makeEmployee(_orgUnitId: number | null, supervisorId: number | null = null) {
  seq += 1;
  if (!unit) unit = (await api.get('/organization/org-units')).body[0].id;
  const id = (await api.post('/employees', {
    staffNo: 20000 + Math.floor(Math.random() * 9000), fullName: `Rbac Person ${seq}`, nameWithInitials: `R. Person ${seq}`, callingTitle: 'Mr',
    callingName: 'Rbac', dateOfBirth: '1990-01-01', gender: 'Male', workEmail: 'rbac@example.com', joinedDate: '2024-01-01', orgUnitId: unit,
    basis: 'Permanent', nicNo: '199012345678', mobilePhone: '0771234567',
  })).body as number;
  await db('Employees').where('Id', id).update({ SupervisorId: supervisorId, BasicSalary: 90000, NICNo: '199012345678', MobilePhone: '0771234567' });
  return id;
}

const roleIdOf = async (name: string) => (await api.get('/admin/user-roles')).body.find((r: { name: string }) => r.name === name).id as number;
const account = (username: string, roleId: number | null, employeeId: number | null) => ({
  username, name: 'Vitest RBAC', mobileNo: null, email: null, roleId, isActive: true, isLocked: false, restrictLoginTimes: false,
  loginTimePolicyId: null, machineToken: null, setPassword: true, newPassword: PASSWORD, assignedEmployeeId: employeeId,
  allowedPayGroups: null, showAllAttendanceData: false,
});

async function userFor(roleName: string, employeeId: number | null) {
  seq += 1;
  const username = `vitest.rbac${seq}`;
  const created = await api.post('/admin/users', account(username, await roleIdOf(roleName), employeeId));
  if (created.status !== 200 && created.status !== 201) throw new Error(`create user failed ${created.status}: ${JSON.stringify(created.body)}`);
  const id = created.body as number;
  const token = (await request(app).post(`${BASE}/auth/login`).send({ username, password: PASSWORD })).body.token as string;
  const auth = (t: request.Test) => t.set('Authorization', `Bearer ${token}`);
  return {
    id,
    get: (p: string) => auth(request(app).get(BASE + p)),
    post: (p: string, b: object = {}) => auth(request(app).post(BASE + p)).send(b),
  };
}

describe('RBAC matrix', () => {
  it('seeds the Sri Lankan role set with scopes and field groups', async () => {
    const roles = (await api.get('/admin/user-roles')).body as Array<{ name: string; dataScope: number; fieldGroups: string[] }>;
    const by = Object.fromEntries(roles.map((r) => [r.name, r]));
    for (const n of ['HR', 'HR Executive', 'Payroll Officer', 'Finance Manager', 'Manager', 'Supervisor', 'Auditor', 'Employee']) expect(by[n]).toBeDefined();
    expect(by.Employee.dataScope).toBe(5);
    expect(by['HR Executive'].fieldGroups).not.toContain('salary');
  });

  it('reports the caller\'s access', async () => {
    const a = (await api.get('/access')).body;
    expect(a.superUser).toBe(true);
    expect(a.modules.payroll).toContain('approve');
  });

  it('employees reach only their own data through self-service', async () => {
    const me = await makeEmployee(null);
    const other = await makeEmployee(null);
    const u = await userFor('Employee', me);
    expect((await u.get('/employees')).status).toBe(403);
    expect((await u.get(`/employees/${other}`)).status).toBe(403);
    const profile = await u.get('/me/profile');
    expect(profile.status).toBe(200);
    expect(profile.body.id).toBe(me);
    expect(profile.body.basicSalary).toBe(90000); // own record is shown in full
    expect((await u.get('/me/payslips')).status).toBe(200);
    expect((await u.get('/me/leave-balances')).status).toBe(200);
  });

  it('accounts need a role, and scoped roles need exactly one linked employee', async () => {
    expect((await api.post('/admin/users', account('vitest.norole', null, null))).status).toBe(400);
    expect((await api.post('/admin/users', account('vitest.nolink', await roleIdOf('Supervisor'), null))).status).toBe(400);
    expect((await api.post('/admin/users', account('vitest.nolink2', await roleIdOf('Employee'), null))).status).toBe(400);
    const e = await makeEmployee(null);
    await userFor('Employee', e);
    expect((await api.post('/admin/users', account('vitest.dup', await roleIdOf('Employee'), e))).status).toBe(422);
  });

  it('each role gets only its own menus', async () => {
    const e = await makeEmployee(null);
    const emp = (await (await userFor('Employee', e)).get('/access')).body;
    expect(Object.keys(emp.modules)).toEqual(['self_service']);
    expect(emp.scope).toBe('Self');
    const po = (await (await userFor('Payroll Officer', null)).get('/access')).body;
    expect(po.modules.payroll).not.toContain('approve');
    expect(po.modules.administration).toBeUndefined();
    expect(po.modules.performance).toBeUndefined();
    const fin = (await (await userFor('Finance Manager', null)).get('/access')).body;
    expect(fin.modules.payroll).toEqual(['view', 'approve']);
    expect(fin.modules.attendance).toBeUndefined();
  });

  it('dashboards count only the employees in the role\'s reach', async () => {
    const boss = await makeEmployee(null);
    await makeEmployee(null, boss);
    await makeEmployee(null, boss);
    const sup = await userFor('Supervisor', boss);
    const d = (await sup.get('/dashboard/summary')).body;
    expect(d.scope).toBe('DirectReports');
    expect(d.totalEmployees).toBe(3);
    const self = await userFor('Employee', await makeEmployee(null));
    expect((await self.get('/dashboard/summary')).status).toBe(403);
    expect((await api.get('/dashboard/summary')).body.scope).toBe('All');
  });

  it('supervisors see only their reports, and never their salary', async () => {
    const boss = await makeEmployee(null);
    const report = await makeEmployee(null, boss);
    const outsider = await makeEmployee(null);
    const u = await userFor('Supervisor', boss);
    const ids = ((await u.get('/employees')).body as Array<{ id: number }>).map((e) => e.id);
    expect(ids).toContain(report);
    expect(ids).not.toContain(outsider);
    const r = await u.get(`/employees/${report}`);
    expect(r.status).toBe(200);
    expect(r.body.basicSalary).toBeNull();
    expect(r.body.nicNo).toBeNull();
    expect(r.body.mobilePhone).toBe('0771234567');
    expect(r.body.hiddenFieldGroups).toContain('salary');
    expect((await u.get(`/employees/${outsider}`)).status).toBe(403);
    expect((await u.get(`/employees/${report}/bank-accounts`)).status).toBe(403);
  });

  it('HR executives keep employee records but cannot see salaries or payroll', async () => {
    const e = await makeEmployee(null);
    const u = await userFor('HR Executive', null);
    const r = await u.get(`/employees/${e}`);
    expect(r.status).toBe(200);
    expect(r.body.basicSalary).toBeNull();
    expect(r.body.nicNo).toBe('199012345678');
    expect((await u.get('/payroll/loans')).status).toBe(403);
  });

  it('payroll officers prepare payroll but cannot approve it; auditors only read', async () => {
    const po = await userFor('Payroll Officer', null);
    expect((await po.get('/payroll/loans')).status).toBe(200);
    expect((await po.post('/payroll/salary-batches/999999/approve', {})).status).toBe(403);
    const au = await userFor('Auditor', null);
    expect((await au.get('/payroll/loans')).status).toBe(200);
    expect((await au.post('/organization/countries', { name: 'X' })).status).toBe(403);
    expect((await au.get('/admin/users')).status).toBe(403);
  });
});
