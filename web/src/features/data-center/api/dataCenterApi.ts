import { apiClient } from '@/services/api/client';

export interface ImportResult {
  imported: number;
  updated?: number;
  skipped: number;
  total: number;
}

// ── Import ─────────────────────────────────────────────────────────────────

function uploadFile(endpoint: string, file: File): Promise<ImportResult> {
  const form = new FormData();
  form.append('file', file);
  return apiClient.post<ImportResult>(endpoint, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data);
}

export const importTimeLogs          = (file: File) => uploadFile('/data-center/import/time-logs',          file);
export const importLeaveBalances     = (file: File) => uploadFile('/data-center/import/leave-balances',     file);
export const importEmployees         = (file: File) => uploadFile('/data-center/import/employees',          file);
export const importBankAccounts      = (file: File) => uploadFile('/data-center/import/bank-accounts',      file);
export const importDependents        = (file: File) => uploadFile('/data-center/import/dependents',         file);
export const importEmergencyContacts = (file: File) => uploadFile('/data-center/import/emergency-contacts', file);
export const importQualifications    = (file: File) => uploadFile('/data-center/import/qualifications',     file);
export const importExperiences       = (file: File) => uploadFile('/data-center/import/experiences',        file);
export const importExpertise         = (file: File) => uploadFile('/data-center/import/expertise',          file);
export const importMemberships       = (file: File) => uploadFile('/data-center/import/memberships',        file);
export const importAssets            = (file: File) => uploadFile('/data-center/import/assets',             file);
export const importMiscActivities    = (file: File) => uploadFile('/data-center/import/misc-activities',    file);
export const importLeaves            = (file: File) => uploadFile('/data-center/import/leaves',             file);
export const importEmployeeHolidays  = (file: File) => uploadFile('/data-center/import/employee-holidays',  file);

// ── Export (authenticated blob download) ───────────────────────────────────

function buildPath(path: string, params: Record<string, string | number | undefined>): string {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `/data-center/export${path}${qs ? `?${qs}` : ''}`;
}

export async function downloadExport(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<void> {
  const url = buildPath(path, params);
  const response = await apiClient.get(url, { responseType: 'blob' });

  // Extract filename from Content-Disposition or fall back to path
  const disposition: string = response.headers['content-disposition'] ?? '';
  const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
  const filename = match ? match[1].replace(/['"]/g, '') : `export_${Date.now()}.xlsx`;

  const href = URL.createObjectURL(response.data as Blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(href);
}

export const exportEmployees      = ()                                   => downloadExport('/employees');
export const exportTimeLogs       = (startDate?: string, endDate?: string, staffNo?: string) =>
  downloadExport('/time-logs', { startDate, endDate, staffNo });
export const exportAttendance     = (startDate?: string, endDate?: string, staffNo?: string) =>
  downloadExport('/attendance', { startDate, endDate, staffNo });
export const exportLeaveBalances  = (year?: number)                      => downloadExport('/leave-balances', { year });
export const exportLeaveUsage     = (month?: number, year?: number)      => downloadExport('/leave-usage', { month, year });
export const exportSalaryData     = ()                                   => downloadExport('/salary-data');
export const exportPayrollSummary = (month?: number, year?: number)      => downloadExport('/payroll-summary', { month, year });

// ── Template download (also authenticated) ────────────────────────────────

export async function downloadTemplate(entity: string): Promise<void> {
  const response = await apiClient.get(`/data-center/template/${entity}`, { responseType: 'blob' });
  const disposition: string = response.headers['content-disposition'] ?? '';
  const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
  const filename = match ? match[1].replace(/['"]/g, '') : `${entity}_template.xlsx`;

  const href = URL.createObjectURL(response.data as Blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(href);
}
