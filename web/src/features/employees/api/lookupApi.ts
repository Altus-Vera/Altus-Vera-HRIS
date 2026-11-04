import { apiClient } from '@/services/api/client';

export interface LookupDto { id: number; name: string; }
export interface LookupWithCodeDto { id: number; name: string; code: string; }
export interface GradeDto { id: number; name: string; rankingOrder: number; }
export interface JobTaskDto { id: number; name: string; shortCode?: string; }
export interface OccupationalGradeDto { id: number; code: string; name: string; }
export interface BenefitTypeDto { id: number; code: string; name: string; isActive: boolean; }
export interface RecreationalActivityDto { id: number; name: string; categoryId?: number; categoryName?: string; }
export interface QualificationMasterDto { id: number; name: string; qualificationTypeId?: number; qualificationTypeName?: string; }
export interface DepartmentDto { id: number; name: string; orgUnitId?: number; orgUnitName?: string; parentDepartmentId?: number; }

const base = '/api/v1/lookups';

// ── Generic simple lookup (name only) ─────────────────────────────────────────
export const lookupApi = {
  getList: (endpoint: string) => apiClient.get<LookupDto[]>(`${base}/${endpoint}`).then(r => r.data),
  create: (endpoint: string, name: string) => apiClient.post<number>(`${base}/${endpoint}`, { name }).then(r => r.data),
  update: (endpoint: string, id: number, name: string) => apiClient.put(`${base}/${endpoint}/${id}`, { name }),
  remove: (endpoint: string, id: number) => apiClient.delete(`${base}/${endpoint}/${id}`),
};

// ── Currencies ────────────────────────────────────────────────────────────────
export const currencyApi = {
  getAll: () => apiClient.get<LookupWithCodeDto[]>(`${base}/currencies`).then(r => r.data),
  create: (name: string, code: string) => apiClient.post<number>(`${base}/currencies`, { name, code }).then(r => r.data),
  update: (id: number, name: string, code: string) => apiClient.put(`${base}/currencies/${id}`, { name, code }),
  remove: (id: number) => apiClient.delete(`${base}/currencies/${id}`),
};

// ── Job Tasks ─────────────────────────────────────────────────────────────────
export const jobTaskApi = {
  getAll: () => apiClient.get<JobTaskDto[]>(`${base}/job-tasks`).then(r => r.data),
  create: (name: string, shortCode?: string) => apiClient.post<number>(`${base}/job-tasks`, { name, shortCode }).then(r => r.data),
  update: (id: number, name: string, shortCode?: string) => apiClient.put(`${base}/job-tasks/${id}`, { name, shortCode }),
  remove: (id: number) => apiClient.delete(`${base}/job-tasks/${id}`),
};

// ── Grades ────────────────────────────────────────────────────────────────────
export const gradeApi = {
  getAll: () => apiClient.get<GradeDto[]>(`${base}/grades`).then(r => r.data),
  create: (name: string, rankingOrder: number) => apiClient.post<number>(`${base}/grades`, { name, rankingOrder }).then(r => r.data),
  update: (id: number, name: string, rankingOrder: number) => apiClient.put(`${base}/grades/${id}`, { name, rankingOrder }),
  remove: (id: number) => apiClient.delete(`${base}/grades/${id}`),
};

// ── Occupational Grade Descriptions ───────────────────────────────────────────
export const occupationalGradeApi = {
  getAll: () => apiClient.get<OccupationalGradeDto[]>(`${base}/occupational-grade-descriptions`).then(r => r.data),
  create: (code: string, name: string) => apiClient.post<number>(`${base}/occupational-grade-descriptions`, { code, name }).then(r => r.data),
  update: (id: number, code: string, name: string) => apiClient.put(`${base}/occupational-grade-descriptions/${id}`, { code, name }),
  remove: (id: number) => apiClient.delete(`${base}/occupational-grade-descriptions/${id}`),
};

// ── Benefit Types ─────────────────────────────────────────────────────────────
export const benefitTypeApi = {
  getAll: () => apiClient.get<BenefitTypeDto[]>(`${base}/benefit-types`).then(r => r.data),
  create: (code: string, name: string, isActive: boolean) => apiClient.post<number>(`${base}/benefit-types`, { code, name, isActive }).then(r => r.data),
  update: (id: number, code: string, name: string, isActive: boolean) => apiClient.put(`${base}/benefit-types/${id}`, { code, name, isActive }),
  remove: (id: number) => apiClient.delete(`${base}/benefit-types/${id}`),
};

// ── Recreational Activities ───────────────────────────────────────────────────
export const recreationalActivityApi = {
  getAll: () => apiClient.get<RecreationalActivityDto[]>(`${base}/recreational-activities`).then(r => r.data),
  create: (name: string, categoryId?: number) => apiClient.post<number>(`${base}/recreational-activities`, { name, categoryId }).then(r => r.data),
  update: (id: number, name: string, categoryId?: number) => apiClient.put(`${base}/recreational-activities/${id}`, { name, categoryId }),
  remove: (id: number) => apiClient.delete(`${base}/recreational-activities/${id}`),
};

// ── Qualifications Master ─────────────────────────────────────────────────────
export const qualificationMasterApi = {
  getAll: () => apiClient.get<QualificationMasterDto[]>(`${base}/qualifications-master`).then(r => r.data),
  create: (name: string, qualificationTypeId?: number) => apiClient.post<number>(`${base}/qualifications-master`, { name, qualificationTypeId }).then(r => r.data),
  update: (id: number, name: string, qualificationTypeId?: number) => apiClient.put(`${base}/qualifications-master/${id}`, { name, qualificationTypeId }),
  remove: (id: number) => apiClient.delete(`${base}/qualifications-master/${id}`),
};

// ── Departments ───────────────────────────────────────────────────────────────
export const departmentApi = {
  getAll: () => apiClient.get<DepartmentDto[]>(`${base}/departments`).then(r => r.data),
  create: (name: string, orgUnitId?: number, parentDepartmentId?: number) => apiClient.post<number>(`${base}/departments`, { name, orgUnitId, parentDepartmentId }).then(r => r.data),
  update: (id: number, name: string, orgUnitId?: number, parentDepartmentId?: number) => apiClient.put(`${base}/departments/${id}`, { name, orgUnitId, parentDepartmentId }),
  remove: (id: number) => apiClient.delete(`${base}/departments/${id}`),
};
