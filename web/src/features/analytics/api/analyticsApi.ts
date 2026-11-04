import { apiClient } from '@/services/api/client';

// ── Reports (Tree) ────────────────────────────────────────────────────────────
export interface ReportItemDto {
  id: number;
  name: string;
  type: 'folder' | 'report';
  children?: ReportItemDto[];
  url?: string | null;
}
export const getReportTree = () =>
  apiClient.get<ReportItemDto[]>('/analytics/reports/tree').then(r => r.data);

// ── BI Reports ────────────────────────────────────────────────────────────────
export interface BiReportDto { id: number; name: string; url?: string | null }
export const getBiReports = () =>
  apiClient.get<BiReportDto[]>('/analytics/bi-reports').then(r => r.data);

// ── BI Dashboards ─────────────────────────────────────────────────────────────
export interface BiDashboardDto { id: number; name: string; url?: string | null }
export const getBiDashboards = () =>
  apiClient.get<BiDashboardDto[]>('/analytics/bi-dashboards').then(r => r.data);
