import type { Knex } from 'knex';

/**
 * Adds the tables behind the payroll configuration, performance, training, expenses and
 * administration screens. Existing tables are not altered. Every table carries the same
 * audit and soft-delete columns as the rest of the schema.
 */

type T = Knex.CreateTableBuilder;

const audited = (t: T) => {
  t.increments('Id').primary();
  t.datetime('CreatedAt', { precision: 7 }).notNullable();
  t.datetime('UpdatedAt', { precision: 7 }).nullable();
  t.string('CreatedBy', 450).notNullable();
  t.string('UpdatedBy', 450).nullable();
  t.boolean('IsDeleted').notNullable().defaultTo(false);
};
const name = (t: T, len = 200) => t.string('Name', len).notNullable();
const money = (t: T, col: string) => t.decimal(col, 18, 2).notNullable().defaultTo(0);
const fk = (t: T, col: string, table: string, nullable = false) => {
  const c = t.integer(col);
  if (nullable) c.nullable();
  else c.notNullable();
  t.foreign(col).references('Id').inTable(table);
  t.index([col]);
};
/** Child rows are removed with their parent (they are replaced wholesale on update). */
const parent = (t: T, col: string, table: string) => {
  t.integer(col).notNullable();
  t.foreign(col).references('Id').inTable(table).onDelete('CASCADE');
  t.index([col]);
};

const TABLES: Array<[string, (t: T) => void]> = [
  // ── Payroll ───────────────────────────────────────────────────────────────
  ['PayGroups', (t) => { name(t); fk(t, 'CompanyId', 'OrgUnits'); }],
  ['SalaryGrades', (t) => name(t)],
  ['TaxYears', (t) => { name(t, 100); t.date('StartDate').notNullable(); t.date('EndDate').notNullable(); }],
  ['LoanTypes', (t) => name(t)],
  ['Loans', (t) => {
    fk(t, 'EmployeeId', 'Employees'); fk(t, 'LoanTypeId', 'LoanTypes');
    t.date('IssuedDate').nullable(); money(t, 'Amount'); t.integer('NoOfInstallments').notNullable();
    t.decimal('InterestRate', 9, 4).notNullable().defaultTo(0); t.string('InterestType', 30).notNullable();
    t.integer('FirstInstallmentYear').notNullable(); t.integer('FirstInstallmentMonth').notNullable();
    t.string('Notes', 1000).nullable(); t.string('Status', 30).notNullable();
  }],
  ['AdvancePayments', (t) => {
    fk(t, 'EmployeeId', 'Employees'); t.date('Date').notNullable(); money(t, 'Amount'); money(t, 'Deducted'); t.string('Remarks', 500).nullable();
  }],
  ['ApprovedOTHours', (t) => { fk(t, 'EmployeeId', 'Employees'); t.date('Date').notNullable(); t.decimal('MaxOTHours', 6, 2).notNullable(); }],
  ['NoPayAdjustments', (t) => {
    fk(t, 'EmployeeId', 'Employees'); t.integer('Year').notNullable(); t.integer('Month').notNullable();
    t.decimal('NumberOfDays', 6, 2).notNullable(); t.string('Remarks', 500).nullable();
  }],
  ['Allowances', (t) => {
    name(t); t.integer('DisplaySequence').notNullable().defaultTo(0);
    t.string('Basis', 50).notNullable(); t.string('Type', 50).notNullable(); t.string('EvaluationMethod', 50).notNullable();
    for (const c of ['DeductNoPay', 'ConsiderForBasic', 'ConsiderForEPF', 'ConsiderForPayee', 'ConsiderForPayslip', 'AttendanceAllowance']) {
      t.boolean(c).notNullable().defaultTo(false);
    }
    t.string('Remarks', 500).nullable();
  }],
  ['Deductions', (t) => {
    name(t); t.string('Basis', 50).notNullable(); t.string('Type', 50).notNullable(); t.string('EvaluationMethod', 50).notNullable();
    t.boolean('ConsiderForPayslip').notNullable().defaultTo(false); t.string('Remarks', 500).nullable();
  }],
  ['VariableAllowanceEntries', (t) => {
    fk(t, 'EmployeeId', 'Employees'); fk(t, 'AllowanceId', 'Allowances'); t.integer('Year').notNullable(); t.integer('Month').notNullable(); money(t, 'Amount');
  }],
  ['VariableDeductionEntries', (t) => {
    fk(t, 'EmployeeId', 'Employees'); fk(t, 'DeductionId', 'Deductions'); t.integer('Year').notNullable(); t.integer('Month').notNullable(); money(t, 'Amount');
  }],
  ['BankTransferDefinitions', (t) => { name(t); t.boolean('IsActive').notNullable().defaultTo(true); t.string('Description', 500).nullable(); }],
  ['BankTransferDefinitionItems', (t) => { parent(t, 'BankTransferDefinitionId', 'BankTransferDefinitions'); name(t); }],

  // ── Performance ───────────────────────────────────────────────────────────
  ['PerformanceScales', (t) => name(t)],
  ['PerformanceScaleValues', (t) => {
    parent(t, 'PerformanceScaleId', 'PerformanceScales'); t.decimal('Value', 9, 2).notNullable(); t.string('Label', 200).notNullable();
  }],
  ['CompetencyGroups', (t) => { name(t); t.string('Description', 1000).notNullable().defaultTo(''); }],
  ['CompetencyAreas', (t) => { name(t); t.string('Description', 1000).notNullable().defaultTo(''); fk(t, 'CompetencyGroupId', 'CompetencyGroups'); }],
  ['Competencies', (t) => {
    name(t); t.string('Description', 1000).notNullable().defaultTo('');
    fk(t, 'CompetencyAreaId', 'CompetencyAreas'); fk(t, 'PerformanceScaleId', 'PerformanceScales');
  }],
  ['CompetencyScaleValues', (t) => {
    parent(t, 'CompetencyId', 'Competencies'); t.decimal('Value', 9, 2).notNullable();
    t.string('Label', 200).notNullable(); t.string('Description', 1000).notNullable().defaultTo('');
  }],
  ['ProficiencyProfiles', (t) => { name(t); fk(t, 'DesignationId', 'Designations', true); t.string('Description', 1000).notNullable().defaultTo(''); }],
  ['ProficiencyProfileCompetencies', (t) => {
    parent(t, 'ProficiencyProfileId', 'ProficiencyProfiles'); fk(t, 'CompetencyId', 'Competencies');
    t.string('CompetencyScaleName', 200).notNullable().defaultTo(''); t.string('CompetencyScaleValue', 200).notNullable().defaultTo('');
  }],
  ['PerformanceEvaluations', (t) => {
    name(t); t.string('Description', 1000).notNullable().defaultTo(''); t.integer('Year').notNullable();
    t.date('StartDate').notNullable(); t.date('EndDate').notNullable(); t.string('EvaluationMethod', 50).notNullable();
    for (const c of ['SelfWeightage', 'SupervisorWeightage', 'PeerWeightage', 'SubordinateWeightage']) t.decimal(c, 6, 2).notNullable().defaultTo(0);
  }],
  ['PerformanceEvaluationEmployees', (t) => { parent(t, 'PerformanceEvaluationId', 'PerformanceEvaluations'); fk(t, 'EmployeeId', 'Employees'); }],
  ['PerformanceEvaluationStages', (t) => {
    parent(t, 'PerformanceEvaluationId', 'PerformanceEvaluations'); name(t);
    t.date('StartDate').notNullable(); t.date('EndDate').notNullable(); t.integer('Order').notNullable().defaultTo(0);
  }],
  ['GoalGroups', (t) => name(t)],
  ['GoalProposals', (t) => {
    fk(t, 'PerformanceEvaluationId', 'PerformanceEvaluations'); fk(t, 'EmployeeId', 'Employees');
    t.date('FromDate').notNullable(); t.date('ToDate').notNullable();
  }],
  ['GoalProposalItems', (t) => {
    parent(t, 'GoalProposalId', 'GoalProposals'); fk(t, 'GoalGroupId', 'GoalGroups');
    t.string('Description', 1000).notNullable().defaultTo(''); t.decimal('Weight', 6, 2).notNullable().defaultTo(0);
  }],
  ['AssessmentSheets', (t) => {
    fk(t, 'PerformanceEvaluationId', 'PerformanceEvaluations'); fk(t, 'PerformanceEvaluationStageId', 'PerformanceEvaluationStages', true);
    fk(t, 'EmployeeId', 'Employees');
  }],

  // ── Training ──────────────────────────────────────────────────────────────
  ['TrainingTypes', (t) => name(t)],
  ['TrainingVenues', (t) => name(t)],
  ['TrainingNeeds', (t) => name(t)],
  ['TrainingInstitutes', (t) => { name(t); fk(t, 'CountryId', 'Countries', true); }],
  ['TrainingSubjects', (t) => name(t)],
  ['TrainingCourseTypes', (t) => name(t)],
  ['TrainingResourcePersons', (t) => name(t)],
  ['TrainingCourses', (t) => {
    name(t); t.string('Description', 2000).nullable(); fk(t, 'TypeId', 'TrainingTypes', true); t.string('DressCode', 200).nullable();
    fk(t, 'ResourcePersonId', 'TrainingResourcePersons', true); fk(t, 'TrainingNeedId', 'TrainingNeeds', true);
  }],
  ['TrainingCourseExpenseItems', (t) => {
    parent(t, 'TrainingCourseId', 'TrainingCourses'); t.string('Expense', 200).notNullable(); money(t, 'Amount');
    t.boolean('PerHead').notNullable().defaultTo(false);
  }],
  ['TrainingPrograms', (t) => {
    name(t); fk(t, 'CourseId', 'TrainingCourses', true);
    t.date('RegistrationCutOffDate').nullable(); t.date('StartDate').nullable(); t.date('EndDate').nullable();
  }],
  ['TrainingProgramParticipants', (t) => { parent(t, 'TrainingProgramId', 'TrainingPrograms'); fk(t, 'EmployeeId', 'Employees'); }],
  ['TrainingProgramSessions', (t) => {
    parent(t, 'TrainingProgramId', 'TrainingPrograms'); t.date('Date').notNullable(); t.string('Venue', 200).nullable();
    t.string('StartTime', 5).nullable(); t.string('EndTime', 5).nullable();
  }],
  ['TrainingNeedApplications', (t) => {
    fk(t, 'EmployeeId', 'Employees'); fk(t, 'TrainingNeedId', 'TrainingNeeds', true); t.string('Objective', 2000).nullable();
    t.string('ApprovedByName', 200).nullable(); t.date('ApprovedDate').nullable();
  }],

  // ── Expenses ──────────────────────────────────────────────────────────────
  ['ExpenseTypes', (t) => name(t)],
  ['ExpenseCategories', (t) => name(t)],
  ['ExpenseItems', (t) => {
    name(t); fk(t, 'CategoryId', 'ExpenseCategories', true); t.decimal('Rate', 18, 2).nullable(); t.string('Unit', 50).nullable();
  }],
  ['ExpenseClaims', (t) => {
    fk(t, 'EmployeeId', 'Employees'); t.date('ClaimDate').notNullable(); fk(t, 'ExpenseTypeId', 'ExpenseTypes', true);
    t.string('Description', 1000).nullable(); money(t, 'TotalAmount'); t.string('Status', 20).notNullable();
    t.datetime('SubmittedAt', { precision: 7 }).nullable(); t.datetime('ApprovedAt', { precision: 7 }).nullable();
    t.string('ApprovedBy', 256).nullable(); t.string('RejectionReason', 1000).nullable();
  }],
  ['ExpenseClaimLines', (t) => {
    parent(t, 'ExpenseClaimId', 'ExpenseClaims'); fk(t, 'ExpenseItemId', 'ExpenseItems', true);
    t.string('Description', 500).notNullable().defaultTo(''); t.decimal('Quantity', 18, 2).notNullable().defaultTo(1);
    money(t, 'UnitRate'); money(t, 'Amount'); t.string('ReceiptNo', 100).nullable();
  }],

  // ── Administration ────────────────────────────────────────────────────────
  ['UserRoles', (t) => { name(t, 256); t.boolean('IsSuperUser').notNullable().defaultTo(false); t.string('AspNetRoleId', 450).notNullable().unique(); }],
  ['UserRolePrivileges', (t) => {
    parent(t, 'UserRoleId', 'UserRoles'); t.string('Module', 100).notNullable();
    for (const c of ['CanView', 'CanAdd', 'CanEdit', 'CanDelete']) t.boolean(c).notNullable().defaultTo(false);
  }],
  ['LoginTimePolicies', (t) => name(t)],
  ['LoginTimePolicyEntries', (t) => {
    parent(t, 'LoginTimePolicyId', 'LoginTimePolicies'); t.string('DayType', 20).notNullable(); t.boolean('WholeDay').notNullable().defaultTo(false);
    for (const c of ['StartHour', 'StartMinute', 'EndHour', 'EndMinute']) t.integer(c).nullable();
  }],
  ['UserProfiles', (t) => {
    t.string('AspNetUserId', 450).notNullable().unique(); name(t);
    t.string('MobileNo', 30).nullable(); fk(t, 'UserRoleId', 'UserRoles', true); t.boolean('IsActive').notNullable().defaultTo(true);
    t.boolean('RestrictLoginTimes').notNullable().defaultTo(false); fk(t, 'LoginTimePolicyId', 'LoginTimePolicies', true);
    t.string('MachineToken', 200).nullable(); fk(t, 'AssignedEmployeeId', 'Employees', true);
    t.string('AllowedPayGroups', 500).nullable(); t.boolean('ShowAllAttendanceData').notNullable().defaultTo(false);
  }],
  ['EvaluationScripts', (t) => { name(t); t.string('ScriptType', 50).notNullable(); t.text('ScriptContent').nullable(); }],
  ['FailedTimeLogs', (t) => {
    t.datetime('DateTime', { precision: 7 }).notNullable(); t.string('MachineNumber', 50).nullable(); t.string('EnrollNumber', 50).nullable();
    t.string('VerifyMode', 50).nullable(); t.string('DutyMode', 50).nullable(); t.string('DeviceSerial', 100).nullable();
    t.string('ErrorMessage', 1000).nullable(); t.datetime('EnteredDate', { precision: 7 }).nullable();
    t.boolean('IsReprocessed').notNullable().defaultTo(false);
  }],
];

export async function up(knex: Knex): Promise<void> {
  for (const [table, build] of TABLES) {
    await knex.schema.createTable(table, (t) => {
      audited(t);
      build(t);
    });
  }

  // Give every existing Identity role and user an editable profile row.
  const now = new Date();
  const roles = await knex('AspNetRoles').select('Id', 'Name');
  for (const r of roles) {
    await knex('UserRoles').insert({
      Name: r.Name ?? '', IsSuperUser: r.Name === 'Admin', AspNetRoleId: r.Id, CreatedAt: now, CreatedBy: 'migration', IsDeleted: false,
    });
  }
  const users = await knex('AspNetUsers as u')
    .leftJoin('AspNetUserRoles as ur', 'ur.UserId', 'u.Id')
    .leftJoin('UserRoles as r', 'r.AspNetRoleId', 'ur.RoleId')
    .select('u.Id', 'u.UserName', 'u.PhoneNumber', knex.raw('MIN(r.Id) as UserRoleId'))
    .groupBy('u.Id', 'u.UserName', 'u.PhoneNumber');
  for (const u of users) {
    await knex('UserProfiles').insert({
      AspNetUserId: u.Id, Name: u.UserName ?? '', MobileNo: u.PhoneNumber ?? null, UserRoleId: u.UserRoleId ?? null,
      IsActive: true, RestrictLoginTimes: false, ShowAllAttendanceData: false, CreatedAt: now, CreatedBy: 'migration', IsDeleted: false,
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  for (const [table] of [...TABLES].reverse()) await knex.schema.dropTableIfExists(table);
}
