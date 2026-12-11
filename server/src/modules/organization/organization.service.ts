import type { Row } from '../../db/repository.js';
import { db } from '../../db/knex.js';
import { enumName, SalaryMethod } from '../../lib/enums.js';
import { BusinessRuleError } from '../../lib/errors.js';
import { parse } from '../../lib/http.js';
import { syncEmployeeActs } from '../../lib/labourAct.js';
import { orgUnitRepository as repo } from './organization.repository.js';
import { orgUnitSchema, type OrgUnitInput } from './organization.schemas.js';

interface TreeNode {
  id: number;
  name: string;
  abbreviation: string;
  levelName: string | null;
  isActive: boolean;
  children: TreeNode[];
}

const toRow = (i: OrgUnitInput): Row => ({
  Name: i.name,
  Abbreviation: i.abbreviation,
  OrgUnitLevelId: i.orgUnitLevelId ?? null,
  LocationId: i.locationId ?? null,
  ParentOrgUnitId: i.parentOrgUnitId ?? null,
  Address: i.address ?? null,
  PhoneNo: i.phoneNo ?? null,
  FaxNo: i.faxNo ?? null,
  Email: i.email || null,
  IsActive: i.isActive,
  IsCompany: i.isCompany,
  LabourAct: i.labourAct,
  LabourActRuleId: i.labourActRuleId ?? null,
});

async function checkRule(i: OrgUnitInput) {
  if (!i.labourActRuleId) return;
  const r = await db('LabourActRules').where({ Id: i.labourActRuleId, IsDeleted: false }).first('LabourAct');
  if (!r) throw new BusinessRuleError('The selected Labour Act rule profile does not exist.');
  if (r.LabourAct !== i.labourAct) throw new BusinessRuleError('The rule profile belongs to a different Labour Act.');
}

export const orgUnitService = {
  async list() {
    const units = await repo.listDetailed();
    const byId = new Map(units.map((u) => [u.Id as number, u]));
    const pathOf = (u: Row): string => {
      const parts: string[] = [];
      const seen = new Set<number>();
      let cur: Row | undefined = u;
      while (cur && !seen.has(cur.Id as number)) {
        seen.add(cur.Id as number);
        parts.unshift(cur.Name as string);
        cur = cur.ParentOrgUnitId ? byId.get(cur.ParentOrgUnitId as number) : undefined;
      }
      return parts.join(' > ');
    };
    return units.map((o) => ({
      id: o.Id,
      name: o.Name,
      abbreviation: o.Abbreviation,
      orgUnitLevelId: o.OrgUnitLevelId,
      levelName: o.LevelName ?? null,
      locationId: o.LocationId,
      locationName: o.LocationName ?? null,
      parentOrgUnitId: o.ParentOrgUnitId,
      parentName: o.ParentName ?? null,
      address: o.Address,
      phoneNo: o.PhoneNo,
      faxNo: o.FaxNo,
      email: o.Email,
      isActive: o.IsActive,
      isCompany: o.IsCompany,
      labourAct: enumName(SalaryMethod, o.LabourAct),
      labourActRuleId: o.LabourActRuleId ?? null,
      path: pathOf(o),
    }));
  },

  async tree(): Promise<TreeNode[]> {
    const units = await repo.listDetailed();
    const build = (parentId: number | null, depth: number): TreeNode[] =>
      depth > 50
        ? []
        : units
            .filter((o) => ((o.ParentOrgUnitId as number | null) ?? null) === parentId)
            .map((o) => ({
              id: o.Id as number,
              name: o.Name as string,
              abbreviation: o.Abbreviation as string,
              levelName: (o.LevelName as string) ?? null,
              isActive: o.IsActive as boolean,
              children: build(o.Id as number, depth + 1),
            }));
    return build(null, 0);
  },

  async create(body: unknown, by: string) {
    const i = parse(orgUnitSchema, body);
    await checkRule(i);
    const id = await repo.create(toRow(i), by);
    await syncEmployeeActs(db);
    return id;
  },
  /** Saving a unit re-applies the Act of every company to its employees. */
  async update(id: number, body: unknown, by: string) {
    const i = parse(orgUnitSchema, body);
    await checkRule(i);
    await repo.update(id, toRow(i), by);
    await syncEmployeeActs(db);
  },
  async remove(id: number, by: string) {
    await repo.remove(id, by);
    await syncEmployeeActs(db);
  },
};
