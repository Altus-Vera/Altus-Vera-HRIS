import type { Row } from '../../db/repository.js';
import { parse } from '../../lib/http.js';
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
});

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

  create: (body: unknown, by: string) => repo.create(toRow(parse(orgUnitSchema, body)), by),
  update: (id: number, body: unknown, by: string) => repo.update(id, toRow(parse(orgUnitSchema, body)), by),
  remove: (id: number, by: string) => repo.remove(id, by),
};
