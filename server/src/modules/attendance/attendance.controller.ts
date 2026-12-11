import type { Request, Response } from 'express';
import { boolQuery, intParam, intQuery, strQuery } from '../../lib/http.js';
import { actor } from '../../middleware/auth.js';
import { attendanceService as svc, toRange } from './attendance.service.js';

const by = actor;
const range = (req: Request) => toRange(strQuery(req, 'from'), strQuery(req, 'to'));
const noContent = (res: Response) => res.status(204).end();

export const attendanceController = {
  listShifts: async (_req: Request, res: Response) => { res.json(await svc.listShifts()); },
  createShift: async (req: Request, res: Response) => { res.json({ id: await svc.saveShift(undefined, req.body, by(req)) }); },
  updateShift: async (req: Request, res: Response) => { await svc.saveShift(intParam(req), req.body, by(req)); noContent(res); },
  removeShift: async (req: Request, res: Response) => { await svc.removeShift(intParam(req), by(req)); noContent(res); },

  listRosterShifts: async (_req: Request, res: Response) => { res.json(await svc.listRosterShifts()); },
  createRosterShift: async (req: Request, res: Response) => { res.json({ id: await svc.saveRosterShift(undefined, req.body, by(req)) }); },
  updateRosterShift: async (req: Request, res: Response) => { await svc.saveRosterShift(intParam(req), req.body, by(req)); noContent(res); },
  removeRosterShift: async (req: Request, res: Response) => { await svc.removeRosterShift(intParam(req), by(req)); noContent(res); },

  listRosters: async (req: Request, res: Response) => { res.json(await svc.listRosters(intQuery(req, 'year'), intQuery(req, 'month'))); },
  getRoster: async (req: Request, res: Response) => {
    const roster = await svc.getRoster(intParam(req));
    if (!roster) res.status(404).end();
    else res.json(roster);
  },
  createRoster: async (req: Request, res: Response) => { res.json({ id: await svc.createRoster(req.body, by(req)) }); },
  setRosterEntry: async (req: Request, res: Response) => { await svc.setRosterEntry(intParam(req), req.body, by(req)); noContent(res); },
  removeRoster: async (req: Request, res: Response) => { await svc.removeRoster(intParam(req), by(req)); noContent(res); },

  listShiftEntries: async (req: Request, res: Response) => { res.json(await svc.listShiftEntries(range(req), intQuery(req, 'employeeId'))); },
  createShiftEntry: async (req: Request, res: Response) => { res.json({ id: await svc.createShiftEntry(req.body, by(req)) }); },
  updateShiftEntry: async (req: Request, res: Response) => { await svc.updateShiftEntry(intParam(req), req.body, by(req)); noContent(res); },
  removeShiftEntry: async (req: Request, res: Response) => { await svc.removeShiftEntry(intParam(req), by(req)); noContent(res); },

  listTimeLogs: async (req: Request, res: Response) => { res.json(await svc.listTimeLogs(range(req), intQuery(req, 'employeeId'))); },
  createTimeLog: async (req: Request, res: Response) => { res.json({ id: await svc.saveTimeLog(undefined, req.body, by(req)) }); },
  updateTimeLog: async (req: Request, res: Response) => { await svc.saveTimeLog(intParam(req), req.body, by(req)); noContent(res); },
  setTimeLogIgnored: async (req: Request, res: Response) => { await svc.setTimeLogIgnored(intParam(req), req.body, by(req)); noContent(res); },
  removeTimeLog: async (req: Request, res: Response) => { await svc.removeTimeLog(intParam(req), by(req)); noContent(res); },

  listCompanyHolidays: async (req: Request, res: Response) => { res.json(await svc.listCompanyHolidays(intQuery(req, 'year'))); },
  createCompanyHoliday: async (req: Request, res: Response) => { res.json({ id: await svc.saveCompanyHoliday(undefined, req.body, by(req)) }); },
  updateCompanyHoliday: async (req: Request, res: Response) => { await svc.saveCompanyHoliday(intParam(req), req.body, by(req)); noContent(res); },
  removeCompanyHoliday: async (req: Request, res: Response) => { await svc.removeCompanyHoliday(intParam(req), by(req)); noContent(res); },

  listHolidays: async (req: Request, res: Response) => { res.json(await svc.listHolidayAliases(intQuery(req, 'year'))); },
  createHoliday: async (req: Request, res: Response) => { res.json({ id: await svc.saveHolidayAlias(undefined, req.body, by(req)) }); },
  updateHoliday: async (req: Request, res: Response) => { await svc.saveHolidayAlias(intParam(req), req.body, by(req)); noContent(res); },

  listSpecialWorkingDays: async (req: Request, res: Response) => { res.json(await svc.listSpecialWorkingDays(range(req))); },
  createSpecialWorkingDay: async (req: Request, res: Response) => { res.json({ id: await svc.saveSpecialWorkingDay(undefined, req.body, by(req)) }); },
  updateSpecialWorkingDay: async (req: Request, res: Response) => { await svc.saveSpecialWorkingDay(intParam(req), req.body, by(req)); noContent(res); },
  removeSpecialWorkingDay: async (req: Request, res: Response) => { await svc.removeSpecialWorkingDay(intParam(req), by(req)); noContent(res); },

  listEmployeeHolidays: async (req: Request, res: Response) => { res.json(await svc.listEmployeeHolidays(range(req), intQuery(req, 'employeeId'))); },
  createEmployeeHoliday: async (req: Request, res: Response) => { res.json({ id: await svc.createEmployeeHoliday(req.body, by(req)) }); },
  updateEmployeeHoliday: async (req: Request, res: Response) => { await svc.updateEmployeeHoliday(intParam(req), req.body, by(req)); noContent(res); },
  removeEmployeeHoliday: async (req: Request, res: Response) => { await svc.removeEmployeeHoliday(intParam(req), by(req)); noContent(res); },

  listLeaveTypes: async (req: Request, res: Response) => { res.json(await svc.listLeaveTypes(boolQuery(req, 'activeOnly') ?? true)); },
  createLeaveType: async (req: Request, res: Response) => { res.json({ id: await svc.saveLeaveType(undefined, req.body, by(req)) }); },
  updateLeaveType: async (req: Request, res: Response) => { await svc.saveLeaveType(intParam(req), req.body, by(req)); noContent(res); },
  removeLeaveType: async (req: Request, res: Response) => { await svc.removeLeaveType(intParam(req), by(req)); noContent(res); },

  generateEntitlements: async (req: Request, res: Response) => { res.json(await svc.generateEntitlements(req.body, by(req))); },
  listEntitlements: async (req: Request, res: Response) => { res.json(await svc.listEntitlements(intQuery(req, 'employeeId'), intQuery(req, 'year'))); },
  createEntitlement: async (req: Request, res: Response) => { res.json({ id: await svc.createEntitlement(req.body, by(req)) }); },
  updateEntitlement: async (req: Request, res: Response) => { await svc.updateEntitlement(intParam(req), req.body, by(req)); noContent(res); },
  removeEntitlement: async (req: Request, res: Response) => { await svc.removeEntitlement(intParam(req), by(req)); noContent(res); },

  leaveBalances: async (req: Request, res: Response) => {
    res.json(await svc.leaveBalances(intQuery(req, 'employeeId'), intQuery(req, 'year') ?? new Date().getFullYear()));
  },
  setLeaveBalance: async (req: Request, res: Response) => { res.json({ id: await svc.setLeaveBalance(req.body, by(req)) }); },

  listLeaves: async (req: Request, res: Response) => {
    res.json(await svc.listLeaves(strQuery(req, 'status'), intQuery(req, 'employeeId'), range(req)));
  },
  applyLeave: async (req: Request, res: Response) => { res.json({ id: await svc.applyLeave(req.body, by(req)) }); },
  updateLeave: async (req: Request, res: Response) => { await svc.updateLeave(intParam(req), req.body, by(req)); noContent(res); },
  approveLeave: async (req: Request, res: Response) => { await svc.approveLeave(intParam(req), req.user?.id ?? 'system', by(req)); noContent(res); },
  rejectLeave: async (req: Request, res: Response) => { await svc.rejectLeave(intParam(req), req.user?.id ?? 'system', req.body, by(req)); noContent(res); },
  cancelLeave: async (req: Request, res: Response) => { await svc.cancelLeave(intParam(req), by(req)); noContent(res); },
  removeLeave: async (req: Request, res: Response) => { await svc.removeLeave(intParam(req), by(req)); noContent(res); },
};
