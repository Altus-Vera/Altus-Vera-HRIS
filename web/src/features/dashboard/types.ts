export interface DashboardSummary {
  totalEmployees: number
  activeEmployees: number
  onProbation: number
  resigned: number
  newThisMonth: number
  genderBreakdown: GenderCount[]
  departmentBreakdown: DeptEmployeeCount[]
  recentJoiners: RecentEmployee[]
}

export interface GenderCount {
  gender: string
  count: number
}

export interface DeptEmployeeCount {
  department: string
  total: number
  male: number
  female: number
}

export interface RecentEmployee {
  id: number
  fullName: string
  salutation: string
  workEmail: string
  joinedDate: string
  department: string
}
