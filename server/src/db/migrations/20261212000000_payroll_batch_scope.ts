import type { Knex } from 'knex';

/** A payroll batch covers one company (and optionally one pay group); null means every company. */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('PayrollBatches', (t) => {
    t.integer('CompanyId').nullable().references('Id').inTable('OrgUnits');
    t.integer('PayGroupId').nullable().references('Id').inTable('PayGroups');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('PayrollBatches', (t) => {
    t.dropForeign(['CompanyId']);
    t.dropForeign(['PayGroupId']);
    t.dropColumn('CompanyId');
    t.dropColumn('PayGroupId');
  });
}
