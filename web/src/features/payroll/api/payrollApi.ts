import { apiClient } from '@/services/api/client'

const P = '/payroll'

// ── DTOs ─────────────────────────────────────────────────────────────────────

export interface AdvancePaymentDto {
  id: number; employeeId: number; employeeNo: string; employeeName: string;
  date: string; amount: number; deducted: number; remarks: string | null;
}

export interface ApprovedOTHourDto {
  id: number; employeeId: number; employeeNo: string; employeeName: string;
  date: string; maxOTHours: number;
}

export interface ApprovedNoPayDto {
  id: number; employeeId: number; employeeNo: string; employeeName: string;
  date: string; noPayDays: number;
}

export interface NoPayAdjustmentDto {
  id: number; employeeId: number; employeeNo: string; employeeName: string;
  year: number; month: number; numberOfDays: number; remarks: string | null;
}

export interface LoanDto {
  id: number; employeeId: number; employeeNo: string; employeeName: string;
  loanTypeId: number; loanTypeName: string;
  issuedDate: string | null; amount: number;
  noOfInstallments: number; interestRate: number; interestType: string;
  firstInstallmentYear: number; firstInstallmentMonth: number;
  notes: string | null; status: string;
}

export interface LoanInstallmentDto {
  year: number; month: number; amount: number; interest: number; paid: boolean;
}

export interface SalaryBatchDto {
  id: number; batchNo: string; processedDate: string; processedBy: string;
  year: number; month: number; company: string; department: string | null;
  subDepartment: string | null; payGroup: string | null; employee: string | null;
  status: string;
}

// Config DTOs
export interface LoanTypeDto { id: number; name: string }
export interface AllowanceDto {
  id: number; name: string; displaySequence: number;
  basis: string; type: string; evaluationMethod: string;
  deductNoPay: boolean; considerForBasic: boolean; considerForEPF: boolean;
  considerForPayee: boolean; considerForPayslip: boolean;
  attendanceAllowance: boolean; remarks: string | null;
}
export interface DeductionDto {
  id: number; name: string; basis: string; type: string;
  evaluationMethod: string; considerForPayslip: boolean; remarks: string | null;
}
export interface VariableAllowanceEntryDto {
  id: number; employeeId: number; employeeNo: string; employeeName: string;
  allowanceId: number; allowanceName: string;
  year: number; month: number; amount: number;
}
export interface VariableDeductionEntryDto {
  id: number; employeeId: number; employeeNo: string; employeeName: string;
  deductionId: number; deductionName: string;
  year: number; month: number; amount: number;
}
export interface PayGroupDto { id: number; name: string; companyId: number; companyName: string }
export interface SalaryGradeDto { id: number; name: string }
export interface BankTransferDefinitionDto {
  id: number; name: string; isActive: boolean; description: string | null;
  payrollItems: { name: string }[];
}
export interface TaxYearDto { id: number; name: string; startDate: string; endDate: string }

// ── Advance Payments ──────────────────────────────────────────────────────────
export const getAdvancePayments = (p?: { from?: string; to?: string }) =>
  apiClient.get<AdvancePaymentDto[]>(`${P}/advance-payments`, { params: p }).then(r => r.data)
export const createAdvancePayment = (d: Omit<AdvancePaymentDto, 'id' | 'employeeNo' | 'employeeName' | 'deducted'>) =>
  apiClient.post<number>(`${P}/advance-payments`, d).then(r => r.data)
export const updateAdvancePayment = (id: number, d: Partial<AdvancePaymentDto>) =>
  apiClient.put(`${P}/advance-payments/${id}`, { id, ...d })
export const deleteAdvancePayment = (id: number) =>
  apiClient.delete(`${P}/advance-payments/${id}`)

// ── Approved OT Hours ─────────────────────────────────────────────────────────
export const getApprovedOTHours = (p?: { from?: string; to?: string }) =>
  apiClient.get<ApprovedOTHourDto[]>(`${P}/approved-ot-hours`, { params: p }).then(r => r.data)
export interface GratuityDto {
  employeeId: number; employeeNo: string; employeeName: string; company: string; joinedDate: string; endDate: string
  completedYears: number; monthlySalary: number; dailyWage: number | null; eligible: boolean; reason: string | null; amount: number
}
export const getGratuity = (asOf: string, employeeId?: number) =>
  apiClient.get<GratuityDto[]>(`${P}/gratuity`, { params: { asOf, employeeId } }).then(r => r.data)

export interface OTProposalDto {
  employeeId: number; employeeNo: string; employeeName: string; date: string; inTime: string; outTime: string
  workedHours: number; otHours: number; dayType: string; alreadyApproved: boolean
}
/** OT calculated from time logs with each employee's Labour Act rules (not yet approved). */
export const getOTProposals = (p: { year: number; month: number; orgUnitId?: number }) =>
  apiClient.get<OTProposalDto[]>(`${P}/approved-ot-hours/proposals`, { params: p }).then(r => r.data)
export const approveOTProposals = (items: { employeeId: number; date: string; otHours: number }[]) =>
  apiClient.post<{ created: number }>(`${P}/approved-ot-hours/approve-proposals`, { items }).then(r => r.data)
export const createApprovedOTHour = (d: { employeeId: number; date: string; maxOTHours: number }) =>
  apiClient.post<number>(`${P}/approved-ot-hours`, d).then(r => r.data)
export const updateApprovedOTHour = (id: number, d: { employeeId: number; date: string; maxOTHours: number }) =>
  apiClient.put(`${P}/approved-ot-hours/${id}`, d)
export const deleteApprovedOTHour = (id: number) =>
  apiClient.delete(`${P}/approved-ot-hours/${id}`)

// ── Approved No Pay ───────────────────────────────────────────────────────────
export const getApprovedNoPay = (p?: { from?: string; to?: string }) =>
  apiClient.get<ApprovedNoPayDto[]>(`${P}/approved-no-pay`, { params: p }).then(r => r.data)

// ── No Pay Adjustments ────────────────────────────────────────────────────────
export const getNoPayAdjustments = (p?: { from?: string; to?: string }) =>
  apiClient.get<NoPayAdjustmentDto[]>(`${P}/no-pay-adjustments`, { params: p }).then(r => r.data)
export const createNoPayAdjustment = (d: { employeeId: number; year: number; month: number; numberOfDays: number; remarks?: string | null }) =>
  apiClient.post<number>(`${P}/no-pay-adjustments`, d).then(r => r.data)
export const updateNoPayAdjustment = (id: number, d: Partial<NoPayAdjustmentDto>) =>
  apiClient.put(`${P}/no-pay-adjustments/${id}`, { id, ...d })
export const deleteNoPayAdjustment = (id: number) =>
  apiClient.delete(`${P}/no-pay-adjustments/${id}`)

// ── Loans ─────────────────────────────────────────────────────────────────────
export const getLoans = () =>
  apiClient.get<LoanDto[]>(`${P}/loans`).then(r => r.data)
export const createLoan = (d: Omit<LoanDto, 'id' | 'employeeNo' | 'employeeName' | 'loanTypeName' | 'status'>) =>
  apiClient.post<number>(`${P}/loans`, d).then(r => r.data)
export const updateLoan = (id: number, d: Partial<LoanDto>) =>
  apiClient.put(`${P}/loans/${id}`, { id, ...d })
export const deleteLoan = (id: number) =>
  apiClient.delete(`${P}/loans/${id}`)

// ── Salary Batches ────────────────────────────────────────────────────────────
export const getSalaryBatches = (p?: { from?: string; to?: string; companyId?: number; payGroupId?: number }) =>
  apiClient.get<SalaryBatchDto[]>(`${P}/salary-batches`, { params: p }).then(r => r.data)
export const processSalaryBatch = (d: { year: number; month: number; companyId?: number; payGroupId?: number }) =>
  apiClient.post<number>(`${P}/salary-batches/process`, d).then(r => r.data)
export const approveSalaryBatch = (id: number, acknowledgeCritical = false) =>
  apiClient.post(`${P}/salary-batches/${id}/approve`, { acknowledgeCritical })
export interface PayrollAnomaly { employeeId: number; staffNo: string; name: string; severity: 'critical' | 'warning' | 'info'; code: string; message: string }
export const getBatchAnomalies = (id: number) =>
  apiClient.get<{ batchId: number; anomalies: PayrollAnomaly[]; counts: Record<'critical' | 'warning' | 'info', number> }>(`${P}/salary-batches/${id}/anomalies`).then(r => r.data)
export const freezeSalaryBatch = (id: number) =>
  apiClient.post(`${P}/salary-batches/${id}/freeze`)

// ── Bank Transfer ─────────────────────────────────────────────────────────────
export const generateBankTransferFile = (d: { year: number; month: number; transferType: string; batchIds: number[] }) =>
  apiClient.post(`${P}/bank-transfer/generate`, d, { responseType: 'blob' }).then(r => r.data)

// ── Loan Types ────────────────────────────────────────────────────────────────
export const getLoanTypes = () =>
  apiClient.get<LoanTypeDto[]>(`${P}/loan-types`).then(r => r.data)
export const createLoanType = (name: string) =>
  apiClient.post<number>(`${P}/loan-types`, { name }).then(r => r.data)
export const updateLoanType = (id: number, name: string) =>
  apiClient.put(`${P}/loan-types/${id}`, { id, name })
export const deleteLoanType = (id: number) =>
  apiClient.delete(`${P}/loan-types/${id}`)

// ── Allowances ────────────────────────────────────────────────────────────────
export const getAllowances = () =>
  apiClient.get<AllowanceDto[]>(`${P}/allowances`).then(r => r.data)
export const createAllowance = (d: Omit<AllowanceDto, 'id'>) =>
  apiClient.post<number>(`${P}/allowances`, d).then(r => r.data)
export const updateAllowance = (id: number, d: Omit<AllowanceDto, 'id'>) =>
  apiClient.put(`${P}/allowances/${id}`, { id, ...d })
export const deleteAllowance = (id: number) =>
  apiClient.delete(`${P}/allowances/${id}`)

// ── Deductions ────────────────────────────────────────────────────────────────
export const getDeductions = () =>
  apiClient.get<DeductionDto[]>(`${P}/deductions`).then(r => r.data)
export const createDeduction = (d: Omit<DeductionDto, 'id'>) =>
  apiClient.post<number>(`${P}/deductions`, d).then(r => r.data)
export const updateDeduction = (id: number, d: Omit<DeductionDto, 'id'>) =>
  apiClient.put(`${P}/deductions/${id}`, { id, ...d })
export const deleteDeduction = (id: number) =>
  apiClient.delete(`${P}/deductions/${id}`)

// ── Variable Allowance Entries ────────────────────────────────────────────────
export const getVariableAllowanceEntries = (p?: { from?: string; to?: string }) =>
  apiClient.get<VariableAllowanceEntryDto[]>(`${P}/variable-allowance-entries`, { params: p }).then(r => r.data)
export const createVariableAllowanceEntry = (d: { employeeId: number; allowanceId: number; year: number; month: number; amount: number }) =>
  apiClient.post<number>(`${P}/variable-allowance-entries`, d).then(r => r.data)
export const updateVariableAllowanceEntry = (id: number, d: { allowanceId: number; year: number; month: number; amount: number }) =>
  apiClient.put(`${P}/variable-allowance-entries/${id}`, { id, ...d })
export const deleteVariableAllowanceEntry = (id: number) =>
  apiClient.delete(`${P}/variable-allowance-entries/${id}`)

// ── Variable Deduction Entries ────────────────────────────────────────────────
export const getVariableDeductionEntries = (p?: { from?: string; to?: string }) =>
  apiClient.get<VariableDeductionEntryDto[]>(`${P}/variable-deduction-entries`, { params: p }).then(r => r.data)
export const createVariableDeductionEntry = (d: { employeeId: number; deductionId: number; year: number; month: number; amount: number }) =>
  apiClient.post<number>(`${P}/variable-deduction-entries`, d).then(r => r.data)
export const updateVariableDeductionEntry = (id: number, d: { deductionId: number; year: number; month: number; amount: number }) =>
  apiClient.put(`${P}/variable-deduction-entries/${id}`, { id, ...d })
export const deleteVariableDeductionEntry = (id: number) =>
  apiClient.delete(`${P}/variable-deduction-entries/${id}`)

// ── Pay Groups ────────────────────────────────────────────────────────────────
export const getPayGroups = () =>
  apiClient.get<PayGroupDto[]>(`${P}/pay-groups`).then(r => r.data)
export const createPayGroup = (d: { name: string; companyId: number }) =>
  apiClient.post<number>(`${P}/pay-groups`, d).then(r => r.data)
export const updatePayGroup = (id: number, d: { name: string; companyId: number }) =>
  apiClient.put(`${P}/pay-groups/${id}`, { id, ...d })
export const deletePayGroup = (id: number) =>
  apiClient.delete(`${P}/pay-groups/${id}`)

// ── Salary Grades ─────────────────────────────────────────────────────────────
export const getSalaryGrades = () =>
  apiClient.get<SalaryGradeDto[]>(`${P}/salary-grades`).then(r => r.data)
export const createSalaryGrade = (name: string) =>
  apiClient.post<number>(`${P}/salary-grades`, { name }).then(r => r.data)
export const updateSalaryGrade = (id: number, name: string) =>
  apiClient.put(`${P}/salary-grades/${id}`, { id, name })
export const deleteSalaryGrade = (id: number) =>
  apiClient.delete(`${P}/salary-grades/${id}`)

// ── Bank Transfer Definitions ─────────────────────────────────────────────────
export const getBankTransferDefinitions = () =>
  apiClient.get<BankTransferDefinitionDto[]>(`${P}/bank-transfer-definitions`).then(r => r.data)
export const createBankTransferDefinition = (d: Omit<BankTransferDefinitionDto, 'id'>) =>
  apiClient.post<number>(`${P}/bank-transfer-definitions`, d).then(r => r.data)
export const updateBankTransferDefinition = (id: number, d: Omit<BankTransferDefinitionDto, 'id'>) =>
  apiClient.put(`${P}/bank-transfer-definitions/${id}`, { id, ...d })
export const deleteBankTransferDefinition = (id: number) =>
  apiClient.delete(`${P}/bank-transfer-definitions/${id}`)

// ── Tax Years ─────────────────────────────────────────────────────────────────
export const getTaxYears = () =>
  apiClient.get<TaxYearDto[]>(`${P}/tax-years`).then(r => r.data)
export const createTaxYear = (d: Omit<TaxYearDto, 'id'>) =>
  apiClient.post<number>(`${P}/tax-years`, d).then(r => r.data)
export const updateTaxYear = (id: number, d: Omit<TaxYearDto, 'id'>) =>
  apiClient.put(`${P}/tax-years/${id}`, { id, ...d })
export const deleteTaxYear = (id: number) =>
  apiClient.delete(`${P}/tax-years/${id}`)

// ── Helpers ───────────────────────────────────────────────────────────────────
export const MONTHS = [
  { v: 1, l: 'January' }, { v: 2, l: 'February' }, { v: 3, l: 'March' },
  { v: 4, l: 'April' }, { v: 5, l: 'May' }, { v: 6, l: 'June' },
  { v: 7, l: 'July' }, { v: 8, l: 'August' }, { v: 9, l: 'September' },
  { v: 10, l: 'October' }, { v: 11, l: 'November' }, { v: 12, l: 'December' },
]
export const YEARS = Array.from({ length: 11 }, (_, i) => 2020 + i)

// ── Statutory returns ─────────────────────────────────────────────────────────
export type StatutoryKind = 'epf' | 'etf' | 'etf-r4' | 'apit'
export interface StatutoryParams { year: number; month?: number; half?: 1 | 2; companyId?: number }
export interface StatutoryReturn { lines: Array<Record<string, unknown> & { missing: string[] }>; totals: Record<string, number> }
export interface ComplianceItem { key: string; title: string; due: string; status: 'Done' | 'Due' | 'Overdue' }

export const getStatutoryReturn = (kind: StatutoryKind, p: StatutoryParams) =>
  apiClient.get<StatutoryReturn>(`${P}/statutory/${kind}`, { params: p }).then(r => r.data)
export const getComplianceCalendar = (year: number, month: number) =>
  apiClient.get<ComplianceItem[]>(`${P}/statutory/calendar`, { params: { year, month } }).then(r => r.data)
export const downloadStatutoryCsv = async (kind: StatutoryKind, p: StatutoryParams) => {
  const res = await apiClient.get<Blob>(`${P}/statutory/${kind}`, { params: { ...p, format: 'csv' }, responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = `${kind}-${p.year}${p.month ? `-${String(p.month).padStart(2, '0')}` : ''}${p.half ? `-H${p.half}` : ''}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

// ── Cost planner ──────────────────────────────────────────────────────────────
export interface CostPlanInput { increasePercent: number; increaseAmount: number; minimumBasic?: number; companyId?: number }
export interface CostPlanTotals {
  employees: number; raisedToMinimum: number; basicNow: number; basicNew: number; annualNow: number; annualNew: number
  gratuityNow: number; gratuityNew: number; annualIncrease: number; annualIncreasePercent: number
}
export interface CostPlanResult { basedOnMonths: string[]; minimumWage: number; companies: Array<CostPlanTotals & { company: string }>; total: CostPlanTotals }
export const runCostPlan = (d: CostPlanInput) => apiClient.post<CostPlanResult>(`${P}/cost-planner`, d).then(r => r.data)
