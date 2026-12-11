import { currentAccess, filterInScope, SCOPE_NAMES } from '../../lib/access.js';
import { EmploymentStatus, Gender, genderName } from '../../lib/enums.js';
import { fmtDate, today } from '../../lib/format.js';
import { dashboardRepository as repo } from './dashboard.repository.js';

export const dashboardService = {
  async summary() {
    // Figures cover only the employees the user's role reaches (whole company, department, or team).
    const [all, orgUnits] = await Promise.all([repo.employees(), repo.orgUnits()]);
    const employees = await filterInScope(all, (e) => e.Id);
    const orgName = new Map(orgUnits.map((o) => [o.Id, o.Name]));
    const now = today();
    const count = (pred: (e: (typeof employees)[number]) => boolean) => employees.filter(pred).length;

    const genders = new Map<number, number>();
    const depts = new Map<number, { total: number; male: number; female: number }>();
    for (const e of employees) {
      genders.set(e.Gender, (genders.get(e.Gender) ?? 0) + 1);
      const dpt = depts.get(e.OrgUnitId) ?? { total: 0, male: 0, female: 0 };
      dpt.total++;
      if (e.Gender === Gender.Male) dpt.male++;
      if (e.Gender === Gender.Female) dpt.female++;
      depts.set(e.OrgUnitId, dpt);
    }

    const since = new Date(now.getTime() - 30 * 86_400_000);
    const recent = (await filterInScope(await repo.recentJoiners(since), (e) => e.Id)).slice(0, 5);

    const a = currentAccess();
    return {
      scope: !a || a.superUser ? 'All' : SCOPE_NAMES[a.scope] ?? 'Self',
      totalEmployees: employees.length,
      activeEmployees: count((e) => e.Status === EmploymentStatus.Active),
      onProbation: count((e) => e.Status === EmploymentStatus.Probation),
      resigned: count((e) => e.Status === EmploymentStatus.Resigned),
      newThisMonth: count((e) => {
        const j = new Date(e.JoinedDate);
        return j.getUTCFullYear() === now.getUTCFullYear() && j.getUTCMonth() === now.getUTCMonth();
      }),
      genderBreakdown: [...genders].map(([g, n]) => ({ gender: genderName(g), count: n })),
      departmentBreakdown: [...depts]
        .map(([id, v]) => ({ department: orgName.get(id) ?? 'Unknown', total: v.total, male: v.male, female: v.female }))
        .sort((a, b) => b.total - a.total),
      recentJoiners: recent.map((e) => ({
        id: e.Id, fullName: e.FullName, salutation: e.CallingName, workEmail: e.WorkEmail,
        joinedDate: fmtDate(e.JoinedDate), department: orgName.get(e.OrgUnitId) ?? String(e.OrgUnitId),
      })),
    };
  },
};
