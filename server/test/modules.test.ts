import { beforeAll, describe, expect, it } from 'vitest';
import { api, roundTrip, useCleanup } from './helpers.js';

let employeeId = 0;
let orgUnitId = 0;
let designationId = 0;

describe('payroll', () => {
  useCleanup();
  beforeAll(async () => {
    employeeId = (await api.get('/employees')).body[0].id;
    orgUnitId = (await api.get('/organization/org-units')).body[0].id;
  });

  it('master data CRUD', async () => {
    await roundTrip('/payroll/loan-types', { name: 'Vitest loan' }, { name: 'Vitest loan 2' });
    await roundTrip('/payroll/salary-grades', { name: 'Vitest grade' }, { name: 'Vitest grade 2' });
    await roundTrip('/payroll/pay-groups', { name: 'Vitest PG', companyId: orgUnitId }, { name: 'Vitest PG 2', companyId: orgUnitId },
      (r) => expect(r.companyName).not.toBe(''));
    await roundTrip('/payroll/tax-years', { name: 'TY 2099', startDate: '2099-04-01', endDate: '2100-03-31' }, { name: 'TY 2099/00', startDate: '2099-04-01', endDate: '2100-03-31' });
    await roundTrip('/payroll/bank-transfer-definitions',
      { name: 'Vitest BT', isActive: true, description: null, payrollItems: [{ name: 'Net Salary' }] },
      { name: 'Vitest BT', isActive: false, description: 'x', payrollItems: [{ name: 'Net' }, { name: 'Bonus' }] },
      (r) => expect(r.payrollItems).toEqual([{ name: 'Net Salary' }]));
  });

  it('tax year end must not precede start', async () => {
    expect((await api.post('/payroll/tax-years', { name: 'Bad', startDate: '2099-04-01', endDate: '2099-01-01' })).status).toBe(400);
  });

  it('allowances, deductions and variable entries', async () => {
    const flags = { deductNoPay: false, considerForBasic: false, considerForEPF: true, considerForPayee: true, considerForPayslip: true, attendanceAllowance: false };
    const allowance = { name: 'Vitest allowance', displaySequence: 1, basis: 'Fixed', type: 'Variable', evaluationMethod: 'Amount', ...flags, remarks: null };
    const allowanceId = (await api.post('/payroll/allowances', allowance)).body as number;
    const deductionId = (await api.post('/payroll/deductions', { name: 'Vitest deduction', basis: 'Fixed', type: 'Variable', evaluationMethod: 'Amount', considerForPayslip: true, remarks: null })).body as number;
    await roundTrip('/payroll/variable-allowance-entries', { employeeId, allowanceId, year: 2099, month: 1, amount: 5000 }, { allowanceId, year: 2099, month: 1, amount: 6000 },
      (r) => expect(r).toMatchObject({ allowanceName: 'Vitest allowance', amount: 5000 }));
    await roundTrip('/payroll/variable-deduction-entries', { employeeId, deductionId, year: 2099, month: 1, amount: 100 }, { deductionId, year: 2099, month: 1, amount: 200 });
    await roundTrip('/payroll/allowances', { ...allowance, name: 'Vitest allowance B' }, { ...allowance, name: 'Vitest allowance C' });
  });

  it('employee payroll records', async () => {
    await roundTrip('/payroll/advance-payments', { employeeId, date: '2099-01-10', amount: 1000, remarks: 'Vitest' }, { employeeId, date: '2099-01-11', amount: 1200, remarks: null },
      (r) => expect(r).toMatchObject({ employeeId, deducted: 0, date: '2099-01-10' }));
    await roundTrip('/payroll/approved-ot-hours', { employeeId, date: '2099-01-10', maxOTHours: 2 }, { employeeId, date: '2099-01-10', maxOTHours: 3 });
    await roundTrip('/payroll/no-pay-adjustments', { employeeId, year: 2099, month: 1, numberOfDays: 1 }, { employeeId, year: 2099, month: 1, numberOfDays: 2 });
    const loanTypeId = (await api.post('/payroll/loan-types', { name: 'Vitest LT' })).body as number;
    const loan = { employeeId, loanTypeId, issuedDate: '2098-12-01', amount: 12000, noOfInstallments: 12, interestRate: 0, interestType: 'Flat', firstInstallmentYear: 2099, firstInstallmentMonth: 1, notes: null };
    await roundTrip('/payroll/loans', loan, { ...loan, amount: 24000 }, (r) => expect(r).toMatchObject({ loanTypeName: 'Vitest LT', status: 'Active' }));
  });

  it('approved no-pay is derived from adjustments within the period filter', async () => {
    await api.post('/payroll/no-pay-adjustments', { employeeId, year: 2099, month: 2, numberOfDays: 1.5 });
    const res = await api.get('/payroll/approved-no-pay?from=2099-02-01&to=2099-02-28');
    expect(res.body).toEqual([expect.objectContaining({ employeeId, date: '2099-02-01', noPayDays: 1.5 })]);
  });

  it('salary batch process → approve → freeze, then bank file', async () => {
    const id = (await api.post('/payroll/salary-batches/process', { year: 2099, month: 3 })).body as number;
    expect(id).toBeGreaterThan(0);
    const dup = await api.post('/payroll/salary-batches/process', { year: 2099, month: 3 });
    expect(dup.status).toBe(422);
    expect((await api.post(`/payroll/salary-batches/${id}/freeze`)).status).toBe(422);
    expect((await api.post(`/payroll/salary-batches/${id}/approve`)).status).toBe(204);
    expect((await api.post(`/payroll/salary-batches/${id}/freeze`)).status).toBe(204);
    const batch = (await api.get('/payroll/salary-batches?from=2099-03-01&to=2099-03-31')).body[0];
    expect(batch).toMatchObject({ id, company: 'All', status: 'Frozen' });
    expect(batch.batchNo).toMatch(/^PB-209903-ALL-\d+$/);
    const file = await api.post('/payroll/bank-transfer/generate', { year: 2099, month: 3, transferType: 'SLIPS', batchIds: [id] });
    expect(file.status).toBe(200);
    expect(file.text.split('\r\n')[0]).toBe('Staff No,Name,Bank,Branch,Account No,Amount');
  });
});

describe('performance', () => {
  useCleanup();
  beforeAll(async () => {
    employeeId = (await api.get('/employees')).body[0].id;
    designationId = (await api.get('/employees/designations')).body[0].id;
  });

  it('scales, groups, areas, competencies and profiles', async () => {
    const scaleId = await roundTrip('/performance/scales', { name: 'Vitest scale', values: [{ value: 1, label: 'Low' }, { value: 5, label: 'High' }] },
      { name: 'Vitest scale', values: [{ value: 1, label: 'Low' }] }, (r) => expect(r.values).toHaveLength(2));
    void scaleId;
    const keepScale = (await api.post('/performance/scales', { name: 'Vitest scale K', values: [] })).body;
    const groupId = (await api.post('/performance/competency-groups', { name: 'Vitest group', description: '' })).body;
    const areaId = (await api.post('/performance/competency-areas', { name: 'Vitest area', description: '', competencyGroupId: groupId })).body;
    await roundTrip('/performance/competency-groups', { name: 'G2', description: 'd' }, { name: 'G3', description: 'd' });
    await roundTrip('/performance/competency-areas', { name: 'A2', description: '', competencyGroupId: groupId }, { name: 'A3', description: '', competencyGroupId: groupId },
      (r) => expect(r.competencyGroupName).toBe('Vitest group'));
    const comp = { name: 'Vitest comp', description: '', competencyAreaId: areaId, performanceScaleId: keepScale, scaleValues: [{ value: 1, label: 'L', description: '' }] };
    const competencyId = (await api.post('/performance/competencies', comp)).body;
    await roundTrip('/performance/competencies', comp, { ...comp, name: 'Vitest comp 2' }, (r) => expect(r.scaleValues).toHaveLength(1));
    await roundTrip('/performance/proficiency-profiles',
      { name: 'Vitest profile', designationName: String(designationId), description: '', competencies: [{ competencyId, competencyScaleName: 'S', competencyScaleValue: '3' }] },
      { name: 'Vitest profile 2', designationId, description: '', competencies: [] },
      (r) => expect(r).toMatchObject({ designationId, competencies: [expect.objectContaining({ competencyName: 'Vitest comp' })] }));
  });

  it('evaluations, goal proposals and assessment sheets', async () => {
    const evaluation = {
      name: 'Vitest eval', description: '', year: 2099, startDate: '2099-01-01', endDate: '2099-12-31', evaluationMethod: '360',
      selfWeightage: 25, supervisorWeightage: 50, peerWeightage: 25, subordinateWeightage: 0,
      employees: [{ employeeId }], stages: [{ name: 'Mid-year', startDate: '2099-06-01', endDate: '2099-06-30', order: 1 }],
    };
    const evalId = (await api.post('/performance/evaluations', evaluation)).body;
    const evalRow = (await api.get('/performance/evaluations')).body.find((e: { id: number }) => e.id === evalId);
    expect(evalRow.employees).toEqual([expect.objectContaining({ employeeId })]);
    const stageId = evalRow.stages[0].id;
    const groupId = (await api.post('/performance/goal-groups', { name: 'Vitest goals' })).body;
    await roundTrip('/performance/goal-groups', { name: 'GG2' }, { name: 'GG3' });
    await roundTrip('/performance/goal-proposals',
      { performanceEvaluationId: evalId, employeeId, from: '2099-01-01', to: '2099-12-31', items: [{ goalGroupId: groupId, description: 'Ship', weight: 100 }] },
      { performanceEvaluationId: evalId, employeeId, from: '2099-01-01', to: '2099-06-30', items: [] },
      (r) => expect(r).toMatchObject({ performanceEvaluationName: 'Vitest eval', items: [expect.objectContaining({ goalGroupName: 'Vitest goals', weight: 100 })] }));
    await roundTrip('/performance/assessment-sheets',
      { performanceEvaluationId: evalId, performanceEvaluationStageId: stageId, employeeId },
      { performanceEvaluationId: evalId, performanceEvaluationStageId: null, employeeId },
      (r) => expect(r.stageName).toBe('Mid-year'));
    await roundTrip('/performance/evaluations', { ...evaluation, name: 'Vitest eval B' }, { ...evaluation, name: 'Vitest eval C', stages: [] });
  });
});

describe('training', () => {
  useCleanup();
  beforeAll(async () => {
    employeeId = (await api.get('/employees')).body[0].id;
  });

  it.each(['types', 'venues', 'needs', 'subjects', 'course-types', 'resource-persons'])('%s CRUD', async (path) => {
    await roundTrip(`/training/${path}`, { name: `Vitest ${path}` }, { name: `Vitest ${path} 2` });
  });

  it('institutes, courses, programs and need applications', async () => {
    const [country] = (await api.get('/organization/countries')).body;
    await roundTrip('/training/institutes', { name: 'Vitest inst', countryId: country?.id ?? null }, { name: 'Vitest inst 2', countryId: null });
    const needId = (await api.post('/training/needs', { name: 'Vitest need' })).body;
    const course = { name: 'Vitest course', description: null, typeId: null, dressCode: null, resourcePersonId: null, trainingNeedId: needId, expenseItems: [{ expense: 'Lunch', amount: 500, perHead: true }] };
    const courseId = (await api.post('/training/courses', course)).body;
    expect((await api.get(`/training/courses/${courseId}`)).body).toMatchObject({ trainingNeedName: 'Vitest need', expenseItems: [expect.objectContaining({ expense: 'Lunch', perHead: true })] });
    await roundTrip('/training/courses', course, { ...course, expenseItems: [] });
    const program = {
      name: 'Vitest program', courseId, registrationCutOffDate: '2099-01-01', startDate: '2099-02-01', endDate: '2099-02-02',
      participantEmployeeIds: [employeeId], sessions: [{ date: '2099-02-01', venue: 'Room 1', startTime: '09:00', endTime: '12:00' }],
    };
    const programId = await roundTrip('/training/programs', program, { ...program, sessions: [] });
    expect(programId).toBeGreaterThan(0);
    await roundTrip('/training/need-applications',
      { employeeId, trainingNeedId: needId, objective: 'Learn', approvedByName: null, approvedDate: null },
      { employeeId, trainingNeedId: needId, objective: 'Learn more', approvedByName: 'HR', approvedDate: '2099-01-02' },
      (r) => expect(r).toMatchObject({ trainingNeedName: 'Vitest need' }));
  });

  it('rejects malformed session times', async () => {
    const res = await api.post('/training/programs', { name: 'Bad', sessions: [{ date: '2099-02-01', startTime: '9am' }] });
    expect(res.status).toBe(400);
  });
});

describe('expenses', () => {
  useCleanup();
  beforeAll(async () => {
    employeeId = (await api.get('/employees')).body[0].id;
  });

  it('config CRUD', async () => {
    await roundTrip('/expenses/types', { name: 'Vitest type' }, { name: 'Vitest type 2' });
    await roundTrip('/expenses/categories', { name: 'Vitest cat' }, { name: 'Vitest cat 2' });
    await roundTrip('/expenses/items', { name: 'Vitest item', categoryId: null }, { name: 'Vitest item 2', categoryId: null });
  });

  it('claim draft → submit → reject → resubmit → approve', async () => {
    const claim = { employeeId, claimDate: '2099-01-15', expenseTypeId: null, description: 'Taxi', lines: [{ expenseItemId: null, description: 'Taxi', quantity: 2, unitRate: 750.5, receiptNo: 'R1' }] };
    const created = await api.post('/expenses/claims', claim);
    expect(created.status).toBe(200);
    const id = created.body.id;
    const fetched = (await api.get(`/expenses/claims/${id}`)).body;
    expect(fetched).toMatchObject({ status: 'Draft', totalAmount: 1501, lines: [expect.objectContaining({ amount: 1501 })] });
    expect((await api.post(`/expenses/claims/${id}/approve`)).status).toBe(422);
    expect((await api.post(`/expenses/claims/${id}/submit`)).status).toBe(204);
    expect((await api.put(`/expenses/claims/${id}`, claim)).status).toBe(422);
    expect((await api.post(`/expenses/claims/${id}/reject`, { reason: 'Missing receipt' })).status).toBe(204);
    expect((await api.get(`/expenses/claims?status=Rejected&employeeId=${employeeId}`)).body.some((c: { id: number }) => c.id === id)).toBe(true);
    expect((await api.post(`/expenses/claims/${id}/submit`)).status).toBe(204);
    expect((await api.post(`/expenses/claims/${id}/approve`)).status).toBe(204);
    expect((await api.get(`/expenses/claims/${id}`)).body).toMatchObject({ status: 'Approved', approvedBy: 'admin' });
  });

  it('claims need at least one line', async () => {
    expect((await api.post('/expenses/claims', { employeeId, claimDate: '2099-01-15', lines: [] })).status).toBe(400);
  });
});

describe('administration', () => {
  useCleanup();

  it('roles with privileges', async () => {
    const id = (await api.post('/admin/user-roles', { name: 'Vitest Role', isSuperUser: false, systemPrivileges: [{ module: 'Payroll', canView: true, canAdd: false, canEdit: false, canDelete: false }] })).body;
    const role = (await api.get('/admin/user-roles')).body.find((r: { id: number }) => r.id === id);
    expect(role.systemPrivileges).toEqual([{ module: 'Payroll', canView: true, canAdd: false, canEdit: false, canDelete: false, canApprove: false }]);
    expect((await api.put(`/admin/user-roles/${id}`, { name: 'Vitest Role 2', isSuperUser: true, systemPrivileges: [] })).status).toBe(204);
    expect((await api.post('/admin/user-roles', { name: 'Admin', isSuperUser: false })).status).toBe(422);
    expect((await api.delete(`/admin/user-roles/${id}`)).status).toBe(204);
  });

  it('users: create, sign in, deactivate, delete', async () => {
    const roleId = (await api.get('/admin/user-roles')).body.find((r: { name: string }) => r.name === 'Auditor').id;
    const user = {
      username: 'vitest.user', name: 'Vitest User', mobileNo: null, email: 'vitest@example.com', roleId, isActive: true, isLocked: false,
      restrictLoginTimes: false, loginTimePolicyId: null, machineToken: null, setPassword: true, newPassword: 'Vitest#Pass1',
      assignedEmployeeId: null, allowedPayGroups: null, showAllAttendanceData: false,
    };
    expect((await api.post('/admin/users', { ...user, newPassword: 'short' })).status).toBe(400);
    const id = (await api.post('/admin/users', user)).body;
    expect((await api.get('/admin/users')).body.find((u: { id: number }) => u.id === id)).toMatchObject({ username: 'vitest.user', roleName: 'Auditor', isLocked: false });
    const { default: request } = await import('supertest');
    const { app, BASE } = await import('./helpers.js');
    const signIn = () => request(app).post(`${BASE}/auth/login`).send({ username: 'vitest.user', password: 'Vitest#Pass1' });
    expect((await signIn()).body.roles).toEqual(['Auditor']);
    expect((await api.post('/admin/users', user)).status).toBe(422);
    expect((await api.put(`/admin/users/${id}`, { ...user, isActive: false, setPassword: false, newPassword: null })).status).toBe(204);
    expect((await signIn()).status).toBe(401);
    expect((await api.delete(`/admin/users/${id}`)).status).toBe(204);
  });

  it('login time policies, scripts and failed logs', async () => {
    await roundTrip('/admin/login-time-policies',
      { name: 'Vitest policy', entries: [{ dayType: 'Weekday', wholeDay: false, startHour: 8, startMinute: 0, endHour: 18, endMinute: 0 }] },
      { name: 'Vitest policy 2', entries: [] }, (r) => expect(r.entries).toHaveLength(1));
    await roundTrip('/admin/evaluation-scripts', { name: 'Vitest script', scriptType: 'OT', scriptContent: 'return 0;' }, { name: 'Vitest script', scriptType: 'Tax', scriptContent: null });
    expect((await api.get('/admin/failed-time-logs?startDate=2099-01-01&endDate=2099-01-31')).body).toEqual([]);
    expect((await api.post('/admin/failed-time-logs/reprocess', { ids: [] })).body).toMatchObject({ reprocessed: 0 });
  });
});
