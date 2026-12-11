import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';
import type { Knex } from 'knex';
import { db } from '../db/knex.js';
import { ForbiddenError, UnauthorizedError } from './errors.js';

/**
 * Role-based access control. A user's role (UserProfiles.UserRoleId, or the role matching their
 * sign-in role) defines:
 * - module rights: view / add / edit / delete / approve per module (UserRolePrivileges);
 * - data scope: which employees' records they can reach (all, own company, own department and the
 *   units below it, direct reports, or only themselves);
 * - field groups: which sensitive parts of an employee record they can see and change.
 * An employee can always see their own record in full.
 */
export type Action = 'view' | 'add' | 'edit' | 'delete' | 'approve';
export type FieldGroup = 'identity' | 'contact' | 'personal' | 'salary' | 'bank';
export const FIELD_GROUPS: FieldGroup[] = ['identity', 'contact', 'personal', 'salary', 'bank'];
export const DataScope = { All: 1, Company: 2, Department: 3, DirectReports: 4, Self: 5 } as const;
export const SCOPE_NAMES: Record<number, string> = { 1: 'All', 2: 'Company', 3: 'Department', 4: 'DirectReports', 5: 'Self' };

export const MODULES = [
  'dashboard', 'organization', 'employees', 'lifecycle', 'attendance', 'leave', 'payroll', 'statutory', 'expenses',
  'performance', 'training', 'analytics', 'data_center', 'administration', 'ai', 'self_service',
] as const;
export type ModuleKey = (typeof MODULES)[number];

export interface Access {
  superUser: boolean;
  roleName: string | null;
  scope: number;
  fields: Set<FieldGroup>;
  rights: Map<string, Set<Action>>;
  employeeId: number | null;
  /** Employees in scope; null means everyone. Resolved lazily and cached per request. */
  scopeIds?: Set<number> | null;
}

/** Employee record fields per group: DTO keys and the matching table columns. */
export const FIELD_MAP: Record<FieldGroup, { dto: string[]; columns: string[]; subRecords: string[] }> = {
  identity: {
    dto: ['nicNo', 'nicIssuedDate', 'passportNo', 'passportIssuedDate', 'passportExpiryDate', 'drivingLicenseNo', 'drivingLicenseIssuedDate',
      'drivingLicenseExpiryDate', 'tinNo', 'tinIssuedDate', 'epfNo'],
    columns: ['NICNo', 'NICIssuedDate', 'PassportNo', 'PassportIssuedDate', 'PassportExpiryDate', 'DrivingLicenseNo', 'DrivingLicenseIssuedDate',
      'DrivingLicenseExpiryDate', 'TINNo', 'TINIssuedDate', 'EPFNo'],
    subRecords: ['attachments'],
  },
  contact: {
    dto: ['livingAddress', 'permanentAddress', 'mobilePhone', 'homePhone', 'personalEmail'],
    columns: ['LivingAddress', 'PermanentAddress', 'MobilePhone', 'HomePhone', 'PersonalEmail'],
    subRecords: ['emergency-contacts'],
  },
  personal: {
    dto: ['dateOfBirth', 'bloodGroup', 'race', 'religion', 'maritalStatus', 'marriedDate', 'maidenName', 'nationalityId', 'nationalityName'],
    columns: ['DateOfBirth', 'BloodGroup', 'Race', 'Religion', 'MaritalStatus', 'MarriedDate', 'MaidenName', 'NationalityId'],
    subRecords: ['dependents'],
  },
  salary: {
    dto: ['basicSalary', 'dailyWage', 'payAsDailyWage', 'salaryGradeId', 'salaryMethod', 'payGroupId', 'paymentMethod', 'payOT', 'payEarlyOT', 'holidayOT',
      'otMethod', 'customOTRate', 'otRate1', 'otRate2', 'otRate3', 'deductLate', 'deductNoPay', 'taxTableId', 'taxTableName', 'epf', 'etf', 'payee',
      'memberStatusDescriptionId', 'memberStatusDescriptionName', 'occupationalGradeDescriptionId', 'occupationalGradeDescriptionName'],
    columns: ['BasicSalary', 'DailyWage', 'PayAsDailyWage', 'SalaryGradeId', 'SalaryMethod', 'PayGroupId', 'PaymentMethod', 'PayOT', 'PayEarlyOT', 'HolidayOT',
      'OTMethod', 'CustomOTRate', 'OTRate1', 'OTRate2', 'OTRate3', 'DeductLate', 'DeductNoPay', 'TaxTableId', 'EPF', 'ETF', 'Payee',
      'MemberStatusDescriptionId', 'OccupationalGradeDescriptionId'],
    subRecords: [],
  },
  bank: { dto: [], columns: [], subRecords: ['bank-accounts'] },
};

const store = new AsyncLocalStorage<Access>();
/** Access of the user making the current request, if any (undefined in scripts and tests' direct calls). */
export const currentAccess = (): Access | undefined => store.getStore();

const CACHE_MS = 30_000;
const cache = new Map<string, { at: number; access: Access }>();
export const forgetAccess = (): void => cache.clear();

export async function loadAccess(userId: string, roleNames: string[], knex: Knex = db): Promise<Access> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < CACHE_MS) return { ...hit.access, scopeIds: undefined };
  const profile = await knex('UserProfiles').where({ AspNetUserId: userId, IsDeleted: false }).first('UserRoleId', 'AssignedEmployeeId');
  let role = profile?.UserRoleId ? await knex('UserRoles').where({ Id: profile.UserRoleId, IsDeleted: false }).first() : undefined;
  if (!role && roleNames.length) role = await knex('UserRoles').whereIn('Name', roleNames).where('IsDeleted', false).orderBy('IsSuperUser', 'desc').first();
  const superUser = !!role?.IsSuperUser || roleNames.includes('Admin');
  const rights = new Map<string, Set<Action>>();
  if (role) {
    const privs = (await knex('UserRolePrivileges').where({ UserRoleId: role.Id, IsDeleted: false })) as Array<Record<string, unknown>>;
    for (const p of privs) {
      const s = new Set<Action>();
      if (p.CanView) s.add('view');
      if (p.CanAdd) s.add('add');
      if (p.CanEdit) s.add('edit');
      if (p.CanDelete) s.add('delete');
      if (p.CanApprove) s.add('approve');
      rights.set(String(p.Module).toLowerCase(), s);
    }
  }
  const fields = new Set(String(role?.FieldGroups ?? '').split(',').map((f) => f.trim()).filter((f): f is FieldGroup => FIELD_GROUPS.includes(f as FieldGroup)));
  const access: Access = {
    superUser, roleName: role?.Name ?? roleNames[0] ?? null,
    scope: superUser ? DataScope.All : Number(role?.DataScope ?? DataScope.Self),
    fields: superUser ? new Set(FIELD_GROUPS) : fields, rights,
    employeeId: profile?.AssignedEmployeeId ?? null,
  };
  if (cache.size > 10_000) cache.clear();
  cache.set(userId, { at: Date.now(), access });
  return access;
}

export const can = (a: Access | undefined, module: string, action: Action): boolean =>
  !!a && (a.superUser || !!a.rights.get(module)?.has(action));

/** Which module and action a request under /api/v1 needs. */
export function requirementOf(method: string, path: string): { module: ModuleKey; action: Action } | null {
  const p = path.toLowerCase();
  const seg = p.split('/').filter(Boolean);
  const action: Action = /\/(approve|reject|cancel|freeze)(\/|$)/.test(p) ? 'approve'
    : method === 'GET' || method === 'HEAD' || method === 'OPTIONS' ? 'view'
      : method === 'DELETE' ? 'delete' : method === 'POST' ? 'add' : 'edit';
  switch (seg[0]) {
    case 'me': return { module: 'self_service', action };
    case 'lookups': return { module: 'employees', action: action === 'view' ? 'view' : 'edit' };
    case 'employees': return { module: 'employees', action };
    case 'organization': return { module: 'organization', action };
    case 'lifecycle': return { module: 'lifecycle', action };
    case 'attendance': return { module: /^(leaves|leave-types|leave-entitlements|short-leaves)/.test(seg[1] ?? '') ? 'leave' : 'attendance', action };
    case 'payroll':
      if (seg[1] === 'statutory') return { module: 'statutory', action };
      // Running a what-if or reading reports is not a change to payroll.
      if (seg[1] === 'cost-planner') return { module: 'payroll', action: 'view' };
      return { module: 'payroll', action };
    case 'dashboard': return { module: 'dashboard', action: 'view' };
    case 'analytics': return { module: 'analytics', action: action === 'view' ? 'view' : 'view' };
    case 'data-center': return { module: 'data_center', action };
    case 'performance': return { module: 'performance', action };
    case 'training': return { module: 'training', action };
    case 'expenses': return { module: 'expenses', action };
    case 'admin': return { module: 'administration', action };
    case 'ai': return { module: 'ai', action: seg[1] === 'assistant' || seg[1] === 'letters' ? 'view' : action };
    case 'access': return null; // the caller's own access summary
    default: return null;
  }
}

/** Loads the caller's access, checks the module right, and makes the access available to services. */
export async function authorize(req: Request, _res: Response, next: NextFunction): Promise<void> {
  if (!req.user) return next(new UnauthorizedError());
  try {
    const access = await loadAccess(req.user.id, req.user.roles);
    const need = requirementOf(req.method, req.path);
    if (need && !can(access, need.module, need.action)) {
      return next(new ForbiddenError());
    }
    store.run(access, () => next());
  } catch (err) {
    next(err);
  }
}

/** Ids of the employees the current user may reach, or null for everyone. */
export async function scopeIds(knex: Knex = db): Promise<Set<number> | null> {
  const a = currentAccess();
  if (!a || a.scope === DataScope.All) return null;
  if (a.scopeIds !== undefined) return a.scopeIds;
  const self = a.employeeId;
  let ids = new Set<number>();
  if (self) {
    if (a.scope === DataScope.Self) ids = new Set([self]);
    else if (a.scope === DataScope.DirectReports) {
      // Direct and indirect reports through the supervisor chain.
      const rows = (await knex('Employees').where('IsDeleted', false).select('Id', 'SupervisorId')) as Array<{ Id: number; SupervisorId: number | null }>;
      const out = [self];
      for (let k = 0; k < out.length; k++) for (const r of rows) if (r.SupervisorId === out[k] && !out.includes(r.Id)) out.push(r.Id);
      ids = new Set(out);
    } else {
      const me = await knex('Employees').where('Id', self).first('OrgUnitId');
      const units = (await knex('OrgUnits').where('IsDeleted', false).select('Id', 'ParentOrgUnitId', 'IsCompany')) as Array<{ Id: number; ParentOrgUnitId: number | null; IsCompany: boolean }>;
      let root: number | null = me?.OrgUnitId ?? null;
      if (a.scope === DataScope.Company) {
        const byId = new Map(units.map((u) => [u.Id, u]));
        while (root !== null && !byId.get(root)?.IsCompany) root = byId.get(root)?.ParentOrgUnitId ?? null;
      }
      if (root !== null) {
        const tree = [root];
        for (let k = 0; k < tree.length; k++) for (const u of units) if (u.ParentOrgUnitId === tree[k]) tree.push(u.Id);
        const emps = (await knex('Employees').where('IsDeleted', false).whereIn('OrgUnitId', tree).select('Id')) as Array<{ Id: number }>;
        ids = new Set([self, ...emps.map((e) => e.Id)]);
      } else ids = new Set([self]);
    }
  }
  a.scopeIds = ids;
  return ids;
}

/** Restricts a query to employees in scope (`column` holds the employee id). */
export async function applyScope(q: Knex.QueryBuilder, column: string, knex: Knex = db): Promise<Knex.QueryBuilder> {
  const ids = await scopeIds(knex);
  if (ids) q.whereIn(column, ids.size ? [...ids] : [-1]);
  return q;
}

export async function assertInScope(employeeId: number | null | undefined, knex: Knex = db): Promise<void> {
  if (employeeId === null || employeeId === undefined) return;
  const ids = await scopeIds(knex);
  if (ids && !ids.has(employeeId)) throw new ForbiddenError();
}

/** Keeps only rows whose employee is in scope. */
export async function filterInScope<T>(rows: T[], employeeOf: (r: T) => number | null | undefined, knex: Knex = db): Promise<T[]> {
  const ids = await scopeIds(knex);
  return ids ? rows.filter((r) => { const e = employeeOf(r); return e !== null && e !== undefined && ids.has(e); }) : rows;
}

/** Field groups hidden from the current user for this employee (none for their own record). */
export function hiddenGroups(employeeId?: number | null): FieldGroup[] {
  const a = currentAccess();
  if (!a || a.superUser) return [];
  if (employeeId && a.employeeId === employeeId) return [];
  return FIELD_GROUPS.filter((g) => !a.fields.has(g));
}

/** Removes hidden fields from an employee DTO. */
export function redactEmployee<T extends Record<string, unknown>>(dto: T, employeeId?: number | null): T {
  const hidden = hiddenGroups(employeeId);
  if (!hidden.length) return dto;
  const out: Record<string, unknown> = { ...dto };
  for (const g of hidden) for (const k of FIELD_MAP[g].dto) if (k in out) out[k] = null;
  out.hiddenFieldGroups = hidden;
  return out as T;
}

/** Drops columns of hidden groups from an update, so values the user cannot see are kept as they are. */
export function stripHiddenColumns(row: Record<string, unknown>, employeeId?: number | null): Record<string, unknown> {
  const hidden = hiddenGroups(employeeId);
  if (!hidden.length) return row;
  const out = { ...row };
  for (const g of hidden) for (const c of FIELD_MAP[g].columns) delete out[c];
  return out;
}

export function assertSubRecordVisible(kind: string, employeeId: number): void {
  for (const g of hiddenGroups(employeeId)) if (FIELD_MAP[g].subRecords.includes(kind)) throw new ForbiddenError();
}

/** Summary sent to the web app to build menus and hide controls. */
export function accessSummary(a: Access) {
  const modules: Record<string, Action[]> = {};
  for (const m of MODULES) {
    const acts = (['view', 'add', 'edit', 'delete', 'approve'] as Action[]).filter((x) => can(a, m, x));
    if (acts.length) modules[m] = acts;
  }
  return { role: a.roleName, superUser: a.superUser, scope: SCOPE_NAMES[a.scope] ?? 'Self', fieldGroups: [...a.fields], employeeId: a.employeeId, modules };
}

/** Employee attachments (identity documents): staff who can view employees and see identity fields. */
export async function uploadsPolicy(req: Request, _res: Response, next: NextFunction): Promise<void> {
  if (!req.user) return next(new UnauthorizedError());
  try {
    const a = await loadAccess(req.user.id, req.user.roles);
    if (!a.superUser && !(can(a, 'employees', 'view') && a.fields.has('identity'))) return next(new ForbiddenError());
    next();
  } catch (err) {
    next(err);
  }
}

/** True when the record belongs to the signed-in user (never for system administrators). */
export function isOwnRecord(employeeId: number | null | undefined): boolean {
  const a = currentAccess();
  return !!a && !a.superUser && a.employeeId !== null && a.employeeId === employeeId;
}
