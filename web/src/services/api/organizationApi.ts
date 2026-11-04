import { apiClient } from './client'

const BASE = '/organization'

// ── Types ────────────────────────────────────────────────────────────────────
export interface OrgUnit {
  id: number; name: string; abbreviation: string
  orgUnitLevelId?: number; levelName?: string
  locationId?: number; locationName?: string
  parentOrgUnitId?: number; parentName?: string
  address?: string; phoneNo?: string; faxNo?: string; email?: string
  isActive: boolean; isCompany: boolean; path: string
}

export interface OrgUnitTreeNode {
  id: number; name: string; abbreviation: string
  levelName?: string; isActive: boolean
  children: OrgUnitTreeNode[]
}

export interface Country { id: number; name: string }
export interface Location { id: number; name: string; countryId: number; countryName: string }
export interface OrgUnitLevel { id: number; name: string; levelId: number }
export interface CostCenter {
  id: number; code: string; name: string
  description?: string; orgUnitId?: number; orgUnitName?: string
}

// ── Org Units ─────────────────────────────────────────────────────────────────
export const orgUnitApi = {
  getAll: () => apiClient.get<OrgUnit[]>(`${BASE}/org-units`).then(r => r.data),
  getTree: () => apiClient.get<OrgUnitTreeNode[]>(`${BASE}/org-units/tree`).then(r => r.data),
  create: (data: Omit<OrgUnit, 'id' | 'levelName' | 'locationName' | 'parentName' | 'path'>) =>
    apiClient.post<number>(`${BASE}/org-units`, data).then(r => r.data),
  update: (id: number, data: Omit<OrgUnit, 'id' | 'levelName' | 'locationName' | 'parentName' | 'path'>) =>
    apiClient.put(`${BASE}/org-units/${id}`, { id, ...data }),
  delete: (id: number) => apiClient.delete(`${BASE}/org-units/${id}`),
}

// ── Cost Centers ──────────────────────────────────────────────────────────────
export const costCenterApi = {
  getAll: () => apiClient.get<CostCenter[]>(`${BASE}/cost-centers`).then(r => r.data),
  create: (data: Omit<CostCenter, 'id' | 'orgUnitName'>) =>
    apiClient.post<number>(`${BASE}/cost-centers`, data).then(r => r.data),
  update: (id: number, data: Omit<CostCenter, 'id' | 'orgUnitName'>) =>
    apiClient.put(`${BASE}/cost-centers/${id}`, { id, ...data }),
  delete: (id: number) => apiClient.delete(`${BASE}/cost-centers/${id}`),
}

// ── Countries ─────────────────────────────────────────────────────────────────
export const countryApi = {
  getAll: () => apiClient.get<Country[]>(`${BASE}/countries`).then(r => r.data),
  create: (name: string) => apiClient.post<number>(`${BASE}/countries`, { name }).then(r => r.data),
  update: (id: number, name: string) => apiClient.put(`${BASE}/countries/${id}`, { id, name }),
  delete: (id: number) => apiClient.delete(`${BASE}/countries/${id}`),
}

// ── Locations ─────────────────────────────────────────────────────────────────
export const locationApi = {
  getAll: () => apiClient.get<Location[]>(`${BASE}/locations`).then(r => r.data),
  create: (name: string, countryId: number) =>
    apiClient.post<number>(`${BASE}/locations`, { name, countryId }).then(r => r.data),
  update: (id: number, name: string, countryId: number) =>
    apiClient.put(`${BASE}/locations/${id}`, { id, name, countryId }),
  delete: (id: number) => apiClient.delete(`${BASE}/locations/${id}`),
}

// ── Levels ────────────────────────────────────────────────────────────────────
export const levelApi = {
  getAll: () => apiClient.get<OrgUnitLevel[]>(`${BASE}/levels`).then(r => r.data),
  create: (name: string, levelId: number) =>
    apiClient.post<number>(`${BASE}/levels`, { name, levelId }).then(r => r.data),
  update: (id: number, name: string, levelId: number) =>
    apiClient.put(`${BASE}/levels/${id}`, { id, name, levelId }),
  delete: (id: number) => apiClient.delete(`${BASE}/levels/${id}`),
}
