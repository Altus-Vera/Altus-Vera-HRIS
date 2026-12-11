import type { Knex } from 'knex';
import { randomUUID } from 'node:crypto';
import { db } from '../../db/knex.js';
import { insertRow, updateRow } from '../../db/repository.js';
import { BusinessRuleError, NotFoundError, ValidationError } from '../../lib/errors.js';
import { fmtDateTime } from '../../lib/format.js';
import { parse } from '../../lib/http.js';
import { forgetAccess } from '../../lib/access.js';
import { forgetSessions } from '../../middleware/auth.js';
import { hashPassword } from '../../lib/password.js';
import { ADMIN_LOCK_UNTIL, adminRepository as repo } from './admin.repository.js';
import { reprocessSchema, roleSchema, userSchema, type UserInput } from './admin.schemas.js';

const newStamp = (): string => randomUUID().replace(/-/g, '').toUpperCase();

const isLocked = (lockoutEnd: unknown) => !!lockoutEnd && new Date(lockoutEnd as Date) > new Date();

function profileRow(i: UserInput) {
  return {
    Name: i.name, MobileNo: i.mobileNo ?? null, UserRoleId: i.roleId ?? null, IsActive: i.isActive, RestrictLoginTimes: i.restrictLoginTimes,
    LoginTimePolicyId: i.loginTimePolicyId ?? null, MachineToken: i.machineToken ?? null, AssignedEmployeeId: i.assignedEmployeeId ?? null,
    AllowedPayGroups: i.allowedPayGroups ?? null, ShowAllAttendanceData: i.showAllAttendanceData,
  };
}

/**
 * Account rules: every account has a role; roles limited to a department, a team or the person
 * themselves need the account linked to an employee (that is how the department and team are found);
 * and an employee has at most one account.
 */
async function checkAccount(i: UserInput, profileId?: number): Promise<void> {
  if (!i.roleId) throw new ValidationError(['Choose a role for the account.']);
  const role = await repo.role(i.roleId);
  if (!role) throw new ValidationError([`'roleId' does not match an existing role.`]);
  if (!role.IsSuperUser && [3, 4, 5].includes(Number(role.DataScope)) && !i.assignedEmployeeId) {
    throw new ValidationError([`The '${role.Name}' role sees only the user's own department, team or record, so link the account to an employee.`]);
  }
  if (i.assignedEmployeeId) {
    const other = await db('UserProfiles').where({ AssignedEmployeeId: i.assignedEmployeeId, IsDeleted: false })
      .modify((q: Knex.QueryBuilder) => { if (profileId) q.whereNot('Id', profileId); }).first('Name');
    if (other) throw new BusinessRuleError(`That employee is already linked to the account '${other.Name}'.`);
  }
}

async function roleIdentityId(roleId: number | null | undefined): Promise<string | null> {
  if (!roleId) return null;
  const role = await repo.role(roleId);
  if (!role) throw new ValidationError([`'roleId' does not match an existing role.`]);
  return role.AspNetRoleId as string;
}

export const adminService = {
  async listUsers() {
    return (await repo.users()).map((r) => ({
      id: r.Id, username: r.UserName, name: r.Name, mobileNo: r.MobileNo, email: r.Email, roleId: r.UserRoleId, roleName: r.RoleName ?? null,
      isActive: r.IsActive, isLocked: isLocked(r.LockoutEnd), restrictLoginTimes: r.RestrictLoginTimes, loginTimePolicyId: r.LoginTimePolicyId,
      loginTimePolicyName: r.PolicyName ?? null, machineToken: r.MachineToken, assignedEmployeeId: r.AssignedEmployeeId,
      assignedEmployeeName: r.EmployeeName ?? null, allowedPayGroups: r.AllowedPayGroups, showAllAttendanceData: r.ShowAllAttendanceData,
    }));
  },

  async createUser(body: unknown, by: string): Promise<number> {
    const i = parse(userSchema, body);
    if (!i.newPassword) throw new ValidationError([`'newPassword' is required for a new user.`]);
    if (await repo.usernameTaken(i.username)) throw new BusinessRuleError(`Username '${i.username}' is already taken.`);
    await checkAccount(i);
    const aspNetRoleId = await roleIdentityId(i.roleId);
    const hash = await hashPassword(i.newPassword);
    return repo.transaction(async (trx) => {
      const userId = await repo.createUser(trx, { username: i.username, email: i.email ?? null, phone: i.mobileNo ?? null, hash, locked: i.isLocked });
      await repo.setUserRole(trx, userId, aspNetRoleId);
      return repo.insertProfile(trx, { AspNetUserId: userId, ...profileRow(i) }, by);
    });
  },

  async updateUser(id: number, body: unknown, by: string): Promise<void> {
    const i = parse(userSchema, body);
    const profile = await repo.profile(id);
    if (!profile) throw new NotFoundError('User', id);
    const userId = profile.AspNetUserId as string;
    if (await repo.usernameTaken(i.username, userId)) throw new BusinessRuleError(`Username '${i.username}' is already taken.`);
    if (i.setPassword && !i.newPassword) throw new ValidationError([`'newPassword' is required when setting a password.`]);
    await checkAccount(i, id);
    const aspNetRoleId = await roleIdentityId(i.roleId);
    const hash = i.setPassword && i.newPassword ? await hashPassword(i.newPassword) : undefined;
    await repo.transaction(async (trx) => {
      await repo.updateUser(trx, userId, {
        UserName: i.username, NormalizedUserName: i.username.toUpperCase(), Email: i.email ?? null, NormalizedEmail: i.email?.toUpperCase() ?? null,
        PhoneNumber: i.mobileNo ?? null, LockoutEnd: i.isLocked ? ADMIN_LOCK_UNTIL : null, AccessFailedCount: 0,
        // New stamp signs the user out everywhere after any account change.
        SecurityStamp: newStamp(),
        ...(hash ? { PasswordHash: hash } : {}),
      });
      await repo.setUserRole(trx, userId, aspNetRoleId);
      await repo.updateProfile(trx, id, profileRow(i), by);
    });
    forgetSessions();
    forgetAccess();
  },

  /** Removes the profile and locks the sign-in; the identity row is kept for audit history. */
  async deleteUser(id: number, by: string): Promise<void> {
    const profile = await repo.profile(id);
    if (!profile) throw new NotFoundError('User', id);
    const users = await repo.users();
    if (users.find((u) => u.Id === id)?.UserName?.toString().toLowerCase() === by.toLowerCase()) {
      throw new BusinessRuleError('You cannot delete your own account.');
    }
    await repo.transaction(async (trx) => {
      await repo.updateUser(trx, profile.AspNetUserId as string, { LockoutEnd: ADMIN_LOCK_UNTIL, SecurityStamp: newStamp() });
      await repo.updateProfile(trx, id, { IsDeleted: true, IsActive: false }, by);
    });
    forgetSessions();
    forgetAccess();
  },

  async listRoles() {
    const [roles, privs] = await Promise.all([repo.roles(), repo.privileges()]);
    return roles.map((r) => ({
      id: r.Id, name: r.Name, isSuperUser: r.IsSuperUser, description: r.Description ?? null,
      dataScope: r.DataScope ?? 5, fieldGroups: String(r.FieldGroups ?? '').split(',').filter(Boolean),
      systemPrivileges: privs.filter((p) => p.UserRoleId === r.Id).map((p) => ({
        module: p.Module, canView: p.CanView, canAdd: p.CanAdd, canEdit: p.CanEdit, canDelete: p.CanDelete, canApprove: !!p.CanApprove,
      })),
    }));
  },

  async saveRole(id: number | undefined, body: unknown, by: string): Promise<number> {
    const i = parse(roleSchema, body);
    const existing = id ? await repo.role(id) : undefined;
    if (id && !existing) throw new NotFoundError('UserRole', id);
    if (await repo.roleNameTaken(i.name, existing?.AspNetRoleId as string | undefined)) throw new BusinessRuleError(`Role '${i.name}' already exists.`);
    const privileges = i.systemPrivileges.map((p) => ({ Module: p.module, CanView: p.canView, CanAdd: p.canAdd, CanEdit: p.canEdit, CanDelete: p.canDelete, CanApprove: p.canApprove }));
    const matrix = { Description: i.description ?? null, DataScope: i.dataScope, FieldGroups: i.fieldGroups.join(',') };
    return repo.transaction(async (trx) => {
      let roleId = id;
      if (existing) {
        await repo.renameAspNetRole(trx, existing.AspNetRoleId as string, i.name);
        await repo.updateRole(trx, existing.Id as number, { Name: i.name, IsSuperUser: i.isSuperUser, ...matrix }, by);
      } else {
        const aspNetRoleId = await repo.createAspNetRole(trx, i.name);
        roleId = await repo.insertRole(trx, { Name: i.name, IsSuperUser: i.isSuperUser, AspNetRoleId: aspNetRoleId, ...matrix }, by);
      }
      await repo.replacePrivileges(trx, roleId as number, privileges, by);
      forgetAccess();
      return roleId as number;
    });
  },

  async deleteRole(id: number, by: string): Promise<void> {
    const role = await repo.role(id);
    if (!role) throw new NotFoundError('UserRole', id);
    if (await repo.roleInUse(role.AspNetRoleId as string)) throw new BusinessRuleError('This role is assigned to users and cannot be deleted.');
    await repo.transaction((trx) => repo.deleteRole(trx, role, by));
  },

  async failedTimeLogs(from?: string, to?: string) {
    return (await repo.failedTimeLogs(from, to)).map((r) => ({
      id: r.Id, dateTime: fmtDateTime(r.DateTime as Date), machineNumber: r.MachineNumber, enrollNumber: r.EnrollNumber,
      verifyMode: r.VerifyMode, dutyMode: r.DutyMode, deviceSerial: r.DeviceSerial, errorMessage: r.ErrorMessage,
      enteredDate: fmtDateTime(r.EnteredDate as Date),
    }));
  },

  /** Retries failed punches: those whose enrol number now matches an employee become time logs. */
  async reprocessFailedTimeLogs(body: unknown, by: string) {
    const { ids } = parse(reprocessSchema, body);
    const pending = await repo.pendingFailedLogs(ids);
    let reprocessed = 0;
    for (const f of pending) {
      const employeeId = await repo.employeeIdByEnroll(f.EnrollNumber as string | null);
      if (!employeeId) continue;
      await repo.transaction(async (trx) => {
        await insertRow(trx, 'TimeLogs', {
          EmployeeId: employeeId, LogDateTime: f.DateTime, Direction: /out/i.test(String(f.DutyMode ?? '')) ? 'Out' : 'In',
          MachineNumber: f.MachineNumber, EnrollNumber: f.EnrollNumber, IsIgnored: false,
        }, by);
        await updateRow(trx, 'FailedTimeLogs', 'FailedTimeLog', f.Id as number, { IsReprocessed: true }, by);
      });
      reprocessed++;
    }
    return { reprocessed, remaining: pending.length - reprocessed };
  },
};
