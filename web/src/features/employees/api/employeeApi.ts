import { apiClient } from '@/services/api/client'

// ── DTOs ─────────────────────────────────────────────────────────────────────

export interface EmployeeListDto {
  id: number
  staffNo: number
  epfNo: string | null
  nameWithInitials: string
  fullName: string
  designationTitle: string | null
  orgUnitName: string | null
  departmentName: string | null
  isActive: boolean
}

export interface EmployeeDto {
  id: number
  staffNo: number
  epfNo: string | null
  isActive: boolean
  fullName: string
  nameWithInitials: string
  callingTitle: string
  callingName: string
  maidenName: string | null
  otherName: string | null
  profilePhotoPath: string | null
  dateOfBirth: string
  gender: string
  nicNo: string | null
  nicIssuedDate: string | null
  bloodGroup: string | null
  nationalityId: number | null
  nationalityName: string | null
  race: string | null
  religion: string | null
  maritalStatus: string
  marriedDate: string | null
  livingAddress: string | null
  permanentAddress: string | null
  mobilePhone: string | null
  homePhone: string | null
  officePhone: string | null
  officeExtNo: string | null
  workEmail: string
  personalEmail: string | null
  passportNo: string | null
  passportIssuedDate: string | null
  passportExpiryDate: string | null
  drivingLicenseNo: string | null
  drivingLicenseIssuedDate: string | null
  drivingLicenseExpiryDate: string | null
  tinNo: string | null
  tinIssuedDate: string | null
  joinedDate: string
  gradeId: number | null
  gradeCode: string | null
  designationId: number | null
  designationTitle: string | null
  basis: string
  permanentDate: string | null
  contractExpDate: string | null
  probationStatus: string
  probationExpDate: string | null
  probationConfirmedDate: string | null
  orgUnitId: number
  orgUnitName: string | null
  category: string | null
  staffCategory: string
  departmentId: number | null
  departmentName: string | null
  subDepartmentId: number | null
  supervisorId: number | null
  supervisorName: string | null
  costCenterId: number | null
  costCenterName: string | null
  shiftType: string
  shiftScheduleId: number | null
  punchMode: string
  isResigned: boolean
  resignedDate: string | null
  status: string
  salaryGradeId: number | null
  salaryMethod: string
  paymentMethod: string
  payOT: boolean
  payEarlyOT: boolean
  holidayOT: boolean
  otMethod: string
  customOTRate: boolean
  otRate1: number | null
  otRate2: number | null
  otRate3: number | null
  deductLate: boolean
  deductNoPay: boolean
  flexiHours: boolean
  payAsDailyWage: boolean
  dailyWage: number | null
  payGroupId: number | null
  basicSalary: number
  taxTableId: number | null
  taxTableName: string | null
  memberStatusDescriptionId: number | null
  memberStatusDescriptionName: string | null
  occupationalGradeDescriptionId: number | null
  occupationalGradeDescriptionName: string | null
  epf: boolean
  etf: boolean
  payee: boolean
  cardNo: string | null
  allowWebAccess: boolean
  username: string | null
}

export interface DesignationDto {
  id: number
  title: string
  code: string
  description: string | null
  orgUnitId: number
  orgUnitName: string | null
}

export interface CreateEmployeeRequest {
  staffNo: number
  fullName: string
  nameWithInitials: string
  callingTitle: string
  callingName: string
  dateOfBirth: string
  gender: string
  workEmail: string
  joinedDate: string
  orgUnitId: number
  basis: string
}

export interface UpdateEmployeeRequest {
  id: number
  epfNo?: string | null
  isActive: boolean
  fullName: string
  nameWithInitials: string
  callingTitle: string
  callingName: string
  maidenName?: string | null
  otherName?: string | null
  dateOfBirth: string
  gender: string
  nicNo?: string | null
  nicIssuedDate?: string | null
  bloodGroup?: string | null
  nationalityId?: number | null
  race?: string | null
  religion?: string | null
  maritalStatus: string
  marriedDate?: string | null
  livingAddress?: string | null
  permanentAddress?: string | null
  mobilePhone?: string | null
  homePhone?: string | null
  officePhone?: string | null
  officeExtNo?: string | null
  workEmail: string
  personalEmail?: string | null
  passportNo?: string | null
  passportIssuedDate?: string | null
  passportExpiryDate?: string | null
  drivingLicenseNo?: string | null
  drivingLicenseIssuedDate?: string | null
  drivingLicenseExpiryDate?: string | null
  tinNo?: string | null
  tinIssuedDate?: string | null
  joinedDate: string
  gradeId?: number | null
  designationId?: number | null
  basis: string
  permanentDate?: string | null
  contractExpDate?: string | null
  probationStatus: string
  probationExpDate?: string | null
  probationConfirmedDate?: string | null
  orgUnitId: number
  category?: string | null
  staffCategory: string
  departmentId?: number | null
  subDepartmentId?: number | null
  supervisorId?: number | null
  costCenterId?: number | null
  shiftType: string
  shiftScheduleId?: number | null
  punchMode: string
  isResigned: boolean
  resignedDate?: string | null
  status: string
  salaryGradeId?: number | null
  salaryMethod: string
  paymentMethod: string
  payOT: boolean
  payEarlyOT: boolean
  holidayOT: boolean
  otMethod: string
  customOTRate: boolean
  otRate1?: number | null
  otRate2?: number | null
  otRate3?: number | null
  deductLate: boolean
  deductNoPay: boolean
  flexiHours: boolean
  payAsDailyWage: boolean
  dailyWage?: number | null
  payGroupId?: number | null
  basicSalary: number
  taxTableId?: number | null
  memberStatusDescriptionId?: number | null
  occupationalGradeDescriptionId?: number | null
  epf: boolean
  etf: boolean
  payee: boolean
  cardNo?: string | null
  allowWebAccess: boolean
  username?: string | null
}

// ── Sub-table DTOs ────────────────────────────────────────────────────────────

export interface DependentDto {
  id: number
  name: string
  relationship: string
  dateOfBirth: string | null
  telephone: string | null
}

export interface EmergencyContactDto {
  id: number
  name: string
  relationship: string
  mobileNo: string | null
  homeTelNo: string | null
  priorityOrder: number
}

export interface BankAccountDto {
  id: number
  bank: string
  branch: string
  accountNo: string
  accountType: string
  isActive: boolean
}

export interface QualificationDto {
  id: number
  type: string
  qualification: string
  year: number | null
}

export interface ExperienceDto {
  id: number
  type: string
  company: string
  designation: string
  startDate: string | null
  endDate: string | null
}

export interface ExpertiseDto {
  id: number
  domain: string
  area: string
  description: string | null
}

export interface MembershipDto {
  id: number
  type: string
  institute: string
  title: string
}

export interface AssetDto {
  id: number
  type: string
  status: string
  issuedDate: string | null
  returnedDate: string | null
}

export interface AttachmentDto {
  id: number
  name: string
  filePath: string
  description: string | null
}

export interface MiscDto {
  id: number
  activity: string
  remarks: string | null
}

export interface AttachmentDto {
  id: number
  name: string
  filePath: string
  description: string | null
}

export interface CreateDesignationRequest {
  title: string
  code: string
  description?: string | null
  orgUnitId: number | null
}

export interface UpdateDesignationRequest extends CreateDesignationRequest {
  id: number
}

export interface EmployeeFilters {
  search?: string
  departmentId?: number
  subDepartmentId?: number
  orgUnitId?: number
  designationId?: number
  isActive?: boolean
}

// ── API ───────────────────────────────────────────────────────────────────────

export const employeeApi = {
  getAll: (filters?: EmployeeFilters) => {
    const params = new URLSearchParams()
    if (filters?.search)          params.set('search', filters.search)
    if (filters?.departmentId)    params.set('departmentId', String(filters.departmentId))
    if (filters?.subDepartmentId) params.set('subDepartmentId', String(filters.subDepartmentId))
    if (filters?.orgUnitId)       params.set('orgUnitId', String(filters.orgUnitId))
    if (filters?.designationId)   params.set('designationId', String(filters.designationId))
    if (filters?.isActive !== undefined) params.set('isActive', String(filters.isActive))
    const qs = params.toString()
    return apiClient.get<EmployeeListDto[]>(`/employees${qs ? `?${qs}` : ''}`).then(r => r.data)
  },

  getById: (id: number) =>
    apiClient.get<EmployeeDto>(`/employees/${id}`).then(r => r.data),

  create: (data: CreateEmployeeRequest) =>
    apiClient.post<number>('/employees', data).then(r => r.data),

  update: (id: number, data: UpdateEmployeeRequest) =>
    apiClient.put(`/employees/${id}`, data),

  delete: (id: number) =>
    apiClient.delete(`/employees/${id}`),

  getDesignations: () =>
    apiClient.get<DesignationDto[]>('/employees/designations').then(r => r.data),

  createDesignation: (data: CreateDesignationRequest) =>
    apiClient.post<number>('/employees/designations', data).then(r => r.data),

  updateDesignation: (id: number, data: UpdateDesignationRequest) =>
    apiClient.put(`/employees/designations/${id}`, data),

  deleteDesignation: (id: number) =>
    apiClient.delete(`/employees/designations/${id}`),

  // Sub-tables
  getDependents: (empId: number) => apiClient.get<DependentDto[]>(`/employees/${empId}/dependents`).then(r => r.data),
  addDependent: (empId: number, data: Omit<DependentDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/dependents`, { employeeId: empId, ...data }).then(r => r.data),
  updateDependent: (empId: number, subId: number, data: Omit<DependentDto, 'id'>) => apiClient.put(`/employees/${empId}/dependents/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteDependent: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/dependents/${subId}`),

  getEmergencyContacts: (empId: number) => apiClient.get<EmergencyContactDto[]>(`/employees/${empId}/emergency-contacts`).then(r => r.data),
  addEmergencyContact: (empId: number, data: Omit<EmergencyContactDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/emergency-contacts`, { employeeId: empId, ...data }).then(r => r.data),
  updateEmergencyContact: (empId: number, subId: number, data: Omit<EmergencyContactDto, 'id'>) => apiClient.put(`/employees/${empId}/emergency-contacts/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteEmergencyContact: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/emergency-contacts/${subId}`),

  getBankAccounts: (empId: number) => apiClient.get<BankAccountDto[]>(`/employees/${empId}/bank-accounts`).then(r => r.data),
  addBankAccount: (empId: number, data: Omit<BankAccountDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/bank-accounts`, { employeeId: empId, ...data }).then(r => r.data),
  updateBankAccount: (empId: number, subId: number, data: Omit<BankAccountDto, 'id'>) => apiClient.put(`/employees/${empId}/bank-accounts/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteBankAccount: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/bank-accounts/${subId}`),

  getQualifications: (empId: number) => apiClient.get<QualificationDto[]>(`/employees/${empId}/qualifications`).then(r => r.data),
  addQualification: (empId: number, data: Omit<QualificationDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/qualifications`, { employeeId: empId, ...data }).then(r => r.data),
  updateQualification: (empId: number, subId: number, data: Omit<QualificationDto, 'id'>) => apiClient.put(`/employees/${empId}/qualifications/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteQualification: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/qualifications/${subId}`),

  getExperiences: (empId: number) => apiClient.get<ExperienceDto[]>(`/employees/${empId}/experiences`).then(r => r.data),
  addExperience: (empId: number, data: Omit<ExperienceDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/experiences`, { employeeId: empId, ...data }).then(r => r.data),
  updateExperience: (empId: number, subId: number, data: Omit<ExperienceDto, 'id'>) => apiClient.put(`/employees/${empId}/experiences/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteExperience: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/experiences/${subId}`),

  getExpertise: (empId: number) => apiClient.get<ExpertiseDto[]>(`/employees/${empId}/expertise`).then(r => r.data),
  addExpertise: (empId: number, data: Omit<ExpertiseDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/expertise`, { employeeId: empId, ...data }).then(r => r.data),
  updateExpertise: (empId: number, subId: number, data: Omit<ExpertiseDto, 'id'>) => apiClient.put(`/employees/${empId}/expertise/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteExpertise: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/expertise/${subId}`),

  getMemberships: (empId: number) => apiClient.get<MembershipDto[]>(`/employees/${empId}/memberships`).then(r => r.data),
  addMembership: (empId: number, data: Omit<MembershipDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/memberships`, { employeeId: empId, ...data }).then(r => r.data),
  updateMembership: (empId: number, subId: number, data: Omit<MembershipDto, 'id'>) => apiClient.put(`/employees/${empId}/memberships/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteMembership: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/memberships/${subId}`),

  getAssets: (empId: number) => apiClient.get<AssetDto[]>(`/employees/${empId}/assets`).then(r => r.data),
  addAsset: (empId: number, data: Omit<AssetDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/assets`, { employeeId: empId, ...data }).then(r => r.data),
  updateAsset: (empId: number, subId: number, data: Omit<AssetDto, 'id'>) => apiClient.put(`/employees/${empId}/assets/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteAsset: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/assets/${subId}`),

  getMiscActivities: (empId: number) => apiClient.get<MiscDto[]>(`/employees/${empId}/misc-activities`).then(r => r.data),
  addMisc: (empId: number, data: Omit<MiscDto, 'id'>) => apiClient.post<number>(`/employees/${empId}/misc-activities`, { employeeId: empId, ...data }).then(r => r.data),
  updateMisc: (empId: number, subId: number, data: Omit<MiscDto, 'id'>) => apiClient.put(`/employees/${empId}/misc-activities/${subId}`, { id: subId, employeeId: empId, ...data }),
  deleteMisc: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/misc-activities/${subId}`),

  /** Downloads an attachment with the session token (files under /uploads require sign-in). */
  downloadAttachment: async (filePath: string, fileName: string) => {
    const res = await apiClient.get<Blob>(filePath, { baseURL: '', responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  },
  getAttachments: (empId: number) => apiClient.get<AttachmentDto[]>(`/employees/${empId}/attachments`).then(r => r.data),
  uploadAttachment: (empId: number, file: File, description?: string) => {
    const fd = new FormData()
    fd.append('file', file)
    if (description) fd.append('description', description)
    return apiClient.post<number>(`/employees/${empId}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data)
  },
  updateAttachment: (empId: number, subId: number, name: string, description: string | null) =>
    apiClient.put(`/employees/${empId}/attachments/${subId}`, { id: subId, employeeId: empId, name, description }),
  deleteAttachment: (empId: number, subId: number) => apiClient.delete(`/employees/${empId}/attachments/${subId}`),
}
