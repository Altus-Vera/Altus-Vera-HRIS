import { apiClient } from '@/services/api/client';

// ── Users ────────────────────────────────────────────────────────────────────
export interface UserDto {
  id: number;
  username: string;
  name: string;
  mobileNo: string | null;
  email: string | null;
  roleId: number | null;
  roleName: string | null;
  isActive: boolean;
  isLocked: boolean;
  restrictLoginTimes: boolean;
  loginTimePolicyId: number | null;
  loginTimePolicyName: string | null;
  machineToken: string | null;
  assignedEmployeeId: number | null;
  assignedEmployeeName: string | null;
  allowedPayGroups: string | null;
  showAllAttendanceData: boolean;
}
export const getUsers = () => apiClient.get<UserDto[]>('/admin/users').then(r => r.data);
export const createUser = (data: object) => apiClient.post('/admin/users', data).then(r => r.data);
export const updateUser = (id: number, data: object) => apiClient.put(`/admin/users/${id}`, data);
export const deleteUser = (id: number) => apiClient.delete(`/admin/users/${id}`);

// ── User Roles ────────────────────────────────────────────────────────────────
export interface SystemPrivilegeDto { module: string; canView: boolean; canAdd: boolean; canEdit: boolean; canDelete: boolean; canApprove: boolean }
export type FieldGroup = 'identity' | 'contact' | 'personal' | 'salary' | 'bank';
export interface UserRoleDto {
  id: number;
  name: string;
  isSuperUser: boolean;
  description: string | null;
  /** 1 all, 2 own company, 3 own department, 4 direct reports, 5 self. */
  dataScope: number;
  fieldGroups: FieldGroup[];
  systemPrivileges: SystemPrivilegeDto[];
}
export const getUserRoles = () => apiClient.get<UserRoleDto[]>('/admin/user-roles').then(r => r.data);
export const createUserRole = (data: object) => apiClient.post('/admin/user-roles', data).then(r => r.data);
export const updateUserRole = (id: number, data: object) => apiClient.put(`/admin/user-roles/${id}`, data);
export const deleteUserRole = (id: number) => apiClient.delete(`/admin/user-roles/${id}`);

/** Modules of the access matrix (keys match the server's lib/access.ts). */
export const SYSTEM_MODULES: Array<{ key: string; label: string }> = [
  { key: 'dashboard', label: 'Dashboard' }, { key: 'organization', label: 'Organization' }, { key: 'employees', label: 'Employees' },
  { key: 'lifecycle', label: 'Lifecycle' }, { key: 'attendance', label: 'Attendance' }, { key: 'leave', label: 'Leave' },
  { key: 'payroll', label: 'Payroll' }, { key: 'statutory', label: 'Statutory Returns' }, { key: 'expenses', label: 'Expenses' },
  { key: 'performance', label: 'Performance' }, { key: 'training', label: 'Training' }, { key: 'analytics', label: 'Analytics' },
  { key: 'data_center', label: 'Data Center' }, { key: 'administration', label: 'Administration' }, { key: 'ai', label: 'AI Insights' },
  { key: 'self_service', label: 'Self-Service' },
];
export const DATA_SCOPES = [
  { v: 1, l: 'All employees' }, { v: 2, l: 'Own company' }, { v: 3, l: 'Own department and below' },
  { v: 4, l: 'Direct and indirect reports' }, { v: 5, l: 'Only themselves' },
];
export const FIELD_GROUPS: Array<{ key: FieldGroup; label: string; hint: string }> = [
  { key: 'identity', label: 'Identity', hint: 'NIC, passport, licence, TIN, EPF no., documents' },
  { key: 'contact', label: 'Contact', hint: 'Addresses, phones, personal email, emergency contacts' },
  { key: 'personal', label: 'Personal', hint: 'Date of birth, religion, race, marital status, dependents' },
  { key: 'salary', label: 'Salary', hint: 'Basic, wages, OT rates, tax and EPF/ETF settings' },
  { key: 'bank', label: 'Bank', hint: 'Bank accounts' },
];

// ── Login Time Policies ───────────────────────────────────────────────────────
export interface LoginTimePolicyEntryDto {
  id: number; dayType: string; wholeDay: boolean;
  startHour: number | null; startMinute: number | null;
  endHour: number | null; endMinute: number | null;
}
export interface LoginTimePolicyDto {
  id: number;
  name: string;
  entries: LoginTimePolicyEntryDto[];
}
export const DAY_TYPES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Weekday', 'Weekend'] as const;
export const getLoginTimePolicies = () => apiClient.get<LoginTimePolicyDto[]>('/admin/login-time-policies').then(r => r.data);
export const createLoginTimePolicy = (data: object) => apiClient.post('/admin/login-time-policies', data).then(r => r.data);
export const updateLoginTimePolicy = (id: number, data: object) => apiClient.put(`/admin/login-time-policies/${id}`, data);
export const deleteLoginTimePolicy = (id: number) => apiClient.delete(`/admin/login-time-policies/${id}`);

// ── Evaluation Scripts ────────────────────────────────────────────────────────
export interface EvaluationScriptDto { id: number; name: string; scriptType: string; scriptContent: string | null }
export const SCRIPT_TYPES = ['OT', 'No Pay', 'Advance', 'Loan', 'Tax'] as const;
export const getEvaluationScripts = () => apiClient.get<EvaluationScriptDto[]>('/admin/evaluation-scripts').then(r => r.data);
export const createEvaluationScript = (data: object) => apiClient.post('/admin/evaluation-scripts', data).then(r => r.data);
export const updateEvaluationScript = (id: number, data: object) => apiClient.put(`/admin/evaluation-scripts/${id}`, data);
export const deleteEvaluationScript = (id: number) => apiClient.delete(`/admin/evaluation-scripts/${id}`);

// ── Failed Time Logs ──────────────────────────────────────────────────────────
export interface FailedTimeLogDto {
  id: number; dateTime: string; machineNumber: string | null; enrollNumber: string | null;
  verifyMode: string | null; dutyMode: string | null; deviceSerial: string | null;
  errorMessage: string | null; enteredDate: string | null;
}
export const getFailedTimeLogs = (startDate?: string, endDate?: string) =>
  apiClient.get<FailedTimeLogDto[]>('/admin/failed-time-logs', { params: { startDate, endDate } }).then(r => r.data);
export const reprocessFailedTimeLogs = (ids?: number[]) =>
  apiClient.post('/admin/failed-time-logs/reprocess', { ids }).then(r => r.data);
