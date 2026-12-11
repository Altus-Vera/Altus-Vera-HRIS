import { apiClient } from '@/services/api/client';

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface LifecycleReasonDto {
  id: number;
  name: string;
}

export interface LifecycleApplicationTypeDto {
  id: number;
  name: string;
}

export interface LifecycleApplicationTypeFieldDto {
  id: number;
  fieldName: string;
  isMandatory: boolean;
}

export interface LifecycleApplicationTypeReasonDto {
  id: number;
  reasonId: number;
  reasonName: string;
}

export interface LifecycleApplicationTypeDetailDto extends LifecycleApplicationTypeDto {
  fields: LifecycleApplicationTypeFieldDto[];
  reasons: LifecycleApplicationTypeReasonDto[];
}

export interface LifecycleApplicationListDto {
  id: number;
  employeeId: number;
  employeeName: string;
  typeId: number;
  typeName: string;
  reasonId: number;
  reasonName: string;
  date: string;
  effectiveDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface LifecycleApplicationChangeDto {
  id: number;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface LifecycleApplicationDetailDto extends LifecycleApplicationListDto {
  notes: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  changes: LifecycleApplicationChangeDto[];
}

// ── Reasons ───────────────────────────────────────────────────────────────────

export const getLifecycleReasons = () =>
  apiClient.get<LifecycleReasonDto[]>('/lifecycle/reasons').then(r => r.data);

export const createLifecycleReason = (name: string) =>
  apiClient.post<number>('/lifecycle/reasons', { name }).then(r => r.data);

export const updateLifecycleReason = (id: number, name: string) =>
  apiClient.put(`/lifecycle/reasons/${id}`, { name });

export const deleteLifecycleReason = (id: number) =>
  apiClient.delete(`/lifecycle/reasons/${id}`);

// ── Application Types ─────────────────────────────────────────────────────────

export const getLifecycleApplicationTypes = () =>
  apiClient.get<LifecycleApplicationTypeDto[]>('/lifecycle/application-types').then(r => r.data);

export const getLifecycleApplicationTypeById = (id: number) =>
  apiClient.get<LifecycleApplicationTypeDetailDto>(`/lifecycle/application-types/${id}`).then(r => r.data);

export const createLifecycleApplicationType = (name: string) =>
  apiClient.post<number>('/lifecycle/application-types', { name }).then(r => r.data);

export const updateLifecycleApplicationType = (id: number, name: string) =>
  apiClient.put(`/lifecycle/application-types/${id}`, { name });

export const deleteLifecycleApplicationType = (id: number) =>
  apiClient.delete(`/lifecycle/application-types/${id}`);

// Type Fields
export const addLifecycleTypeField = (typeId: number, fieldName: string, isMandatory: boolean) =>
  apiClient.post<number>(`/lifecycle/application-types/${typeId}/fields`, { fieldName, isMandatory }).then(r => r.data);

export const updateLifecycleTypeField = (typeId: number, id: number, fieldName: string, isMandatory: boolean) =>
  apiClient.put(`/lifecycle/application-types/${typeId}/fields/${id}`, { fieldName, isMandatory });

export const deleteLifecycleTypeField = (typeId: number, id: number) =>
  apiClient.delete(`/lifecycle/application-types/${typeId}/fields/${id}`);

// Type Reasons
export const addLifecycleTypeReason = (typeId: number, reasonId: number) =>
  apiClient.post<number>(`/lifecycle/application-types/${typeId}/reasons`, { reasonId }).then(r => r.data);

export const deleteLifecycleTypeReason = (typeId: number, id: number) =>
  apiClient.delete(`/lifecycle/application-types/${typeId}/reasons/${id}`);

// ── Applications ──────────────────────────────────────────────────────────────

export const getLifecycleApplications = (status?: string) =>
  apiClient.get<LifecycleApplicationListDto[]>('/lifecycle/applications', { params: status ? { status } : undefined }).then(r => r.data);

export const getLifecycleApplicationById = (id: number) =>
  apiClient.get<LifecycleApplicationDetailDto>(`/lifecycle/applications/${id}`).then(r => r.data);

export const createLifecycleApplication = (data: {
  employeeId: number; typeId: number; reasonId: number;
  date: string; effectiveDate: string; notes?: string;
  changes?: { fieldName: string; newValue: string }[];
}) => apiClient.post<number>('/lifecycle/applications', data).then(r => r.data);

/** Employee fields a lifecycle application can change. */
export const getLifecycleChangeFields = () =>
  apiClient.get<{ key: string; label: string }[]>('/lifecycle/change-fields').then(r => r.data);

export const updateLifecycleApplication = (id: number, data: {
  typeId: number; reasonId: number;
  date: string; effectiveDate: string; notes?: string;
  changes?: { fieldName: string; newValue: string }[];
}) => apiClient.put(`/lifecycle/applications/${id}`, data);

export const deleteLifecycleApplication = (id: number) =>
  apiClient.delete(`/lifecycle/applications/${id}`);

export const approveLifecycleApplication = (id: number, approvedBy: string) =>
  apiClient.post(`/lifecycle/applications/${id}/approve`, { approvedBy });

export const rejectLifecycleApplication = (id: number, rejectionReason: string) =>
  apiClient.post(`/lifecycle/applications/${id}/reject`, { rejectionReason });
