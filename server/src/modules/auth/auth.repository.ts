import { db } from '../../db/knex.js';

export interface UserRecord {
  Id: string;
  UserName: string;
  Email: string | null;
  PasswordHash: string | null;
  SecurityStamp: string | null;
  LockoutEnabled: boolean;
  LockoutEnd: Date | null;
  AccessFailedCount: number;
}

export const authRepository = {
  findByUsername(username: string) {
    return db('AspNetUsers')
      .where({ NormalizedUserName: username.trim().toUpperCase() })
      .first<UserRecord | undefined>('Id', 'UserName', 'Email', 'SecurityStamp', 'PasswordHash', 'LockoutEnabled', 'LockoutEnd', 'AccessFailedCount');
  },

  async rolesOf(userId: string): Promise<string[]> {
    const rows = await db('AspNetUserRoles as ur')
      .join('AspNetRoles as r', 'r.Id', 'ur.RoleId')
      .where('ur.UserId', userId)
      .select<{ Name: string }[]>('r.Name');
    return rows.map((r) => r.Name);
  },

  /** False when an administrator deactivated or removed the user's profile; users without a profile are allowed. */
  async isEnabled(userId: string): Promise<boolean> {
    const p = await db('UserProfiles').where({ AspNetUserId: userId }).first('IsActive', 'IsDeleted');
    return !p || (!!p.IsActive && !p.IsDeleted);
  },

  /** Current sign-in state used to validate every authenticated request. */
  async sessionState(userId: string) {
    const u = await db('AspNetUsers').where({ Id: userId }).first<{ SecurityStamp: string | null; LockoutEnd: Date | null } | undefined>('SecurityStamp', 'LockoutEnd');
    if (!u) return undefined;
    const [enabled, roles] = await Promise.all([this.isEnabled(userId), this.rolesOf(userId)]);
    return { stamp: u.SecurityStamp ?? '', lockoutEnd: u.LockoutEnd, enabled, roles };
  },

  recordFailure(userId: string, failedCount: number, lockoutEnd: Date | null) {
    return db('AspNetUsers').where({ Id: userId }).update({ AccessFailedCount: failedCount, LockoutEnd: lockoutEnd });
  },

  recordSuccess(userId: string, newHash?: string) {
    return db('AspNetUsers')
      .where({ Id: userId })
      .update({ AccessFailedCount: 0, LockoutEnd: null, ...(newHash ? { PasswordHash: newHash } : {}) });
  },
};
