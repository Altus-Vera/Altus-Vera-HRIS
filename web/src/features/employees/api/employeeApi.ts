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
  cardNo?: string | null
  allowWebAccess: boolean
  username?: string | null
}

export interface CreateDesignationRequest {
  title: string
  code: string
  description?: string | null
  orgUnitId: number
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
}
