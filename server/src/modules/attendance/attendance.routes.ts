import { Router } from 'express';
import { attendanceController as c } from './attendance.controller.js';

export const attendanceRoutes = Router()
  .get('/shifts', c.listShifts)
  .post('/shifts', c.createShift)
  .put('/shifts/:id', c.updateShift)
  .delete('/shifts/:id', c.removeShift)

  .get('/roster-shifts', c.listRosterShifts)
  .post('/roster-shifts', c.createRosterShift)
  .put('/roster-shifts/:id', c.updateRosterShift)
  .delete('/roster-shifts/:id', c.removeRosterShift)

  .get('/rosters', c.listRosters)
  .get('/rosters/:id', c.getRoster)
  .post('/rosters', c.createRoster)
  .post('/rosters/:id/entries', c.setRosterEntry)
  .delete('/rosters/:id', c.removeRoster)

  .get('/shift-entries', c.listShiftEntries)
  .post('/shift-entries', c.createShiftEntry)
  .put('/shift-entries/:id', c.updateShiftEntry)
  .delete('/shift-entries/:id', c.removeShiftEntry)

  .get('/time-logs', c.listTimeLogs)
  .post('/time-logs', c.createTimeLog)
  .put('/time-logs/:id', c.updateTimeLog)
  .patch('/time-logs/:id/ignored', c.setTimeLogIgnored)
  .delete('/time-logs/:id', c.removeTimeLog)

  .get('/company-holidays', c.listCompanyHolidays)
  .post('/company-holidays', c.createCompanyHoliday)
  .put('/company-holidays/:id', c.updateCompanyHoliday)
  .delete('/company-holidays/:id', c.removeCompanyHoliday)

  .get('/holidays', c.listHolidays)
  .post('/holidays', c.createHoliday)
  .put('/holidays/:id', c.updateHoliday)
  .delete('/holidays/:id', c.removeCompanyHoliday)

  .get('/special-working-days', c.listSpecialWorkingDays)
  .post('/special-working-days', c.createSpecialWorkingDay)
  .put('/special-working-days/:id', c.updateSpecialWorkingDay)
  .delete('/special-working-days/:id', c.removeSpecialWorkingDay)

  .get('/employee-holidays', c.listEmployeeHolidays)
  .post('/employee-holidays', c.createEmployeeHoliday)
  .put('/employee-holidays/:id', c.updateEmployeeHoliday)
  .delete('/employee-holidays/:id', c.removeEmployeeHoliday)

  .get('/leave-types', c.listLeaveTypes)
  .post('/leave-types', c.createLeaveType)
  .put('/leave-types/:id', c.updateLeaveType)
  .delete('/leave-types/:id', c.removeLeaveType)

  .get('/leave-entitlements', c.listEntitlements)
  .post('/leave-entitlements/generate', c.generateEntitlements)
  .post('/leave-entitlements', c.createEntitlement)
  .put('/leave-entitlements/:id', c.updateEntitlement)
  .delete('/leave-entitlements/:id', c.removeEntitlement)

  .get('/leave-balances', c.leaveBalances)
  .post('/leave-balances', c.setLeaveBalance)

  .get('/leaves', c.listLeaves)
  .post('/leaves', c.applyLeave)
  .put('/leaves/:id', c.updateLeave)
  .post('/leaves/:id/approve', c.approveLeave)
  .post('/leaves/:id/reject', c.rejectLeave)
  .post('/leaves/:id/cancel', c.cancelLeave)
  .delete('/leaves/:id', c.removeLeave);
