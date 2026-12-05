import { db } from '../../db/knex.js';
import { insertRow, leftJoinLive, live, softDelete, updateRow, type Row } from '../../db/repository.js';

export const orgUnitRepository = {
  /** All live org units with level, location and parent names, ordered by level then name. */
  listDetailed(): Promise<Row[]> {
    let q = live(db, 'OrgUnits', 'o');
    q = leftJoinLive(q, 'OrgUnitLevels', 'l', 'o.OrgUnitLevelId');
    q = leftJoinLive(q, 'Locations', 'loc', 'o.LocationId');
    q = leftJoinLive(q, 'OrgUnits', 'p', 'o.ParentOrgUnitId');
    return q
      .select('o.*', 'l.Name as LevelName', 'l.LevelId as LevelOrder', 'loc.Name as LocationName', 'p.Name as ParentName')
      .orderBy([{ column: 'l.LevelId' }, { column: 'o.Name' }]);
  },
  create: (row: Row, by: string) => insertRow(db, 'OrgUnits', row, by),
  update: (id: number, row: Row, by: string) => updateRow(db, 'OrgUnits', 'OrgUnit', id, row, by),
  remove: (id: number, by: string) => softDelete(db, 'OrgUnits', 'OrgUnit', id, by),
};
