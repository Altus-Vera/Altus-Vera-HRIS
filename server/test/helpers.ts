import request from 'supertest';
import { afterAll, beforeAll } from 'vitest';
import { createApp } from '../src/app.js';
import { db } from '../src/db/knex.js';

export const app = createApp();
export const BASE = '/api/v1';

let token = '';

/** Signs in once per file with the seeded admin account (SEED_ADMIN_PASSWORD). */
export async function login(): Promise<string> {
  if (token) return token;
  const res = await request(app).post(`${BASE}/auth/login`).send({
    username: process.env.SEED_ADMIN_USERNAME ?? 'admin',
    password: process.env.SEED_ADMIN_PASSWORD,
  });
  if (res.status !== 200) throw new Error(`Test login failed with ${res.status}; set SEED_ADMIN_PASSWORD for the admin account.`);
  token = res.body.token;
  return token;
}

const withAuth = (t: request.Test) => t.set('Authorization', `Bearer ${token}`);
export const api = {
  get: (path: string) => withAuth(request(app).get(BASE + path)),
  post: (path: string, body?: object) => (body ? withAuth(request(app).post(BASE + path)).send(body) : withAuth(request(app).post(BASE + path))),
  put: (path: string, body?: object) => withAuth(request(app).put(BASE + path)).send(body ?? {}),
  delete: (path: string) => withAuth(request(app).delete(BASE + path)),
};

/**
 * Rows written by the tests are removed afterwards: everything in these tables created since the
 * file started (children before parents). Tests only modify rows they created themselves.
 */
const CLEANUP_TABLES = [
  'AssessmentSheets', 'GoalProposalItems', 'GoalProposals', 'PerformanceEvaluationStages', 'PerformanceEvaluationEmployees',
  'PerformanceEvaluations', 'GoalGroups', 'ProficiencyProfileCompetencies', 'ProficiencyProfiles', 'CompetencyScaleValues',
  'Competencies', 'CompetencyAreas', 'CompetencyGroups', 'PerformanceScaleValues', 'PerformanceScales',
  'TrainingNeedApplications', 'TrainingProgramSessions', 'TrainingProgramParticipants', 'TrainingPrograms', 'TrainingCourseExpenseItems',
  'TrainingCourses', 'TrainingResourcePersons', 'TrainingCourseTypes', 'TrainingSubjects', 'TrainingInstitutes', 'TrainingNeeds',
  'TrainingVenues', 'TrainingTypes',
  'ExpenseClaimLines', 'ExpenseClaims', 'ExpenseItems', 'ExpenseCategories', 'ExpenseTypes',
  'PayrollEntries', 'PayrollBatches', 'VariableAllowanceEntries', 'VariableDeductionEntries', 'Allowances', 'Deductions',
  'Loans', 'LoanTypes', 'AdvancePayments', 'ApprovedOTHours', 'NoPayAdjustments', 'BankTransferDefinitionItems',
  'BankTransferDefinitions', 'PayGroups', 'SalaryGrades', 'TaxYears',
  'UserRolePrivileges', 'LoginTimePolicyEntries', 'EvaluationScripts', 'FailedTimeLogs',
  'TimeLogs', 'Leaves', 'LeaveEntitlements', 'EmployeeHolidays', 'CompanyHolidays', 'SpecialWorkingDays', 'LeaveTypes',
  'EmployeeDependents', 'EmployeeEmergencyContacts', 'EmployeeBankAccounts', 'EmployeeQualifications', 'EmployeeMiscActivities',
  'LifecycleApplicationChanges', 'LifecycleApplications', 'LifecycleApplicationTypeReasons', 'LifecycleApplicationTypeFields',
  'LifecycleApplicationTypes', 'LifecycleReasons', 'Employees', 'Designations', 'Departments', 'CostCenters', 'Locations', 'Countries',
  'Currencies', 'Races', 'OrgUnits', 'LabourActRules',
];

export function useCleanup(): void {
  let started: Date;
  beforeAll(async () => {
    started = new Date(Date.now() - 1000);
    await login();
  });
  afterAll(async () => {
    // Users/roles created through the admin API also own Identity rows.
    const profiles = await db('UserProfiles').where('CreatedAt', '>=', started).select('AspNetUserId');
    const roles = await db('UserRoles').where('CreatedAt', '>=', started).select('AspNetRoleId');
    await db('UserProfiles').where('CreatedAt', '>=', started).delete();
    await db('UserRoles').where('CreatedAt', '>=', started).delete();
    await db('LoginTimePolicies').where('CreatedAt', '>=', started).delete();
    for (const p of profiles) {
      await db('AspNetUserRoles').where('UserId', p.AspNetUserId).delete();
      await db('AspNetUsers').where('Id', p.AspNetUserId).delete();
    }
    for (const r of roles) await db('AspNetRoles').where('Id', r.AspNetRoleId).delete();
    for (const table of CLEANUP_TABLES) await db(table).where('CreatedAt', '>=', started).delete();
  });
}

/** Creates through POST, checks the list contains it, updates through PUT and deletes it. */
export async function roundTrip(path: string, create: object, update: object, check: (row: Record<string, unknown>) => void = () => {}) {
  const created = await api.post(path, create);
  if (created.status !== 200) throw new Error(`POST ${path} → ${created.status} ${JSON.stringify(created.body)}`);
  const id = typeof created.body === 'number' ? created.body : created.body.id;
  const list = await api.get(path);
  const row = (list.body as Array<Record<string, unknown>>).find((r) => r.id === id);
  if (!row) throw new Error(`GET ${path} did not return the created row ${id}`);
  check(row);
  const updated = await api.put(`${path}/${id}`, update);
  if (updated.status !== 204) throw new Error(`PUT ${path}/${id} → ${updated.status} ${JSON.stringify(updated.body)}`);
  const removed = await api.delete(`${path}/${id}`);
  if (removed.status !== 204) throw new Error(`DELETE ${path}/${id} → ${removed.status}`);
  const after = await api.get(path);
  if ((after.body as Array<{ id: number }>).some((r) => r.id === id)) throw new Error(`${path}/${id} still listed after delete`);
  return id as number;
}
