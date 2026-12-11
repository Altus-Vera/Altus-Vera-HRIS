import { assertInScope, filterInScope, isOwnRecord } from '../../lib/access.js';
import { db } from '../../db/knex.js';
import type { Row } from '../../db/repository.js';
import { LeaveStatus, leaveStatusName, parseEnum } from '../../lib/enums.js';
import { BusinessRuleError, NotFoundError, ValidationError } from '../../lib/errors.js';
import {
  fmtDate,
  fmtDateTimeSpace,
  fmtTime,
  parseDateOnly,
  parseLocalDateTime,
  parseTimeOnly,
  utcNow,
} from '../../lib/format.js';
import { parse } from '../../lib/http.js';
import { loadLabourContext } from '../../lib/labourAct.js';
import { checkLeave, earnedLeave } from './leaveRules.js';
import { live } from '../../db/repository.js';
import { attendanceRepository as repo, type DateRange } from './attendance.repository.js';
import * as s from './attendance.schemas.js';

const d = (v: string) => parseDateOnly(v);
const optD = (v?: string | null) => (v ? parseDateOnly(v) : undefined);
const optT = (v?: string | null) => (v ? parseTimeOnly(v) : null);
export const toRange = (from?: string, to?: string): DateRange => ({ from: optD(from), to: optD(to) });

/** Working days between start and end (inclusive), skipping weekends unless included. */
function shiftEntries(sch: { startDate: Date; endDate: Date; startTime: Date; endTime: Date; sat: boolean; sun: boolean }): Row[] {
  const duration = Math.round(((sch.endTime.getTime() - sch.startTime.getTime()) / 3_600_000) * 100) / 100;
  const rows: Row[] = [];
  for (let t = sch.startDate.getTime(); t <= sch.endDate.getTime(); t += 86_400_000) {
    const day = new Date(t);
    const dow = day.getUTCDay();
    if ((dow === 6 && !sch.sat) || (dow === 0 && !sch.sun)) continue;
    rows.push({ WorkingDate: day, OnTime: sch.startTime, OffTime: sch.endTime, Duration: duration });
  }
  return rows;
}

export const attendanceService = {
  // ── Shift schedules ───────────────────────────────────────────────────
  async listShifts() {
    const schedules = await repo.listShiftSchedules();
    const entries = await repo.listShiftEntries(schedules.map((x) => x.Id as number));
    return schedules.map((x) => ({
      id: x.Id,
      name: x.Name,
      description: x.Description,
      startDate: fmtDate(x.StartDate as Date),
      endDate: fmtDate(x.EndDate as Date),
      startTime: fmtTime(x.StartTime as Date),
      endTime: fmtTime(x.EndTime as Date),
      includeSaturdays: x.IncludeSaturdays,
      includeSundays: x.IncludeSundays,
      entries: entries
        .filter((e) => e.ShiftScheduleId === x.Id)
        .map((e) => ({
          id: e.Id,
          workingDate: fmtDate(e.WorkingDate as Date),
          onTime: fmtTime(e.OnTime as Date),
          offTime: fmtTime(e.OffTime as Date),
          duration: e.Duration,
        })),
    }));
  },

  async saveShift(id: number | undefined, body: unknown, by: string): Promise<number> {
    const i = parse(s.shiftSchema, body);
    const sch = {
      startDate: d(i.startDate), endDate: d(i.endDate), startTime: parseTimeOnly(i.startTime), endTime: parseTimeOnly(i.endTime),
      sat: i.includeSaturdays, sun: i.includeSundays,
    };
    const row = {
      Name: i.name, Description: i.description ?? null, StartDate: sch.startDate, EndDate: sch.endDate,
      StartTime: sch.startTime, EndTime: sch.endTime, IncludeSaturdays: sch.sat, IncludeSundays: sch.sun,
    };
    return db.transaction(async (trx) => {
      let scheduleId = id;
      if (scheduleId) {
        await repo.update('ShiftSchedules', 'ShiftSchedule', scheduleId, row, by, trx);
        await repo.clearShiftEntries(trx, scheduleId, by);
      } else {
        scheduleId = await repo.insert('ShiftSchedules', row, by, trx);
      }
      await repo.insertMany('ShiftEntries', shiftEntries(sch).map((e) => ({ ...e, ShiftScheduleId: scheduleId })), by, trx);
      return scheduleId;
    });
  },

  removeShift: (id: number, by: string) => repo.remove('ShiftSchedules', 'ShiftSchedule', id, by),

  // ── Roster shifts ─────────────────────────────────────────────────────
  async listRosterShifts() {
    return (await repo.listRosterShifts()).map((r) => ({
      id: r.Id, name: r.Name, shortCode: r.ShortCode, description: r.Description,
      startTime: fmtTime(r.StartTime as Date), endTime: fmtTime(r.EndTime as Date), colorCode: r.ColorCode,
    }));
  },
  saveRosterShift(id: number | undefined, body: unknown, by: string) {
    const i = parse(s.rosterShiftSchema, body);
    const row = {
      Name: i.name, ShortCode: i.code, Description: i.description ?? null,
      StartTime: optT(i.startTime), EndTime: optT(i.endTime), ColorCode: i.colorCode ?? null,
    };
    return id ? repo.update('RosterShifts', 'RosterShift', id, row, by).then(() => id) : repo.insert('RosterShifts', row, by);
  },
  removeRosterShift: (id: number, by: string) => repo.remove('RosterShifts', 'RosterShift', id, by),

  // ── Rosters ───────────────────────────────────────────────────────────
  async listRosters(year?: number, month?: number) {
    return (await repo.listRosters(year, month)).map((r) => ({
      id: r.Id, name: r.Name, month: fmtDate(r.Month as Date), rosterShiftName: r.RosterShiftName ?? '',
    }));
  },
  async getRoster(id: number) {
    const r = await repo.find('Rosters', id);
    if (!r) return null;
    const entries = await repo.listRosterEntries(id);
    return {
      id: r.Id,
      name: r.Name,
      month: fmtDate(r.Month as Date),
      rosterShiftId: r.RosterShiftId,
      rosterShiftName: await repo.getRosterShiftName(r.RosterShiftId as number),
      entries: entries.map((e) => ({ employeeId: e.EmployeeId, day: e.Day, rosterShiftId: e.RosterShiftId, rosterShiftCode: e.ShortCode ?? null })),
    };
  },
  createRoster(body: unknown, by: string) {
    const i = parse(s.rosterSchema, body);
    return repo.insert('Rosters', { Name: i.name, Month: d(i.month), RosterShiftId: i.rosterShiftId }, by);
  },
  async setRosterEntry(rosterId: number, body: unknown, by: string) {
    const i = parse(s.rosterEntrySchema, body);
    if (!(await repo.find('Rosters', rosterId))) throw new NotFoundError('Roster', rosterId);
    const existing = await repo.findRosterEntry(rosterId, i.employeeId, i.day);
    if (existing) {
      await repo.update('RosterEntries', 'RosterEntry', existing.Id as number, { RosterShiftId: i.rosterShiftId ?? null }, by);
    } else {
      await repo.insert('RosterEntries', { RosterId: rosterId, EmployeeId: i.employeeId, Day: i.day, RosterShiftId: i.rosterShiftId ?? null }, by);
    }
    await repo.update('Rosters', 'Roster', rosterId, {}, by);
  },
  removeRoster: (id: number, by: string) => repo.remove('Rosters', 'Roster', id, by),

  // ── Employee shift entries ────────────────────────────────────────────
  async listShiftEntries(r: DateRange, employeeId?: number) {
    return (await filterInScope(await repo.listEmployeeShiftEntries(r, employeeId), (x) => x.EmployeeId as number)).map((e) => ({
      id: e.Id, employeeId: e.EmployeeId, employeeName: e.FullName, employeeNo: e.EmployeeNumber,
      workingDate: fmtDate(e.WorkingDate as Date), onTime: fmtTime(e.OnTime as Date), offTime: fmtTime(e.OffTime as Date),
      durationHours: e.DurationHours,
    }));
  },
  createShiftEntry(body: unknown, by: string) {
    const i = parse(s.shiftEntrySchema, body);
    return repo.insert('EmployeeShiftEntries', {
      EmployeeId: i.employeeId, WorkingDate: d(i.workingDate), OnTime: parseTimeOnly(i.onTime), OffTime: parseTimeOnly(i.offTime),
      DurationHours: i.durationHours,
    }, by);
  },
  updateShiftEntry(id: number, body: unknown, by: string) {
    const i = parse(s.updateShiftEntrySchema, body);
    return repo.update('EmployeeShiftEntries', 'EmployeeShiftEntry', id, {
      WorkingDate: d(i.workingDate), OnTime: parseTimeOnly(i.onTime), OffTime: parseTimeOnly(i.offTime), DurationHours: i.durationHours,
    }, by);
  },
  removeShiftEntry: (id: number, by: string) => repo.remove('EmployeeShiftEntries', 'EmployeeShiftEntry', id, by),

  // ── Time logs ─────────────────────────────────────────────────────────
  async listTimeLogs(r: DateRange, employeeId?: number) {
    return (await filterInScope(await repo.listTimeLogs(r, employeeId), (x) => x.EmployeeId as number)).map((l) => ({
      id: l.Id, logDateTime: fmtDateTimeSpace(l.LogDateTime as Date), direction: l.Direction,
      machineNumber: l.MachineNumber, enrollNumber: l.EnrollNumber, employeeId: l.EmployeeId,
      employeeName: l.EmployeeId ? (l.FullName ?? null) : null, isIgnored: l.IsIgnored,
    }));
  },
  saveTimeLog(id: number | undefined, body: unknown, by: string) {
    const i = parse(s.timeLogSchema, body);
    let when: Date;
    try {
      when = parseLocalDateTime(i.logDateTime);
    } catch {
      return Promise.reject(new ValidationError(["'LogDateTime' must be a valid date-time."]));
    }
    const row = {
      LogDateTime: when, Direction: i.direction, MachineNumber: i.machineNumber ?? null, EnrollNumber: i.enrollNumber ?? null,
      EmployeeId: i.employeeId ?? null,
    };
    return id ? repo.update('TimeLogs', 'TimeLog', id, row, by).then(() => id) : repo.insert('TimeLogs', { ...row, IsIgnored: false }, by);
  },
  setTimeLogIgnored(id: number, body: unknown, by: string) {
    const i = parse(s.toggleIgnoredSchema, body);
    return repo.update('TimeLogs', 'TimeLog', id, { IsIgnored: i.isIgnored }, by);
  },
  removeTimeLog: (id: number, by: string) => repo.remove('TimeLogs', 'TimeLog', id, by),

  // ── Company holidays (+ simplified "holidays" view of the same table) ─
  async listCompanyHolidays(year?: number) {
    return (await repo.listCompanyHolidays(year)).map((h) => ({
      id: h.Id, date: fmtDate(h.Date as Date), description: h.Description, isStatutory: h.IsStatutory, isPoyaDay: h.IsPoyaDay,
    }));
  },
  saveCompanyHoliday(id: number | undefined, body: unknown, by: string) {
    const i = parse(s.companyHolidaySchema, body);
    const row = { Date: d(i.date), Description: i.description ?? null, IsStatutory: i.isStatutory, IsPoyaDay: i.isPoyaDay };
    return id ? repo.update('CompanyHolidays', 'CompanyHoliday', id, row, by).then(() => id) : repo.insert('CompanyHolidays', row, by);
  },
  removeCompanyHoliday: (id: number, by: string) => repo.remove('CompanyHolidays', 'CompanyHoliday', id, by),

  async listHolidayAliases(year?: number) {
    return (await repo.listCompanyHolidays(year)).map((h) => ({
      id: h.Id, name: h.Description ?? '', date: fmtDate(h.Date as Date), description: h.Description ?? '', isRecurringAnnually: false,
    }));
  },
  saveHolidayAlias(id: number | undefined, body: unknown, by: string) {
    const i = parse(s.holidayAliasSchema, body);
    const description = i.description?.trim() ? `${i.name} – ${i.description.trim()}` : i.name;
    const row = { Date: d(i.date), Description: description.slice(0, 500) };
    return id
      ? repo.update('CompanyHolidays', 'CompanyHoliday', id, row, by).then(() => id)
      : repo.insert('CompanyHolidays', { ...row, IsStatutory: false, IsPoyaDay: false }, by);
  },

  // ── Special working days ──────────────────────────────────────────────
  async listSpecialWorkingDays(r: DateRange) {
    return (await repo.listSpecialWorkingDays(r)).map((x) => ({
      id: x.Id, date: fmtDate(x.Date as Date), description: x.Description, locationId: x.LocationId, locationName: x.LocationName ?? null,
    }));
  },
  saveSpecialWorkingDay(id: number | undefined, body: unknown, by: string) {
    const i = parse(s.specialWorkingDaySchema, body);
    const row = { Date: d(i.date), Description: i.description ?? null, LocationId: i.locationId ?? null };
    return id ? repo.update('SpecialWorkingDays', 'SpecialWorkingDay', id, row, by).then(() => id) : repo.insert('SpecialWorkingDays', row, by);
  },
  removeSpecialWorkingDay: (id: number, by: string) => repo.remove('SpecialWorkingDays', 'SpecialWorkingDay', id, by),

  // ── Employee holidays ─────────────────────────────────────────────────
  async listEmployeeHolidays(r: DateRange, employeeId?: number) {
    return (await repo.listEmployeeHolidays(r, employeeId)).map((h) => ({
      id: h.Id, employeeId: h.EmployeeId, employeeName: h.FullName ?? '', date: fmtDate(h.Date as Date), description: h.Description,
    }));
  },
  createEmployeeHoliday(body: unknown, by: string) {
    const i = parse(s.employeeHolidaySchema, body);
    return repo.insert('EmployeeHolidays', { EmployeeId: i.employeeId, Date: d(i.date), Description: i.description ?? null }, by);
  },
  updateEmployeeHoliday(id: number, body: unknown, by: string) {
    const i = parse(s.updateEmployeeHolidaySchema, body);
    return repo.update('EmployeeHolidays', 'EmployeeHoliday', id, { Date: d(i.date), Description: i.description ?? null }, by);
  },
  removeEmployeeHoliday: (id: number, by: string) => repo.remove('EmployeeHolidays', 'EmployeeHoliday', id, by),

  // ── Leave types ───────────────────────────────────────────────────────
  async listLeaveTypes(activeOnly: boolean) {
    return (await repo.listLeaveTypes(activeOnly)).map((t) => ({
      id: t.Id, name: t.Name, code: t.Code, isShortLeave: t.IsShortLeave, shortLeaveMinutes: t.ShortLeaveMinutes, isActive: t.IsActive,
    }));
  },
  saveLeaveType(id: number | undefined, body: unknown, by: string) {
    const i = parse(s.leaveTypeSchema, body);
    const row = { Name: i.name, Code: i.code, IsShortLeave: i.isShortLeave, ShortLeaveMinutes: i.shortLeaveMinutes ?? null };
    return id
      ? repo.update('LeaveTypes', 'LeaveTypeMaster', id, { ...row, IsActive: i.isActive ?? true }, by).then(() => id)
      : repo.insert('LeaveTypes', { ...row, IsActive: true }, by);
  },
  removeLeaveType: (id: number, by: string) => repo.remove('LeaveTypes', 'LeaveTypeMaster', id, by),

  // ── Leave entitlements & balances ─────────────────────────────────────
  async listEntitlements(employeeId?: number, year?: number) {
    return (await filterInScope(await repo.listLeaveEntitlements(employeeId, year), (x) => x.EmployeeId as number)).map((e) => ({
      id: e.Id, employeeId: e.EmployeeId, employeeName: e.FullName ?? '', employeeNo: e.EmployeeNumber ?? '',
      leaveTypeId: e.LeaveTypeId, leaveTypeName: e.LeaveTypeName ?? '',
      startDate: fmtDate(e.StartDate as Date), endDate: fmtDate(e.EndDate as Date), daysEntitled: e.DaysEntitled,
    }));
  },
  createEntitlement(body: unknown, by: string) {
    const i = parse(s.leaveEntitlementSchema, body);
    return repo.insert('LeaveEntitlements', {
      EmployeeId: i.employeeId, LeaveTypeId: i.leaveTypeId, StartDate: d(i.startDate), EndDate: d(i.endDate), DaysEntitled: i.daysEntitled,
    }, by);
  },
  updateEntitlement(id: number, body: unknown, by: string) {
    const i = parse(s.updateLeaveEntitlementSchema, body);
    return repo.update('LeaveEntitlements', 'LeaveEntitlement', id, {
      LeaveTypeId: i.leaveTypeId, StartDate: d(i.startDate), EndDate: d(i.endDate), DaysEntitled: i.daysEntitled,
    }, by);
  },
  removeEntitlement: (id: number, by: string) => repo.remove('LeaveEntitlements', 'LeaveEntitlement', id, by),

  /** Entitled / used / pending / remaining days per employee and leave type for a year. */
  async leaveBalances(employeeId: number | undefined, year: number) {
    const ents = await repo.listLeaveEntitlements(employeeId, year);
    const totals = await repo.leaveTotals(year, employeeId);
    const sum = (emp: number, lt: number, status: number) =>
      Number(totals.find((t) => t.EmployeeId === emp && t.LeaveTypeId === lt && t.Status === status)?.Days ?? 0);
    return ents.map((e) => {
      const entitled = Number(e.DaysEntitled);
      const used = sum(e.EmployeeId as number, e.LeaveTypeId as number, LeaveStatus.Approved);
      const pending = sum(e.EmployeeId as number, e.LeaveTypeId as number, LeaveStatus.Pending);
      return {
        id: e.Id, employeeId: e.EmployeeId, employeeName: e.FullName ?? '', leaveType: e.LeaveTypeName ?? '', year,
        entitled, used, pending, remaining: entitled - used,
      };
    });
  },
  async setLeaveBalance(body: unknown, by: string) {
    const i = parse(s.leaveBalanceSchema, body);
    const lt = await repo.findLeaveTypeByName(i.leaveType);
    if (!lt) throw new NotFoundError('LeaveType', i.leaveType);
    const start = new Date(Date.UTC(i.year, 0, 1));
    const end = new Date(Date.UTC(i.year, 11, 31));
    const existing = await repo.findEntitlement(i.employeeId, lt.Id as number, start);
    if (existing) {
      await repo.update('LeaveEntitlements', 'LeaveEntitlement', existing.Id as number, { DaysEntitled: i.entitled, EndDate: end }, by);
      return existing.Id as number;
    }
    return repo.insert('LeaveEntitlements', {
      EmployeeId: i.employeeId, LeaveTypeId: lt.Id, StartDate: start, EndDate: end, DaysEntitled: i.entitled,
    }, by);
  },

  /**
   * Creates or updates each active employee's annual, casual and sick leave for a year from the rule
   * profile of their company's Labour Act. Employees who joined during the year get a pro-rata share
   * (by remaining months, rounded to half days) when the profile asks for it.
   */
  async generateEntitlements(body: unknown, by: string) {
    const i = parse(s.generateEntitlementsSchema, body);
    const [labour, types] = await Promise.all([
      loadLabourContext(db),
      live(db, 'LeaveTypes').whereIn('Code', ['AL', 'CL', 'SL']).select('Id', 'Code') as Promise<Array<{ Id: number; Code: string }>>,
    ]);
    const typeId = (code: string) => types.find((t) => t.Code === code)?.Id;
    const q = live(db, 'Employees').where('IsActive', true).select('Id', 'OrgUnitId', 'JoinedDate');
    if (i.employeeId) q.where('Id', i.employeeId);
    if (i.orgUnitId) {
      const units = (await live(db, 'OrgUnits').select('Id', 'ParentOrgUnitId')) as Array<{ Id: number; ParentOrgUnitId: number | null }>;
      const tree = [i.orgUnitId];
      for (let k = 0; k < tree.length; k++) for (const u of units) if (u.ParentOrgUnitId === tree[k]) tree.push(u.Id);
      q.whereIn('OrgUnitId', tree);
    }
    const emps = (await q) as Array<{ Id: number; OrgUnitId: number | null; JoinedDate: Date | null }>;
    const start = new Date(Date.UTC(i.year, 0, 1));
    const end = new Date(Date.UTC(i.year, 11, 31));
    let created = 0;
    let updated = 0;
    let skipped = 0;
    for (const e of emps) {
      const rule = labour.ruleOfUnit(e.OrgUnitId);
      const joined = e.JoinedDate ? new Date(e.JoinedDate) : null;
      if (!rule || (joined && joined > end)) { skipped++; continue; }
      const earned = earnedLeave({ annual: rule.annualLeaveDays, casual: rule.casualLeaveDays, sick: rule.sickLeaveDays }, joined, i.year, rule.proRataFirstYear);
      for (const [code, entitled] of [['AL', earned.annual], ['CL', earned.casual], ['SL', earned.sick]] as const) {
        const lt = typeId(code);
        if (!lt || entitled <= 0) continue;
        const existing = await repo.findEntitlement(e.Id, lt, start);
        if (existing) {
          await repo.update('LeaveEntitlements', 'LeaveEntitlement', existing.Id as number, { DaysEntitled: entitled, EndDate: end }, by);
          updated++;
        } else {
          await repo.insert('LeaveEntitlements', { EmployeeId: e.Id, LeaveTypeId: lt, StartDate: start, EndDate: end, DaysEntitled: entitled }, by);
          created++;
        }
      }
    }
    return { employees: emps.length, created, updated, skipped };
  },

  // ── Leave applications ────────────────────────────────────────────────
  async listLeaves(status: string | undefined, employeeId: number | undefined, r: DateRange) {
    const st = status ? parseEnum(LeaveStatus, status, 0) || undefined : undefined;
    return (await filterInScope(await repo.listLeaves({ status: st, employeeId, ...r }), (x) => x.EmployeeId as number)).map((l) => ({
      id: l.Id, employeeId: l.EmployeeId, employeeName: l.FullName ?? '', employeeNo: l.EmployeeNumber ?? '',
      orgUnitName: l.OrgUnitName ?? null, leaveTypeId: l.LeaveTypeId, leaveTypeName: l.LeaveTypeName ?? '',
      date: fmtDate(l.Date as Date), leaveDays: l.LeaveDays, coverPersonId: l.CoverPersonId,
      coverPersonName: l.CoverPersonId ? (l.CoverPersonName ?? null) : null, reason: l.Reason,
      status: leaveStatusName(l.Status as number), enteredDate: fmtDate(l.CreatedAt as Date),
      approvedAt: fmtDate(l.ApprovedAt as Date),
    }));
  },
  async applyLeave(body: unknown, by: string) {
    const i = parse(s.applyLeaveSchema, body);
    await assertInScope(i.employeeId);
    await checkLeave(db, { employeeId: i.employeeId, leaveTypeId: i.leaveTypeId, date: d(i.date) as Date, leaveDays: i.leaveDays });
    return repo.insert('Leaves', {
      EmployeeId: i.employeeId, LeaveTypeId: i.leaveTypeId, Date: d(i.date), LeaveDays: i.leaveDays,
      CoverPersonId: i.coverPersonId ?? null, Reason: i.reason ?? null, Status: LeaveStatus.Pending,
    }, by);
  },
  async updateLeave(id: number, body: unknown, by: string) {
    const i = parse(s.applyLeaveSchema.partial({ employeeId: true }), body);
    const leave = await this.getLeave(id);
    if (leave.Status !== LeaveStatus.Pending) throw new BusinessRuleError('Only pending leave applications can be edited.');
    await checkLeave(db, { employeeId: leave.EmployeeId as number, leaveTypeId: i.leaveTypeId ?? (leave.LeaveTypeId as number),
      date: i.date ? (d(i.date) as Date) : new Date(leave.Date as Date), leaveDays: i.leaveDays ?? Number(leave.LeaveDays), excludeId: id });
    await repo.update('Leaves', 'Leave', id, {
      LeaveTypeId: i.leaveTypeId, Date: d(i.date), LeaveDays: i.leaveDays, CoverPersonId: i.coverPersonId ?? null, Reason: i.reason ?? null,
    }, by);
  },
  async approveLeave(id: number, userId: string, by: string) {
    const leave = await this.getLeave(id);
    if (leave.Status !== LeaveStatus.Pending) throw new BusinessRuleError('Only pending leave applications can be approved.');
    // Segregation of duties: nobody approves their own leave.
    if (isOwnRecord(leave.EmployeeId as number)) throw new BusinessRuleError('You cannot approve your own leave.');
    // Re-check at approval: balance or holidays may have changed since the application.
    await checkLeave(db, { employeeId: leave.EmployeeId as number, leaveTypeId: leave.LeaveTypeId as number,
      date: new Date(leave.Date as Date), leaveDays: Number(leave.LeaveDays), excludeId: id });
    await repo.update('Leaves', 'Leave', id, { Status: LeaveStatus.Approved, ApprovedByUserId: userId, ApprovedAt: utcNow() }, by);
  },
  async rejectLeave(id: number, userId: string, body: unknown, by: string) {
    const i = parse(s.rejectLeaveSchema, body);
    const leave = await this.getLeave(id);
    if (leave.Status !== LeaveStatus.Pending) throw new BusinessRuleError('Only pending leave applications can be rejected.');
    await repo.update('Leaves', 'Leave', id, { Status: LeaveStatus.Rejected, ApprovedByUserId: userId, RejectionReason: i.reason }, by);
  },
  async cancelLeave(id: number, by: string) {
    const leave = await this.getLeave(id);
    if (leave.Status === LeaveStatus.Pending || leave.Status === LeaveStatus.Approved) {
      await repo.update('Leaves', 'Leave', id, { Status: LeaveStatus.Cancelled }, by);
    }
  },
  removeLeave: (id: number, by: string) => repo.remove('Leaves', 'Leave', id, by),
  async getLeave(id: number) {
    const leave = await repo.find('Leaves', id);
    if (!leave) throw new NotFoundError('Leave', id);
    await assertInScope(leave.EmployeeId as number);
    return leave;
  },
};
