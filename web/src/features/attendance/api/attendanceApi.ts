import { apiClient } from '@/services/api/client';

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface ShiftEntryDto {
  id: number; workingDate: string; onTime: string; offTime: string; duration: number;
}

export interface ShiftScheduleDto {
  id: number; name: string; description: string | null;
  startDate: string; endDate: string;
  startTime: string; endTime: string;
  includeSaturdays: boolean; includeSundays: boolean;
  isActive: boolean;
  entries: ShiftEntryDto[];
}

export interface RosterShiftDto {
  id: number; name: string; shortCode: string;
  description: string | null; startTime: string | null; endTime: string | null; colorCode: string | null;
}

export interface RosterEntryDto {
  employeeId: number; day: number; rosterShiftId: number | null; rosterShiftCode: string | null;
}

export interface RosterListDto {
  id: number; name: string; month: string; rosterShiftName: string;
}

export interface RosterDto {
  id: number; name: string; month: string; rosterShiftId: number; rosterShiftName: string;
  entries: RosterEntryDto[];
}

export interface EmployeeShiftEntryDto {
  id: number; employeeId: number; employeeName: string; employeeNo: string;
  workingDate: string; onTime: string; offTime: string; durationHours: number;
}

export interface TimeLogDto {
  id: number; logDateTime: string; direction: string;
  machineNumber: string | null; enrollNumber: string | null;
  employeeId: number | null; employeeName: string | null; isIgnored: boolean;
}

export interface CompanyHolidayDto {
  id: number; date: string; description: string | null; isStatutory: boolean; isPoyaDay: boolean;
}

export interface SpecialWorkingDayDto {
  id: number; date: string; description: string | null; locationId: number | null; locationName: string | null;
}

export interface EmployeeHolidayDto {
  id: number; employeeId: number; employeeName: string; date: string; description: string | null;
}

export interface LeaveTypeDto {
  id: number; name: string; code: string; isShortLeave: boolean; shortLeaveMinutes: number | null; isActive: boolean;
}

export interface LeaveEntitlementDto {
  id: number; employeeId: number; employeeName: string; employeeNo: string;
  leaveTypeId: number; leaveTypeName: string;
  startDate: string; endDate: string; daysEntitled: number;
}

export interface LeaveDto {
  id: number; employeeId: number; employeeName: string; employeeNo: string; orgUnitName: string | null;
  leaveTypeId: number; leaveTypeName: string;
  date: string; leaveDays: number;
  coverPersonId: number | null; coverPersonName: string | null;
  reason: string | null; status: string; enteredDate: string; approvedAt: string | null;
}

// ── Shift Schedules ───────────────────────────────────────────────────────────
export const getShifts = () =>
  apiClient.get<ShiftScheduleDto[]>('/attendance/shifts').then(r => r.data);
export const createShift = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/shifts', data).then(r => r.data.id);
export const updateShift = (id: number, data: object) =>
  apiClient.put(`/attendance/shifts/${id}`, data);
export const deleteShift = (id: number) =>
  apiClient.delete(`/attendance/shifts/${id}`);

// ── Employee Shift Entries ────────────────────────────────────────────────────
export const getEmployeeShiftEntries = (params?: { from?: string; to?: string; employeeId?: number }) =>
  apiClient.get<EmployeeShiftEntryDto[]>('/attendance/shift-entries', { params }).then(r => r.data);
export const createEmployeeShiftEntry = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/shift-entries', data).then(r => r.data.id);
export const updateEmployeeShiftEntry = (id: number, data: object) =>
  apiClient.put(`/attendance/shift-entries/${id}`, data);
export const deleteEmployeeShiftEntry = (id: number) =>
  apiClient.delete(`/attendance/shift-entries/${id}`);

// ── Roster Shifts ─────────────────────────────────────────────────────────────
export const getRosterShifts = () =>
  apiClient.get<RosterShiftDto[]>('/attendance/roster-shifts').then(r => r.data);
export const createRosterShift = (data: { name: string; code: string; description?: string | null; startTime?: string | null; endTime?: string | null; colorCode?: string | null }) =>
  apiClient.post<{ id: number }>('/attendance/roster-shifts', data).then(r => r.data.id);
export const updateRosterShift = (id: number, data: { name: string; code: string; description?: string | null; startTime?: string | null; endTime?: string | null; colorCode?: string | null }) =>
  apiClient.put(`/attendance/roster-shifts/${id}`, data);
export const deleteRosterShift = (id: number) =>
  apiClient.delete(`/attendance/roster-shifts/${id}`);

// ── Rosters ───────────────────────────────────────────────────────────────────
export const getRosters = (year?: number, month?: number) =>
  apiClient.get<RosterListDto[]>('/attendance/rosters', { params: { year, month } }).then(r => r.data);
export const getRosterById = (id: number) =>
  apiClient.get<RosterDto>(`/attendance/rosters/${id}`).then(r => r.data);
export const createRoster = (data: { name: string; month: string; rosterShiftId: number }) =>
  apiClient.post<{ id: number }>('/attendance/rosters', data).then(r => r.data.id);
export const setRosterEntry = (rosterId: number, data: { employeeId: number; day: number; rosterShiftId: number | null }) =>
  apiClient.post(`/attendance/rosters/${rosterId}/entries`, data);
export const deleteRoster = (id: number) =>
  apiClient.delete(`/attendance/rosters/${id}`);

// ── Time Logs ─────────────────────────────────────────────────────────────────
export const getTimeLogs = (params?: { from?: string; to?: string; employeeId?: number }) =>
  apiClient.get<TimeLogDto[]>('/attendance/time-logs', { params }).then(r => r.data);
export const createTimeLog = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/time-logs', data).then(r => r.data.id);
export const updateTimeLog = (id: number, data: object) =>
  apiClient.put(`/attendance/time-logs/${id}`, data);
export const deleteTimeLog = (id: number) =>
  apiClient.delete(`/attendance/time-logs/${id}`);
export const toggleTimeLogIgnored = (id: number, isIgnored: boolean) =>
  apiClient.patch(`/attendance/time-logs/${id}/ignored`, { isIgnored });

// ── Company Holidays ──────────────────────────────────────────────────────────
export const getCompanyHolidays = (year?: number) =>
  apiClient.get<CompanyHolidayDto[]>('/attendance/company-holidays', { params: year ? { year } : undefined }).then(r => r.data);
export const createCompanyHoliday = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/company-holidays', data).then(r => r.data.id);
export const updateCompanyHoliday = (id: number, data: object) =>
  apiClient.put(`/attendance/company-holidays/${id}`, data);
export const deleteCompanyHoliday = (id: number) =>
  apiClient.delete(`/attendance/company-holidays/${id}`);

// ── Special Working Days ──────────────────────────────────────────────────────
export const getSpecialWorkingDays = (params?: { from?: string; to?: string }) =>
  apiClient.get<SpecialWorkingDayDto[]>('/attendance/special-working-days', { params }).then(r => r.data);
export const createSpecialWorkingDay = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/special-working-days', data).then(r => r.data.id);
export const updateSpecialWorkingDay = (id: number, data: object) =>
  apiClient.put(`/attendance/special-working-days/${id}`, data);
export const deleteSpecialWorkingDay = (id: number) =>
  apiClient.delete(`/attendance/special-working-days/${id}`);

// ── Employee Holidays ─────────────────────────────────────────────────────────
export const getEmployeeHolidays = (params?: { from?: string; to?: string; employeeId?: number }) =>
  apiClient.get<EmployeeHolidayDto[]>('/attendance/employee-holidays', { params }).then(r => r.data);
export const createEmployeeHoliday = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/employee-holidays', data).then(r => r.data.id);
export const updateEmployeeHoliday = (id: number, data: object) =>
  apiClient.put(`/attendance/employee-holidays/${id}`, data);
export const deleteEmployeeHoliday = (id: number) =>
  apiClient.delete(`/attendance/employee-holidays/${id}`);

// ── Leave Types ───────────────────────────────────────────────────────────────
export const getLeaveTypes = (activeOnly = true) =>
  apiClient.get<LeaveTypeDto[]>('/attendance/leave-types', { params: { activeOnly } }).then(r => r.data);
export const createLeaveType = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/leave-types', data).then(r => r.data.id);
export const updateLeaveType = (id: number, data: object) =>
  apiClient.put(`/attendance/leave-types/${id}`, data);
export const deleteLeaveType = (id: number) =>
  apiClient.delete(`/attendance/leave-types/${id}`);

// ── Leave Entitlements ────────────────────────────────────────────────────────
export const getLeaveEntitlements = (params?: { employeeId?: number; year?: number }) =>
  apiClient.get<LeaveEntitlementDto[]>('/attendance/leave-entitlements', { params }).then(r => r.data);
/** Creates or updates annual, casual and sick leave for a year from each employee's Labour Act rules. */
export const generateLeaveEntitlements = (data: { year: number; orgUnitId?: number | null; employeeId?: number | null }) =>
  apiClient.post<{ employees: number; created: number; updated: number; skipped: number }>('/attendance/leave-entitlements/generate', data).then(r => r.data);
export const createLeaveEntitlement = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/leave-entitlements', data).then(r => r.data.id);
export const updateLeaveEntitlement = (id: number, data: object) =>
  apiClient.put(`/attendance/leave-entitlements/${id}`, data);
export const deleteLeaveEntitlement = (id: number) =>
  apiClient.delete(`/attendance/leave-entitlements/${id}`);

// ── Leaves ────────────────────────────────────────────────────────────────────
export const getLeaves = (statusOrParams?: string | { status?: string; employeeId?: number; from?: string; to?: string }) => {
  const params = typeof statusOrParams === 'string' ? { status: statusOrParams } : statusOrParams;
  return apiClient.get<LeaveDto[]>('/attendance/leaves', { params }).then(r => r.data);
};
export const applyLeave = (data: object) =>
  apiClient.post<{ id: number }>('/attendance/leaves', data).then(r => r.data.id);
export const updateLeave = (id: number, data: object) =>
  apiClient.put(`/attendance/leaves/${id}`, data);
export const approveLeave = (id: number, _approver?: string) =>
  apiClient.post(`/attendance/leaves/${id}/approve`);
export const rejectLeave = (id: number, reasonOrApprover: string, reason?: string) =>
  apiClient.post(`/attendance/leaves/${id}/reject`, { reason: reason ?? reasonOrApprover });
export const cancelLeave = (id: number) =>
  apiClient.post(`/attendance/leaves/${id}/cancel`);
export const deleteLeave = (id: number) =>
  apiClient.delete(`/attendance/leaves/${id}`);

// ── Attendance Records ────────────────────────────────────────────────────────

export interface AttendanceRecordDto {
  id: number; employeeId: number; employeeName: string;
  date: string; status: string;
  checkIn: string | null; checkOut: string | null;
  workedHours: number | null; notes: string | null;
  shiftScheduleId: number | null; shiftName: string | null;
}

export const ATTENDANCE_STATUSES = ['Present', 'Absent', 'HalfDay', 'OnLeave', 'Holiday', 'Weekend'] as const;

export const getAttendanceRecords = (params?: { dateFrom?: string; dateTo?: string; status?: string; employeeId?: number }) =>
  apiClient.get<AttendanceRecordDto[]>('/attendance/records', { params }).then(r => r.data);
export const markAttendance = (data: object) =>
  apiClient.post('/attendance/records', data).then(r => r.data);
export const updateAttendance = (id: number, data: object) =>
  apiClient.put(`/attendance/records/${id}`, data);
export const deleteAttendance = (id: number) =>
  apiClient.delete(`/attendance/records/${id}`);

// ── Holiday aliases ───────────────────────────────────────────────────────────

export interface HolidayDto {
  id: number; name: string; date: string; description: string; isRecurringAnnually: boolean;
}
export const getHolidays = (year?: number) =>
  apiClient.get<HolidayDto[]>('/attendance/holidays', { params: year ? { year } : undefined }).then(r => r.data);
export const createHoliday = (data: object) =>
  apiClient.post('/attendance/holidays', data).then(r => r.data);
export const updateHoliday = (id: number, data: object) =>
  apiClient.put(`/attendance/holidays/${id}`, data);
export const deleteHoliday = (id: number) =>
  apiClient.delete(`/attendance/holidays/${id}`);

// ── Leave Balances ────────────────────────────────────────────────────────────

export interface LeaveBalanceDto {
  id: number; employeeId: number; employeeName: string;
  leaveType: string; year: number;
  entitled: number; used: number; pending: number; remaining: number;
}

export const LEAVE_TYPES = ['Annual', 'Sick', 'Maternity', 'Paternity', 'Casual', 'Other'] as const;

export const getLeaveBalances = (employeeId?: number, year?: number) =>
  apiClient.get<LeaveBalanceDto[]>('/attendance/leave-balances', { params: { employeeId, year } }).then(r => r.data);
export const setLeaveBalance = (data: object) =>
  apiClient.post('/attendance/leave-balances', data).then(r => r.data);

// ── Leave Application alias ───────────────────────────────────────────────────

export type LeaveApplicationDto = LeaveDto;

// ── Attendance anomalies ──────────────────────────────────────────────────────
export interface AttendanceAnomaly {
  code: 'missing-punch' | 'long-day' | 'punch-on-leave' | 'ot-exceeds-punches' | 'buddy-punching';
  severity: 'critical' | 'warning'; employeeId: number; staffNo: string; name: string; date: string | null; message: string;
}
export const getAttendanceAnomalies = (from: string, to: string) =>
  apiClient.get<{ from: string; to: string; anomalies: AttendanceAnomaly[] }>('/attendance/anomalies', { params: { from, to } }).then(r => r.data);
