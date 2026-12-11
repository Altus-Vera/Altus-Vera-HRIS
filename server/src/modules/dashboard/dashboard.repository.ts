import { db } from '../../db/knex.js';
import { live } from '../../db/repository.js';

export const dashboardRepository = {
  employees: () =>
    live(db, 'Employees').select<Array<{ Id: number; Status: number; Gender: number; OrgUnitId: number; JoinedDate: Date }>>(
      'Id', 'Status', 'Gender', 'OrgUnitId', 'JoinedDate',
    ),
  orgUnits: () => live(db, 'OrgUnits').select<Array<{ Id: number; Name: string }>>('Id', 'Name'),
  recentJoiners: (since: Date) =>
    live(db, 'Employees')
      .where('JoinedDate', '>=', since)
      .orderBy('JoinedDate', 'desc')
      .limit(50)
      .select<Array<{ Id: number; FullName: string; CallingName: string; WorkEmail: string; JoinedDate: Date; OrgUnitId: number }>>(
        'Id', 'FullName', 'CallingName', 'WorkEmail', 'JoinedDate', 'OrgUnitId',
      ),
};
