import type { Knex } from 'knex';
import { db, type Db } from '../../db/knex.js';
import { existsLive, insertRow, leftJoinLive, live, softDelete, updateRow, type Row } from '../../db/repository.js';

export interface EmployeeFilter {
  search?: string;
  departmentId?: number;
  subDepartmentId?: number;
  orgUnitId?: number;
  designationId?: number;
  isActive?: boolean;
}

export const employeeRepository = {
  async list(f: EmployeeFilter): Promise<Row[]> {
    let q = live(db, 'Employees', 'e');
    q = leftJoinLive(q, 'Designations', 'd', 'e.DesignationId');
    q = leftJoinLive(q, 'OrgUnits', 'o', 'e.OrgUnitId');
    q = leftJoinLive(q, 'Departments', 'dep', 'e.DepartmentId');
    if (f.search) {
      const s = `%${f.search.toLowerCase().replace(/[%_[]/g, (c) => `[${c}]`)}%`;
      q.where((w: Knex.QueryBuilder) =>
        w
          .whereRaw('LOWER(e."FullName") LIKE ?', [s])
          .orWhereRaw('LOWER(e."NameWithInitials") LIKE ?', [s])
          .orWhereRaw('CAST(e."StaffNo" AS varchar(20)) LIKE ?', [s])
          .orWhereRaw('LOWER(e."EPFNo") LIKE ?', [s])
          .orWhereRaw('LOWER(e."WorkEmail") LIKE ?', [s]),
      );
    }
    if (f.departmentId !== undefined) q.where('e.DepartmentId', f.departmentId);
    if (f.subDepartmentId !== undefined) q.where('e.SubDepartmentId', f.subDepartmentId);
    if (f.orgUnitId !== undefined) {
      // A company or branch includes the employees of every unit below it.
      const units = (await live(db, 'OrgUnits').select('Id', 'ParentOrgUnitId')) as Array<{ Id: number; ParentOrgUnitId: number | null }>;
      const tree = [f.orgUnitId];
      for (let i = 0; i < tree.length; i++) for (const u of units) if (u.ParentOrgUnitId === tree[i]) tree.push(u.Id);
      q.whereIn('e.OrgUnitId', tree);
    }
    if (f.designationId !== undefined) q.where('e.DesignationId', f.designationId);
    if (f.isActive !== undefined) q.where('e.IsActive', f.isActive);
    return q
      .select('e.Id', 'e.StaffNo', 'e.EPFNo', 'e.NameWithInitials', 'e.FullName', 'e.IsActive',
        'd.Title as DesignationTitle', 'o.Name as OrgUnitName', 'dep.Name as DepartmentName')
      .orderBy('e.StaffNo');
  },

  getDetailed(id: number): Promise<Row | undefined> {
    let q = live(db, 'Employees', 'e').where('e.Id', id);
    q = leftJoinLive(q, 'Nationalities', 'n', 'e.NationalityId');
    q = leftJoinLive(q, 'Grades', 'g', 'e.GradeId');
    q = leftJoinLive(q, 'Designations', 'd', 'e.DesignationId');
    q = leftJoinLive(q, 'OrgUnits', 'o', 'e.OrgUnitId');
    q = leftJoinLive(q, 'Departments', 'dep', 'e.DepartmentId');
    q = leftJoinLive(q, 'Employees', 'sup', 'e.SupervisorId');
    q = leftJoinLive(q, 'CostCenters', 'cc', 'e.CostCenterId');
    q = leftJoinLive(q, 'TaxTables', 'tt', 'e.TaxTableId');
    q = leftJoinLive(q, 'MemberStatusDescriptions', 'ms', 'e.MemberStatusDescriptionId');
    q = leftJoinLive(q, 'OccupationalGradeDescriptions', 'og', 'e.OccupationalGradeDescriptionId');
    return q
      .first(
        'e.*',
        'n.Name as NationalityName', 'g.Name as GradeCode', 'd.Title as DesignationTitle', 'o.Name as OrgUnitName',
        'dep.Name as DepartmentName', 'sup.FullName as SupervisorName', 'cc.Name as CostCenterName',
        'tt.Name as TaxTableName', 'ms.Name as MemberStatusDescriptionName', 'og.Name as OccupationalGradeDescriptionName',
      );
  },

  exists: (id: number, trx: Db = db) => existsLive(trx, 'Employees', { Id: id }),
  create: (row: Row, by: string, trx: Db = db) => insertRow(trx, 'Employees', row, by),
  update: (id: number, row: Row, by: string) => updateRow(db, 'Employees', 'Employee', id, row, by),
  remove: (id: number, by: string) => softDelete(db, 'Employees', 'Employee', id, by),

  listChildren(table: string, employeeId: number, orderBy: Array<{ column: string; order: 'asc' | 'desc' }>) {
    return live(db, table).where({ EmployeeId: employeeId }).orderBy(orderBy) as Promise<Row[]>;
  },
  findChild(table: string, employeeId: number, id: number) {
    return live(db, table).where({ Id: id, EmployeeId: employeeId }).first() as Promise<Row | undefined>;
  },
  addChild: (table: string, row: Row, by: string) => insertRow(db, table, row, by),
  updateChild: (table: string, entity: string, employeeId: number, id: number, row: Row, by: string) =>
    updateRow(db, table, entity, id, row, by, { EmployeeId: employeeId }),
  removeChild: (table: string, entity: string, employeeId: number, id: number, by: string) =>
    softDelete(db, table, entity, id, by, { EmployeeId: employeeId }),
};

export const designationRepository = {
  list(): Promise<Row[]> {
    return leftJoinLive(live(db, 'Designations', 'd'), 'OrgUnits', 'o', 'd.OrgUnitId')
      .select('d.*', 'o.Name as OrgUnitName')
      .orderBy('d.Title');
  },
  create: (row: Row, by: string) => insertRow(db, 'Designations', row, by),
  update: (id: number, row: Row, by: string) => updateRow(db, 'Designations', 'Designation', id, row, by),
  remove: (id: number, by: string) => softDelete(db, 'Designations', 'Designation', id, by),
};
