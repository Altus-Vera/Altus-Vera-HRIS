import { db } from '../../db/knex.js';
import { existsLive, insertRow, live, updateRow, type Row } from '../../db/repository.js';

export const dataCenterRepository = {
  exists: (table: string, where: Row) => existsLive(db, table, where),
  insert: (table: string, row: Row, by: string) => insertRow(db, table, row, by),
  update: (table: string, entity: string, id: number, row: Row, by: string) => updateRow(db, table, entity, id, row, by),
  first: (table: string, where: Row) => live(db, table).where(where).first() as Promise<Row | undefined>,
  employeeIdByStaffNo: async (staffNo: string): Promise<number | undefined> => {
    if (!/^\d+$/.test(staffNo.trim())) return undefined;
    const row = await live(db, 'Employees').where('StaffNo', Number(staffNo.trim())).first('Id');
    return row?.Id as number | undefined;
  },
};
