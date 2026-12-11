import { describe, expect, it } from 'vitest';
import { api, roundTrip, useCleanup } from './helpers.js';

const today = new Date().toISOString().slice(0, 10);
const year = new Date().getFullYear();

describe('read endpoints of the converted modules', () => {
  useCleanup();

  const lists = [
    '/employees', '/employees/designations', '/organization/org-units', '/organization/org-units/tree', '/organization/cost-centers',
    '/organization/countries', '/organization/locations', '/organization/levels',
    '/lookups/departments', '/lookups/grades', '/lookups/currencies', '/lookups/job-tasks', '/lookups/benefit-types', '/lookups/races',
    '/lookups/nationalities', '/lookups/qualifications-master', '/lookups/recreational-activities', '/lookups/occupational-grade-descriptions',
    '/attendance/shifts', '/attendance/roster-shifts', '/attendance/rosters', '/attendance/shift-entries', '/attendance/time-logs',
    '/attendance/company-holidays', '/attendance/holidays', '/attendance/special-working-days', '/attendance/employee-holidays',
    '/attendance/leave-types', '/attendance/leave-entitlements', '/attendance/leave-balances', '/attendance/leaves',
    '/lifecycle/reasons', '/lifecycle/application-types', '/lifecycle/applications',
    '/analytics/reports/tree', '/analytics/bi-reports', '/analytics/bi-dashboards',
  ];
  it.each(lists)('GET %s returns a JSON array', async (path) => {
    const res = await api.get(path);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /dashboard/summary returns the headline counts', async () => {
    const res = await api.get('/dashboard/summary');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('totalEmployees');
  });

  it('GET /employees/:id returns the employee and 404 for unknown ids', async () => {
    const [first] = (await api.get('/employees')).body;
    expect((await api.get(`/employees/${first.id}`)).body).toMatchObject({ id: first.id, staffNo: first.staffNo });
    const missing = await api.get('/employees/999999');
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ status: 404 });
  });

  it('rejects a non-numeric id with 400', async () => {
    expect((await api.get('/employees/abc')).status).toBe(400);
  });
});

describe('write endpoints of the converted modules', () => {
  useCleanup();

  it('lookup and organization CRUD', async () => {
    await roundTrip('/lookups/races', { name: 'Vitest race' }, { name: 'Vitest race 2' });
    await roundTrip('/lookups/currencies', { name: 'Vitest Dollar', code: 'VTD' }, { name: 'Vitest Dollar', code: 'VTE' });
    await roundTrip('/organization/countries', { name: 'Vitestland' }, { name: 'Vitestland 2' });
    const [unit] = (await api.get('/organization/org-units')).body;
    await roundTrip('/lookups/departments', { name: 'Vitest dept', orgUnitId: unit.id }, { name: 'Vitest dept 2' });
    await roundTrip('/organization/cost-centers', { code: 'VT-1', name: 'Vitest CC' }, { code: 'VT-1', name: 'Vitest CC 2' });
  });

  it('department create requires an org unit', async () => {
    expect((await api.post('/lookups/departments', { name: 'No unit' })).status).toBe(400);
  });

  it('employee create, sub-records and delete', async () => {
    const [unit] = (await api.get('/organization/org-units')).body;
    const created = await api.post('/employees', {
      staffNo: 90000 + Math.floor(Math.random() * 9000), fullName: 'Vitest Person', nameWithInitials: 'V. Person', callingTitle: 1,
      callingName: 'Vitest', dateOfBirth: '1990-01-01', gender: 1, workEmail: 'vitest@example.com', joinedDate: '2020-01-01', orgUnitId: unit.id, basis: 1,
    });
    expect(created.status).toBe(201);
    const id = created.body as number;
    const dep = await api.post(`/employees/${id}/dependents`, { name: 'Child', relationship: 'Son', dateOfBirth: '2015-05-05' });
    expect(dep.status).toBe(201);
    const deps = await api.get(`/employees/${id}/dependents`);
    expect(deps.body).toEqual([expect.objectContaining({ name: 'Child', dateOfBirth: '2015-05-05' })]);
    expect((await api.delete(`/employees/${id}`)).status).toBe(204);
    expect((await api.get(`/employees/${id}`)).status).toBe(404);
  });

  it('employee create validates input', async () => {
    const res = await api.post('/employees', { staffNo: 0 });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('leave apply → approve flow', async () => {
    const [emp] = (await api.get('/employees')).body;
    // Duty leave is not counted against a yearly balance.
    const type = (await api.get('/attendance/leave-types')).body.find((t: { code: string }) => t.code === 'DL');
    const created = await api.post('/attendance/leaves', { employeeId: emp.id, leaveTypeId: type.id, date: '2099-01-05', leaveDays: 1, reason: 'Vitest' });
    expect(created.status).toBe(200);
    const id = created.body.id ?? created.body;
    expect((await api.post(`/attendance/leaves/${id}/approve`)).status).toBeLessThan(300);
    const leave = (await api.get('/attendance/leaves')).body.find((l: { id: number }) => l.id === id);
    expect(leave.status).toBe('Approved');
  });

  it('company holiday and time-log CRUD', async () => {
    await roundTrip('/attendance/company-holidays', { date: '2099-12-25', description: 'Vitest day' }, { date: '2099-12-26', description: 'Vitest day' });
    const [emp] = (await api.get('/employees')).body;
    const res = await api.post('/attendance/time-logs', { logDateTime: `${today}T08:00`, direction: 'In', employeeId: emp.id });
    expect(res.status).toBe(200);
  });

  it('lifecycle reason CRUD', async () => {
    await roundTrip('/lifecycle/reasons', { name: 'Vitest reason' }, { name: 'Vitest reason 2' });
  });

  void year;
});

describe('analytics and data center', () => {
  useCleanup();

  it.each(['Preview', 'Online', 'Pivot'])('coded report renders HTML (%s)', async (action) => {
    const res = await api.get(`/analytics/coded-reports/preview?ReportName=HeadCountReport&action=${action}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.text).toContain('Head Count Report');
  });

  it('dynamic report downloads as xlsx with query keys in any case', async () => {
    const res = await api.get('/analytics/dynamic-reports/preview?reportname=EmployeeDesignations&ACTION=Raw');
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(/Employee_Designations_\d{8}\.xlsx/);
  });

  it('unknown reports render an empty report', async () => {
    const res = await api.get('/analytics/coded-reports/preview?ReportName=Nope');
    expect(res.text).toContain('No records found');
  });

  it.each(['employees', 'time-logs', 'attendance', 'leave-balances', 'leave-usage', 'salary-data', 'payroll-summary'])('export %s', async (entity) => {
    const res = await api.get(`/data-center/export/${entity}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('spreadsheetml');
  });

  it('templates download and unknown templates 404', async () => {
    expect((await api.get('/data-center/template/dependents')).status).toBe(200);
    expect((await api.get('/data-center/template/nope')).status).toBe(404);
  });

  it('imports a CSV and reports counts', async () => {
    const [emp] = (await api.get('/employees')).body;
    const csv = `StaffNo,Activity,Remarks\n${emp.staffNo},Vitest activity,ok\n999999,Unknown,skip\n`;
    const res = await api.post('/data-center/import/misc-activities').attach('file', Buffer.from(csv), 'misc.csv');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ imported: 1, skipped: 1, total: 2 });
  });

  it('rejects imports without a file or with the wrong type', async () => {
    const none = await api.post('/data-center/import/misc-activities');
    expect(none.status).toBe(400);
    expect(none.body).toEqual({ message: 'No file provided.' });
    const bad = await api.post('/data-center/import/misc-activities').attach('file', Buffer.from('x'), 'x.txt');
    expect(bad.body).toEqual({ message: 'Only .xlsx, .xls, or .csv files are accepted.' });
  });
});
