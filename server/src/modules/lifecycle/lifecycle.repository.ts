import { db } from '../../db/knex.js';
import { insertRow, leftJoinLive, live, softDelete, updateRow, type Row } from '../../db/repository.js';

export const lifecycleRepository = {
  insert: (table: string, row: Row, by: string) => insertRow(db, table, row, by),
  update: (table: string, entity: string, id: number, row: Row, by: string) => updateRow(db, table, entity, id, row, by),
  remove: (table: string, entity: string, id: number, by: string) => softDelete(db, table, entity, id, by),
  find: (table: string, id: number) => live(db, table).where({ Id: id }).first() as Promise<Row | undefined>,
  listByName: (table: string) => live(db, table).orderBy('Name') as Promise<Row[]>,

  typeFields: (typeId: number) => live(db, 'LifecycleApplicationTypeFields').where({ TypeId: typeId }).orderBy('Id') as Promise<Row[]>,
  typeReasons: (typeId: number) =>
    leftJoinLive(live(db, 'LifecycleApplicationTypeReasons', 'tr'), 'LifecycleReasons', 'r', 'tr.ReasonId')
      .where('tr.TypeId', typeId)
      .select('tr.Id', 'tr.ReasonId', 'r.Name as ReasonName')
      .orderBy('tr.Id') as Promise<Row[]>,

  applications(status?: number, id?: number): Promise<Row[]> {
    let q = live(db, 'LifecycleApplications', 'a');
    q = leftJoinLive(q, 'Employees', 'e', 'a.EmployeeId');
    q = leftJoinLive(q, 'LifecycleApplicationTypes', 't', 'a.TypeId');
    q = leftJoinLive(q, 'LifecycleReasons', 'r', 'a.ReasonId');
    if (status !== undefined) q.where('a.Status', status);
    if (id !== undefined) q.where('a.Id', id);
    return q.select('a.*', 'e.FullName', 't.Name as TypeName', 'r.Name as ReasonName').orderBy('a.Date', 'desc');
  },
  changes: (applicationId: number) =>
    live(db, 'LifecycleApplicationChanges').where({ ApplicationId: applicationId }).orderBy('Id') as Promise<Row[]>,
};
