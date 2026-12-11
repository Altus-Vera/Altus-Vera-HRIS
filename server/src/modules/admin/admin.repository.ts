import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import { db } from '../../db/knex.js';
import { insertRow, insertRows, leftJoinLive, live, updateRow, type Row } from '../../db/repository.js';

/** A lockout far in the future marks an account as locked by an administrator. */
export const ADMIN_LOCK_UNTIL = new Date(Date.UTC(9999, 11, 31));

export const adminRepository = {
  users(): Promise<Row[]> {
    let q = live(db, 'UserProfiles', 'p').join('AspNetUsers as u', 'u.Id', 'p.AspNetUserId');
    q = leftJoinLive(q, 'UserRoles', 'r', 'p.UserRoleId');
    q = leftJoinLive(q, 'LoginTimePolicies', 'lp', 'p.LoginTimePolicyId');
    q = leftJoinLive(q, 'Employees', 'e', 'p.AssignedEmployeeId');
    return q
      .select('p.*', 'u.UserName', 'u.Email', 'u.LockoutEnd', 'r.Name as RoleName', 'lp.Name as PolicyName', 'e.NameWithInitials as EmployeeName')
      .orderBy('u.UserName');
  },
  profile: (id: number) => live(db, 'UserProfiles').where('Id', id).first() as Promise<Row | undefined>,
  usernameTaken: async (username: string, exceptUserId?: string) => {
    const q = db('AspNetUsers').where('NormalizedUserName', username.toUpperCase());
    if (exceptUserId) q.whereNot('Id', exceptUserId);
    return !!(await q.first('Id'));
  },
  role: (id: number) => live(db, 'UserRoles').where('Id', id).first() as Promise<Row | undefined>,

  async createUser(trx: Knex.Transaction, u: { username: string; email: string | null; phone: string | null; hash: string | null; locked: boolean }) {
    const id = randomUUID();
    await trx('AspNetUsers').insert({
      Id: id, UserName: u.username, NormalizedUserName: u.username.toUpperCase(), Email: u.email, NormalizedEmail: u.email?.toUpperCase() ?? null,
      EmailConfirmed: false, PasswordHash: u.hash, SecurityStamp: randomUUID().replace(/-/g, '').toUpperCase(), ConcurrencyStamp: randomUUID(),
      PhoneNumber: u.phone, PhoneNumberConfirmed: false, TwoFactorEnabled: false, LockoutEnd: u.locked ? ADMIN_LOCK_UNTIL : null,
      LockoutEnabled: true, AccessFailedCount: 0,
    });
    return id;
  },
  updateUser(trx: Knex.Transaction, userId: string, changes: Row) {
    return trx('AspNetUsers').where('Id', userId).update({ ...changes, ConcurrencyStamp: randomUUID() });
  },
  async setUserRole(trx: Knex.Transaction, userId: string, aspNetRoleId: string | null) {
    await trx('AspNetUserRoles').where('UserId', userId).delete();
    if (aspNetRoleId) await trx('AspNetUserRoles').insert({ UserId: userId, RoleId: aspNetRoleId });
  },
  insertProfile: (trx: Knex.Transaction, row: Row, by: string) => insertRow(trx, 'UserProfiles', row, by),
  updateProfile: (trx: Knex.Transaction, id: number, row: Row, by: string) => updateRow(trx, 'UserProfiles', 'User', id, row, by),

  roles(): Promise<Row[]> {
    return live(db, 'UserRoles').select('*').orderBy('Name');
  },
  privileges: () => live(db, 'UserRolePrivileges').select('*').orderBy('Id') as Promise<Row[]>,
  roleNameTaken: async (name: string, exceptAspNetId?: string) => {
    const q = db('AspNetRoles').where('NormalizedName', name.toUpperCase());
    if (exceptAspNetId) q.whereNot('Id', exceptAspNetId);
    return !!(await q.first('Id'));
  },
  async createAspNetRole(trx: Knex.Transaction, name: string) {
    const id = randomUUID();
    await trx('AspNetRoles').insert({ Id: id, Name: name, NormalizedName: name.toUpperCase(), ConcurrencyStamp: randomUUID() });
    return id;
  },
  renameAspNetRole: (trx: Knex.Transaction, id: string, name: string) =>
    trx('AspNetRoles').where('Id', id).update({ Name: name, NormalizedName: name.toUpperCase(), ConcurrencyStamp: randomUUID() }),
  roleInUse: async (aspNetRoleId: string) => !!(await db('AspNetUserRoles').where('RoleId', aspNetRoleId).first('UserId')),
  insertRole: (trx: Knex.Transaction, row: Row, by: string) => insertRow(trx, 'UserRoles', row, by),
  updateRole: (trx: Knex.Transaction, id: number, row: Row, by: string) => updateRow(trx, 'UserRoles', 'UserRole', id, row, by),
  async replacePrivileges(trx: Knex.Transaction, roleId: number, rows: Row[], by: string) {
    await trx('UserRolePrivileges').where('UserRoleId', roleId).delete();
    await insertRows(trx, 'UserRolePrivileges', rows.map((r) => ({ ...r, UserRoleId: roleId })), by);
  },
  async deleteRole(trx: Knex.Transaction, role: Row, by: string) {
    await updateRow(trx, 'UserRoles', 'UserRole', role.Id as number, { IsDeleted: true }, by);
    await trx('AspNetRoles').where('Id', role.AspNetRoleId as string).delete();
  },

  failedTimeLogs(from?: string, to?: string): Promise<Row[]> {
    const q = live(db, 'FailedTimeLogs').where('IsReprocessed', false);
    if (from) q.whereRaw('CAST("DateTime" AS date) >= ?', [from]);
    if (to) q.whereRaw('CAST("DateTime" AS date) <= ?', [to]);
    return q.select('*').orderBy('DateTime', 'desc');
  },
  pendingFailedLogs(ids?: number[] | null): Promise<Row[]> {
    const q = live(db, 'FailedTimeLogs').where('IsReprocessed', false);
    if (ids?.length) q.whereIn('Id', ids);
    return q.select('*');
  },
  employeeIdByEnroll: async (enroll: string | null) => {
    if (!enroll || !/^\d+$/.test(enroll.trim())) return undefined;
    const row = await live(db, 'Employees').where('StaffNo', Number(enroll.trim())).first('Id');
    return row?.Id as number | undefined;
  },
  transaction: <T>(fn: (trx: Knex.Transaction) => Promise<T>) => db.transaction(fn),
};
