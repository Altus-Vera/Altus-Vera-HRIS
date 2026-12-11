import { apiClient } from '@/services/api/client'

export interface MyProfile {
  id: number; staffNo: string; fullName: string; nameWithInitials: string; designationTitle: string | null;
  departmentName: string | null; orgUnitName: string | null; joinedDate: string | null; workEmail: string | null;
  mobilePhone: string | null; nicNo: string | null; epfNo: string | null; supervisorName: string | null; status: string | null;
}
export interface LeaveBalance { id: number; leaveType: string; entitled: number; used: number; pending: number; remaining: number }
export interface LeaveTypeOption { id: number; name: string }
export interface MyLeave { id: number; leaveTypeName: string; date: string; leaveDays: number; status: string; reason: string | null }
export interface Payslip {
  id: number; year: number; month: number; basic: number; allowances: number; overtime: number; gross: number; noPay: number;
  epfEmployee: number; epfEmployer: number; etf: number; apit: number; loan: number; advance: number; totalDeductions: number; net: number;
}

export const getMyProfile = () => apiClient.get<MyProfile>('/me/profile').then(r => r.data)
export const getMyLeaveBalances = (year: number) => apiClient.get<LeaveBalance[]>('/me/leave-balances', { params: { year } }).then(r => r.data)
export const getMyLeaveTypes = () => apiClient.get<LeaveTypeOption[]>('/me/leave-types').then(r => r.data)
export const getMyLeaves = (year: number) => apiClient.get<MyLeave[]>('/me/leaves', { params: { year } }).then(r => r.data)
export const applyMyLeave = (data: { leaveTypeId: number; date: string; leaveDays: number; reason?: string }) =>
  apiClient.post<number>('/me/leaves', data).then(r => r.data)
export const cancelMyLeave = (id: number) => apiClient.post(`/me/leaves/${id}/cancel`)
export const getMyPayslips = () => apiClient.get<Payslip[]>('/me/payslips').then(r => r.data)
