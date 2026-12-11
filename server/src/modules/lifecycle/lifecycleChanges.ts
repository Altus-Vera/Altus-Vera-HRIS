import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { EmploymentBasis, EmploymentStatus, ProbationStatus } from '../../lib/enums.js';
import { BusinessRuleError, ValidationError } from '../../lib/errors.js';

/**
 * Employee fields a lifecycle application (promotion, transfer, confirmation, resignation …) may change.
 * Each change is recorded with the old and new value when the application is made and applied to the
 * employee when it is approved.
 */
export const CHANGE_FIELDS: Record<string, { label: string; column: string; table?: string; kind: 'id' | 'money' | 'basis' }> = {
  designationId: { label: 'Designation', column: 'DesignationId', table: 'Designations', kind: 'id' },
  gradeId: { label: 'Grade', column: 'GradeId', table: 'Grades', kind: 'id' },
  orgUnitId: { label: 'Org Unit', column: 'OrgUnitId', table: 'OrgUnits', kind: 'id' },
  departmentId: { label: 'Department', column: 'DepartmentId', table: 'Departments', kind: 'id' },
  supervisorId: { label: 'Supervisor', column: 'SupervisorId', table: 'Employees', kind: 'id' },
  costCenterId: { label: 'Cost Center', column: 'CostCenterId', table: 'CostCenters', kind: 'id' },
  salaryGradeId: { label: 'Salary Grade', column: 'SalaryGradeId', table: 'SalaryGrades', kind: 'id' },
  payGroupId: { label: 'Pay Group', column: 'PayGroupId', table: 'PayGroups', kind: 'id' },
  basicSalary: { label: 'Basic Salary', column: 'BasicSalary', kind: 'money' },
  basis: { label: 'Employment Basis', column: 'Basis', kind: 'basis' },
};

/** What each built-in application type does to the employee on approval, besides its field changes. */
export type TypeEffect = 'confirmation' | 'resignation' | 'none';
export const typeEffect = (typeName: string): TypeEffect => {
  const n = typeName.trim().toLowerCase();
  if (n.includes('confirm')) return 'confirmation';
  if (n.includes('resign') || n.includes('terminat') || n.includes('retire')) return 'resignation';
  return 'none';
};

const toValue = (field: string, raw: string): number => {
  const def = CHANGE_FIELDS[field];
  if (def.kind === 'basis') {
    const key = Object.keys(EmploymentBasis).find((k) => k.toLowerCase() === raw.trim().toLowerCase());
    const n = key ? EmploymentBasis[key as keyof typeof EmploymentBasis] : Number(raw);
    if (!Object.values(EmploymentBasis).includes(n as never)) throw new ValidationError([`'${def.label}' must be Permanent, Contract or Casual.`]);
    return n;
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || (def.kind === 'id' && (!Number.isInteger(n) || n <= 0)) || (def.kind === 'money' && n < 0)) {
    throw new ValidationError([`'${def.label}' has an invalid value.`]);
  }
  return n;
};

/** Validates proposed changes and returns rows with the employee's current values as old values. */
export async function prepareChanges(db: Knex, employeeId: number, changes: Array<{ fieldName: string; newValue: string }>) {
  const emp = await live(db, 'Employees').where('Id', employeeId).first();
  if (!emp) throw new BusinessRuleError('The employee does not exist.');
  const seen = new Set<string>();
  const rows = [];
  for (const c of changes) {
    const def = CHANGE_FIELDS[c.fieldName];
    if (!def) throw new ValidationError([`'${c.fieldName}' cannot be changed through a lifecycle application.`]);
    if (seen.has(c.fieldName)) throw new ValidationError([`'${def.label}' is listed more than once.`]);
    seen.add(c.fieldName);
    const value = toValue(c.fieldName, c.newValue);
    if (def.table && !(await live(db, def.table).where('Id', value).first('Id'))) {
      throw new ValidationError([`The selected ${def.label.toLowerCase()} does not exist.`]);
    }
    if (c.fieldName === 'supervisorId' && value === employeeId) throw new ValidationError(['An employee cannot supervise themselves.']);
    const old = emp[def.column];
    rows.push({ FieldName: c.fieldName, OldValue: old === null || old === undefined ? null : String(old), NewValue: String(value) });
  }
  return rows;
}

/**
 * Applies an approved application to the employee in one transaction: its field changes, plus
 * confirmation (probation confirmed, status Active) or resignation (resigned, status Resigned, and
 * inactive from the effective date — immediately when the date has passed).
 */
export async function applyApproved(
  trx: Knex.Transaction,
  app: { EmployeeId: number; EffectiveDate: Date },
  typeName: string,
  changes: Array<{ FieldName: string; NewValue: string | null }>,
  mandatory: string[],
  by: string,
): Promise<void> {
  const missing = mandatory.filter((f) => !changes.some((c) => c.FieldName === f && c.NewValue !== null));
  if (missing.length) {
    throw new BusinessRuleError(`This application type needs a new value for: ${missing.map((f) => CHANGE_FIELDS[f]?.label ?? f).join(', ')}.`);
  }
  const update: Record<string, unknown> = {};
  for (const c of changes) {
    const def = CHANGE_FIELDS[c.FieldName];
    if (def && c.NewValue !== null) update[def.column] = toValue(c.FieldName, c.NewValue);
  }
  const effective = new Date(app.EffectiveDate);
  switch (typeEffect(typeName)) {
    case 'confirmation':
      Object.assign(update, { ProbationStatus: ProbationStatus.Confirmed, ProbationConfirmedDate: effective, Status: EmploymentStatus.Active });
      if (!update.Basis) update.Basis = EmploymentBasis.Permanent;
      break;
    case 'resignation':
      Object.assign(update, { IsResigned: true, ResignedDate: effective, Status: EmploymentStatus.Resigned });
      if (effective <= new Date()) update.IsActive = false;
      break;
    default:
      break;
  }
  if (Object.keys(update).length) {
    await trx('Employees').where({ Id: app.EmployeeId }).update({ ...update, UpdatedAt: new Date(), UpdatedBy: by });
  }
}

/** Deactivates employees whose approved resignation date has now passed. Run before payroll and daily. */
export async function deactivateResigned(db: Knex): Promise<number> {
  return db('Employees').where({ IsResigned: true, IsActive: true, IsDeleted: false }).where('ResignedDate', '<=', new Date())
    .update({ IsActive: false, UpdatedAt: new Date(), UpdatedBy: 'system' });
}
