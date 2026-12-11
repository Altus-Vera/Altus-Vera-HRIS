import type { Knex } from 'knex';
import { randomUUID } from 'node:crypto';

/**
 * Role-based access control matrix. Each role (UserRoles) gets:
 * - module rights (UserRolePrivileges: view, add, edit, delete and now approve);
 * - a data scope: 1 all, 2 own company, 3 own department (org unit and below), 4 direct reports, 5 self;
 * - field groups it may see on employee records: identity, contact, personal, salary, bank.
 * Seeds a Sri Lankan HR role set alongside the existing Admin, HR, Manager and Employee roles.
 */
const ALL_FIELDS = 'identity,contact,personal,salary,bank';
type P = [module: string, view: 1 | 0, add: 1 | 0, edit: 1 | 0, del: 1 | 0, approve: 1 | 0];
const MODULES = ['dashboard', 'organization', 'employees', 'lifecycle', 'attendance', 'leave', 'payroll', 'statutory', 'expenses',
  'performance', 'training', 'analytics', 'data_center', 'administration', 'ai', 'self_service'];
const all = (m: string): P => [m, 1, 1, 1, 1, 1];
const view = (m: string): P => [m, 1, 0, 0, 0, 0];

const ROLES: Array<{ name: string; description: string; scope: number; fields: string; privileges: P[] }> = [
  { name: 'HR', description: 'HR Manager: runs all HR processes and approves them.', scope: 1, fields: ALL_FIELDS,
    privileges: [...MODULES.filter((m) => m !== 'administration').map(all), view('administration')] },
  { name: 'Manager', description: 'Department head: their department and the units below it.', scope: 3, fields: 'contact',
    privileges: [view('dashboard'), view('organization'), view('employees'), ['lifecycle', 1, 1, 0, 0, 1], view('attendance'), ['leave', 1, 1, 1, 0, 1],
      ['performance', 1, 1, 1, 0, 1], ['training', 1, 1, 0, 0, 1], ['expenses', 1, 0, 0, 0, 1], view('analytics'), all('self_service')] },
  { name: 'Employee', description: 'Employee self-service: own profile, leave and payslips.', scope: 5, fields: ALL_FIELDS,
    privileges: [all('self_service')] },
  { name: 'HR Executive', description: 'Maintains employee records, leave, attendance and training; no pay data.', scope: 1, fields: 'identity,contact,personal',
    privileges: [view('dashboard'), view('organization'), ['employees', 1, 1, 1, 0, 0], ['lifecycle', 1, 1, 1, 0, 0], ['attendance', 1, 1, 1, 1, 0],
      ['leave', 1, 1, 1, 1, 1], ['training', 1, 1, 1, 1, 0], view('performance'), view('analytics'), all('self_service')] },
  { name: 'Payroll Officer', description: 'Prepares payroll, statutory returns and bank files; cannot approve payroll.', scope: 1, fields: 'identity,salary,bank',
    privileges: [view('dashboard'), view('organization'), view('employees'), view('attendance'), view('leave'), ['payroll', 1, 1, 1, 1, 0],
      view('statutory'), all('self_service')] },
  { name: 'Finance Manager', description: 'Approves payroll and expenses; plans salary costs.', scope: 1, fields: 'salary,bank',
    privileges: [view('dashboard'), view('organization'), view('employees'), ['payroll', 1, 0, 0, 0, 1], view('statutory'), ['expenses', 1, 0, 0, 0, 1],
      view('analytics'), all('self_service')] },
  { name: 'Supervisor', description: 'Line supervisor: their direct reports only.', scope: 4, fields: 'contact',
    privileges: [view('dashboard'), view('employees'), view('attendance'), ['leave', 1, 1, 0, 0, 1], ['performance', 1, 1, 1, 0, 0], all('self_service')] },
  { name: 'Auditor', description: 'Read-only access for internal or Labour Department audits.', scope: 1, fields: 'identity,contact,salary,bank',
    privileges: MODULES.filter((m) => !['administration', 'ai', 'data_center'].includes(m)).map(view) },
];

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('UserRoles', (t) => {
    t.integer('DataScope').notNullable().defaultTo(1);
    t.string('FieldGroups', 200).notNullable().defaultTo(ALL_FIELDS);
    t.string('Description', 300).nullable();
  });
  await knex.schema.alterTable('UserRolePrivileges', (t) => {
    t.boolean('CanApprove').notNullable().defaultTo(false);
  });

  const now = new Date();
  for (const r of ROLES) {
    let role = await knex('UserRoles').where({ Name: r.name, IsDeleted: false }).first('Id');
    if (!role) {
      const aspId = randomUUID();
      await knex('AspNetRoles').insert({ Id: aspId, Name: r.name, NormalizedName: r.name.toUpperCase(), ConcurrencyStamp: randomUUID() });
      const [ins] = await knex('UserRoles').insert({
        Name: r.name, IsSuperUser: false, AspNetRoleId: aspId, CreatedAt: now, CreatedBy: 'migration', IsDeleted: false,
      }).returning('Id');
      role = { Id: (ins as { Id: number }).Id ?? ins };
    }
    await knex('UserRoles').where({ Id: role.Id }).update({ DataScope: r.scope, FieldGroups: r.fields, Description: r.description });
    await knex('UserRolePrivileges').where({ UserRoleId: role.Id }).delete();
    for (const [Module, v, a, e, d, ap] of r.privileges) {
      await knex('UserRolePrivileges').insert({
        UserRoleId: role.Id, Module, CanView: !!v, CanAdd: !!a, CanEdit: !!e, CanDelete: !!d, CanApprove: !!ap, CreatedAt: now, CreatedBy: 'migration', IsDeleted: false,
      });
    }
  }
  await knex('UserRoles').where({ Name: 'Admin' }).update({ Description: 'System administrator: full access.' });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('UserRolePrivileges', (t) => t.dropColumn('CanApprove'));
  await knex.schema.alterTable('UserRoles', (t) => {
    t.dropColumn('DataScope');
    t.dropColumn('FieldGroups');
    t.dropColumn('Description');
  });
}
