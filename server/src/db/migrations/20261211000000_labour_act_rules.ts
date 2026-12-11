import type { Knex } from 'knex';

/**
 * Labour Act per company (Shop and Office Employees Act or a Wages Board ordinance) and the rule
 * profiles that attendance, payroll and leave apply to each employee through their company.
 */

const SHOP_AND_OFFICE = 1;
const WAGES_BOARD = 2;

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('LabourActRules', (t) => {
    t.increments('Id').primary();
    t.integer('LabourAct').notNullable();
    /** Wages board trade; null for Shop and Office and for the general Wages Board profile. */
    t.string('Trade', 100).nullable();
    t.string('Name', 200).notNullable();
    t.boolean('PayAsDailyWage').notNullable().defaultTo(false);
    t.decimal('NormalHoursPerDay', 5, 2).notNullable();
    t.decimal('NormalHoursPerWeek', 5, 2).notNullable();
    t.decimal('MonthlyHourDivisor', 7, 2).notNullable();
    t.decimal('NoPayDayDivisor', 7, 2).notNullable();
    t.decimal('OTMultiplier', 5, 2).notNullable();
    t.decimal('HolidayMultiplier', 5, 2).notNullable();
    t.decimal('MaxOTHoursPerWeek', 5, 2).nullable();
    t.decimal('AnnualLeaveDays', 5, 2).notNullable();
    t.decimal('CasualLeaveDays', 5, 2).notNullable();
    t.decimal('SickLeaveDays', 5, 2).notNullable();
    t.boolean('ProRataFirstYear').notNullable().defaultTo(true);
    t.string('Remarks', 500).nullable();
    t.datetime('CreatedAt', { precision: 7 }).notNullable();
    t.datetime('UpdatedAt', { precision: 7 }).nullable();
    t.string('CreatedBy', 450).notNullable();
    t.string('UpdatedBy', 450).nullable();
    t.boolean('IsDeleted').notNullable().defaultTo(false);
    t.index(['LabourAct', 'Trade']);
  });

  await knex.schema.alterTable('OrgUnits', (t) => {
    t.integer('LabourAct').notNullable().defaultTo(SHOP_AND_OFFICE);
    t.integer('LabourActRuleId').nullable().references('Id').inTable('LabourActRules');
  });

  // Defaults to be confirmed by HR / legal before payroll relies on them.
  const now = new Date();
  const base = { CreatedAt: now, CreatedBy: 'system', IsDeleted: false, ProRataFirstYear: true };
  await knex('LabourActRules').insert([
    {
      ...base, LabourAct: SHOP_AND_OFFICE, Trade: null, Name: 'Shop and Office Employees Act', PayAsDailyWage: false,
      NormalHoursPerDay: 8, NormalHoursPerWeek: 45, MonthlyHourDivisor: 240, NoPayDayDivisor: 30, OTMultiplier: 1.5,
      HolidayMultiplier: 1.5, MaxOTHoursPerWeek: 12, AnnualLeaveDays: 14, CasualLeaveDays: 7, SickLeaveDays: 0,
      Remarks: 'Default profile; confirm with HR before use.',
    },
    {
      ...base, LabourAct: WAGES_BOARD, Trade: null, Name: 'Wages Board (general)', PayAsDailyWage: true,
      NormalHoursPerDay: 8, NormalHoursPerWeek: 48, MonthlyHourDivisor: 200, NoPayDayDivisor: 25, OTMultiplier: 1.5,
      HolidayMultiplier: 1.5, MaxOTHoursPerWeek: null, AnnualLeaveDays: 14, CasualLeaveDays: 7, SickLeaveDays: 0,
      Remarks: 'Set the rates of the applicable wages board decision for each trade.',
    },
  ]);

  // Existing employees take the Act of the company they belong to (all companies start as Shop and Office).
  await knex('Employees').update({ SalaryMethod: SHOP_AND_OFFICE });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('OrgUnits', (t) => {
    t.dropForeign(['LabourActRuleId']);
    t.dropColumn('LabourActRuleId');
  });
  // SQL Server keeps a default constraint on LabourAct; drop it before the column.
  await knex.raw(`
    DECLARE @c sysname = (SELECT dc.name FROM sys.default_constraints dc
      JOIN sys.columns col ON col.default_object_id = dc.object_id
      WHERE dc.parent_object_id = OBJECT_ID('OrgUnits') AND col.name = 'LabourAct');
    IF @c IS NOT NULL EXEC('ALTER TABLE OrgUnits DROP CONSTRAINT ' + @c);`);
  await knex.schema.alterTable('OrgUnits', (t) => t.dropColumn('LabourAct'));
  await knex.schema.dropTable('LabourActRules');
}
