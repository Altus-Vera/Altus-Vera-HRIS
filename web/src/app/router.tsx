import { createBrowserRouter, Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { useAuthStore } from '@/store/authStore'

const LoginPage        = lazy(() => import('@/features/auth/components/LoginPage'))
const DashboardPage    = lazy(() => import('@/features/dashboard/components/DashboardPage'))
const AttritionRiskPage = lazy(() => import('@/features/ai/components/AttritionRiskPage').then(m => ({ default: m.AttritionRiskPage })))
const MyPortalPage = lazy(() => import('@/features/self-service/components/MyPortalPage').then(m => ({ default: m.MyPortalPage })))
const LetterWriterPage = lazy(() => import('@/features/ai/components/LetterWriterPage').then(m => ({ default: m.LetterWriterPage })))
const HrAssistantPage  = lazy(() => import('@/features/ai/components/HrAssistantPage').then(m => ({ default: m.HrAssistantPage })))
const PayrollLayout              = lazy(() => import('@/features/payroll/components/PayrollLayout'))
const AdvancePaymentPage         = lazy(() => import('@/features/payroll/components/AdvancePaymentPage').then(m => ({ default: m.AdvancePaymentPage })))
const ApprovedOTHoursPage        = lazy(() => import('@/features/payroll/components/ApprovedOTHoursPage').then(m => ({ default: m.ApprovedOTHoursPage })))
const ApprovedNoPayPage          = lazy(() => import('@/features/payroll/components/ApprovedNoPayPage').then(m => ({ default: m.ApprovedNoPayPage })))
const NoPayAdjustmentsPage       = lazy(() => import('@/features/payroll/components/NoPayAdjustmentsPage').then(m => ({ default: m.NoPayAdjustmentsPage })))
const LoanPage                   = lazy(() => import('@/features/payroll/components/LoanPage').then(m => ({ default: m.LoanPage })))
const SalariesPage               = lazy(() => import('@/features/payroll/components/SalariesPage').then(m => ({ default: m.SalariesPage })))
const StatutoryReturnsPage       = lazy(() => import('@/features/payroll/components/StatutoryReturnsPage').then(m => ({ default: m.StatutoryReturnsPage })))
const CostPlannerPage            = lazy(() => import('@/features/payroll/components/CostPlannerPage').then(m => ({ default: m.CostPlannerPage })))
const GratuityPage               = lazy(() => import('@/features/payroll/components/GratuityPage').then(m => ({ default: m.GratuityPage })))
const BankTransferFilePage       = lazy(() => import('@/features/payroll/components/BankTransferFilePage').then(m => ({ default: m.BankTransferFilePage })))
const VariableAllowancesPage     = lazy(() => import('@/features/payroll/components/VariableAllowancesPage').then(m => ({ default: m.VariableAllowancesPage })))
const VariableDeductionsPage     = lazy(() => import('@/features/payroll/components/VariableDeductionsPage').then(m => ({ default: m.VariableDeductionsPage })))
const PayrollLoanTypesPage       = lazy(() => import('@/features/payroll/components/config/LoanTypesPage').then(m => ({ default: m.LoanTypesPage })))
const PayrollAllowancesPage      = lazy(() => import('@/features/payroll/components/config/AllowancesPage').then(m => ({ default: m.AllowancesPage })))
const PayrollDeductionsPage      = lazy(() => import('@/features/payroll/components/config/DeductionsPage').then(m => ({ default: m.DeductionsPage })))
const PayGroupsPage              = lazy(() => import('@/features/payroll/components/config/PayGroupsPage').then(m => ({ default: m.PayGroupsPage })))
const PayrollSalaryGradesPage    = lazy(() => import('@/features/payroll/components/config/SalaryGradesPage').then(m => ({ default: m.SalaryGradesPage })))
const BankTransferDefsPage       = lazy(() => import('@/features/payroll/components/config/BankTransferDefinitionsPage').then(m => ({ default: m.BankTransferDefinitionsPage })))
const TaxYearsPage               = lazy(() => import('@/features/payroll/components/config/TaxYearsPage').then(m => ({ default: m.TaxYearsPage })))

const ExpensesLayout                 = lazy(() => import('@/features/expenses/components/ExpensesLayout'))
const ExpenseTypesPage               = lazy(() => import('@/features/expenses/components/config/ExpenseTypesPage').then(m => ({ default: m.ExpenseTypesPage })))
const ExpenseCategoriesPage          = lazy(() => import('@/features/expenses/components/config/ExpenseCategoriesPage').then(m => ({ default: m.ExpenseCategoriesPage })))
const ExpenseItemsPage               = lazy(() => import('@/features/expenses/components/config/ExpenseItemsPage').then(m => ({ default: m.ExpenseItemsPage })))
const ExpenseClaimsPage              = lazy(() => import('@/features/expenses/components/ExpenseClaimsPage').then(m => ({ default: m.ExpenseClaimsPage })))

const TrainingLayout                 = lazy(() => import('@/features/training/components/TrainingLayout'))
const TrainingTypesPage              = lazy(() => import('@/features/training/components/config/TrainingTypesPage').then(m => ({ default: m.TrainingTypesPage })))
const TrainingVenuesPage             = lazy(() => import('@/features/training/components/config/VenuesPage').then(m => ({ default: m.VenuesPage })))
const TrainingNeedsPage              = lazy(() => import('@/features/training/components/config/TrainingNeedsPage').then(m => ({ default: m.TrainingNeedsPage })))
const TrainingInstitutesPage         = lazy(() => import('@/features/training/components/config/InstitutesPage').then(m => ({ default: m.InstitutesPage })))
const TrainingSubjectsPage           = lazy(() => import('@/features/training/components/config/SubjectsPage').then(m => ({ default: m.SubjectsPage })))
const TrainingCourseTypesPage        = lazy(() => import('@/features/training/components/config/CourseTypesPage').then(m => ({ default: m.CourseTypesPage })))
const TrainingResourcePersonsPage    = lazy(() => import('@/features/training/components/config/ResourcePersonsPage').then(m => ({ default: m.ResourcePersonsPage })))
const TrainingCoursesPage            = lazy(() => import('@/features/training/components/TrainingCoursesPage').then(m => ({ default: m.TrainingCoursesPage })))
const TrainingProgramsPage           = lazy(() => import('@/features/training/components/TrainingProgramsPage').then(m => ({ default: m.TrainingProgramsPage })))
const TrainingNeedApplicationsPage   = lazy(() => import('@/features/training/components/TrainingNeedApplicationsPage').then(m => ({ default: m.TrainingNeedApplicationsPage })))

const AnalyticsLayout                = lazy(() => import('@/features/analytics/components/AnalyticsLayout').then(m => ({ default: m.AnalyticsLayout })))
const ReportsPage                    = lazy(() => import('@/features/analytics/components/ReportsPage').then(m => ({ default: m.ReportsPage })))
const BiReportsPage                  = lazy(() => import('@/features/analytics/components/BiReportsPage').then(m => ({ default: m.BiReportsPage })))
const ReportDesignerPage             = lazy(() => import('@/features/analytics/components/ReportDesignerPage').then(m => ({ default: m.ReportDesignerPage })))
const AnalyticsDashboardPage         = lazy(() => import('@/features/analytics/components/DashboardPage').then(m => ({ default: m.DashboardPage })))
const BiDashboardsPage               = lazy(() => import('@/features/analytics/components/BiDashboardsPage').then(m => ({ default: m.BiDashboardsPage })))
const BiDashboardDesignerPage        = lazy(() => import('@/features/analytics/components/BiDashboardDesignerPage').then(m => ({ default: m.BiDashboardDesignerPage })))

const DataCenterLayout               = lazy(() => import('@/features/data-center/components/DataCenterLayout'))
const ImportDataPage                 = lazy(() => import('@/features/data-center/components/ImportDataPage').then(m => ({ default: m.ImportDataPage })))
const ExportDataPage                 = lazy(() => import('@/features/data-center/components/ExportDataPage').then(m => ({ default: m.ExportDataPage })))

const AdminLayout                    = lazy(() => import('@/features/administration/components/AdminLayout').then(m => ({ default: m.AdminLayout })))
const UsersPage                      = lazy(() => import('@/features/administration/components/UsersPage').then(m => ({ default: m.UsersPage })))
const UserRolesPage                  = lazy(() => import('@/features/administration/components/UserRolesPage').then(m => ({ default: m.UserRolesPage })))
const LoginTimePoliciesPage          = lazy(() => import('@/features/administration/components/LoginTimePoliciesPage').then(m => ({ default: m.LoginTimePoliciesPage })))
const EvaluationScriptsPage          = lazy(() => import('@/features/administration/components/EvaluationScriptsPage').then(m => ({ default: m.EvaluationScriptsPage })))
const FailedTimeLogsPage             = lazy(() => import('@/features/administration/components/FailedTimeLogsPage').then(m => ({ default: m.FailedTimeLogsPage })))

const PerformanceLayout              = lazy(() => import('@/features/performance/components/PerformanceLayout'))
const PerformanceScalesPage          = lazy(() => import('@/features/performance/components/config/PerformanceScalesPage').then(m => ({ default: m.PerformanceScalesPage })))
const CompetencyGroupsPage           = lazy(() => import('@/features/performance/components/config/CompetencyGroupsPage').then(m => ({ default: m.CompetencyGroupsPage })))
const CompetencyAreasPage            = lazy(() => import('@/features/performance/components/config/CompetencyAreasPage').then(m => ({ default: m.CompetencyAreasPage })))
const CompetenciesPage               = lazy(() => import('@/features/performance/components/config/CompetenciesPage').then(m => ({ default: m.CompetenciesPage })))
const ProficiencyProfilesPage        = lazy(() => import('@/features/performance/components/config/ProficiencyProfilesPage').then(m => ({ default: m.ProficiencyProfilesPage })))
const PerformanceEvaluationsPage     = lazy(() => import('@/features/performance/components/PerformanceEvaluationsPage').then(m => ({ default: m.PerformanceEvaluationsPage })))
const GoalGroupsPage                 = lazy(() => import('@/features/performance/components/config/GoalGroupsPage').then(m => ({ default: m.GoalGroupsPage })))
const GoalProposalsPage              = lazy(() => import('@/features/performance/components/GoalProposalsPage').then(m => ({ default: m.GoalProposalsPage })))
const AssessmentSheetsPage           = lazy(() => import('@/features/performance/components/AssessmentSheetsPage').then(m => ({ default: m.AssessmentSheetsPage })))

const AttendanceLayout               = lazy(() => import('@/features/attendance/components/AttendanceLayout'))
const ShiftSchedulesPage             = lazy(() => import('@/features/attendance/components/config/ShiftSchedulesPage').then(m => ({ default: m.ShiftSchedulesPage })))
const RosterShiftsPage               = lazy(() => import('@/features/attendance/components/config/RosterShiftsPage').then(m => ({ default: m.RosterShiftsPage })))
const RostersPage                    = lazy(() => import('@/features/attendance/components/RostersPage').then(m => ({ default: m.RostersPage })))
const EmployeeShiftEntriesPage       = lazy(() => import('@/features/attendance/components/EmployeeShiftEntriesPage').then(m => ({ default: m.EmployeeShiftEntriesPage })))
const TimeLogsPage                   = lazy(() => import('@/features/attendance/components/TimeLogsPage').then(m => ({ default: m.TimeLogsPage })))
const AttendanceSheetsPage           = lazy(() => import('@/features/attendance/components/AttendanceSheetsPage').then(m => ({ default: m.AttendanceSheetsPage })))
const CompanyHolidaysPage            = lazy(() => import('@/features/attendance/components/config/CompanyHolidaysPage').then(m => ({ default: m.CompanyHolidaysPage })))
const SpecialWorkingDaysPage         = lazy(() => import('@/features/attendance/components/SpecialWorkingDaysPage').then(m => ({ default: m.SpecialWorkingDaysPage })))
const EmployeeHolidaysPage           = lazy(() => import('@/features/attendance/components/EmployeeHolidaysPage').then(m => ({ default: m.EmployeeHolidaysPage })))
const AttendanceAnomaliesPage        = lazy(() => import('@/features/attendance/components/AttendanceAnomaliesPage').then(m => ({ default: m.AttendanceAnomaliesPage })))
const LeaveEntitlementsPage          = lazy(() => import('@/features/attendance/components/LeaveEntitlementsPage').then(m => ({ default: m.LeaveEntitlementsPage })))
const LeavesPage                     = lazy(() => import('@/features/attendance/components/LeavesPage').then(m => ({ default: m.LeavesPage })))
const LeaveTypesPage                 = lazy(() => import('@/features/attendance/components/config/LeaveTypesPage').then(m => ({ default: m.LeaveTypesPage })))
const HolidaysPage                   = lazy(() => import('@/features/attendance/components/config/HolidaysPage').then(m => ({ default: m.HolidaysPage })))
const LeaveBalancesPage              = lazy(() => import('@/features/attendance/components/config/LeaveBalancesPage').then(m => ({ default: m.LeaveBalancesPage })))
const LeaveApplicationsPage          = lazy(() => import('@/features/attendance/components/LeaveApplicationsPage').then(m => ({ default: m.LeaveApplicationsPage })))
const ApproveLeave                   = lazy(() => import('@/features/attendance/components/ApproveLeave').then(m => ({ default: m.ApproveLeave })))

const LifecycleLayout                = lazy(() => import('@/features/lifecycle/components/LifecycleLayout'))
const LifecycleApplicationsPage      = lazy(() => import('@/features/lifecycle/components/LifecycleApplicationsPage').then(m => ({ default: m.LifecycleApplicationsPage })))
const ApproveLifecycleApplicationPage = lazy(() => import('@/features/lifecycle/components/ApproveLifecycleApplicationPage').then(m => ({ default: m.ApproveLifecycleApplicationPage })))
const LifecycleApplicationTypesPage  = lazy(() => import('@/features/lifecycle/components/config/LifecycleApplicationTypesPage').then(m => ({ default: m.LifecycleApplicationTypesPage })))
const LifecycleReasonsPage           = lazy(() => import('@/features/lifecycle/components/config/LifecycleReasonsPage').then(m => ({ default: m.LifecycleReasonsPage })))

const OrganizationLayout = lazy(() => import('@/features/organization/components/OrganizationLayout'))
const OrgUnitsTab    = lazy(() => import('@/features/organization/components/tabs/OrgUnitsTab'))
const OrgChartTab    = lazy(() => import('@/features/organization/components/tabs/OrgChartTab'))
const CostCentersTab = lazy(() => import('@/features/organization/components/tabs/CostCentersTab'))
const CountriesTab   = lazy(() => import('@/features/organization/components/tabs/CountriesTab'))
const LocationsTab   = lazy(() => import('@/features/organization/components/tabs/LocationsTab'))
const LevelsTab      = lazy(() => import('@/features/organization/components/tabs/LevelsTab'))
const LabourActRulesTab = lazy(() => import('@/features/organization/components/tabs/LabourActRulesTab'))

const EmployeeLayout              = lazy(() => import('@/features/employees/components/EmployeeLayout'))
const EmployeeListPage            = lazy(() => import('@/features/employees/components/EmployeeListPage'))
const DesignationsPage            = lazy(() => import('@/features/employees/components/DesignationsPage'))
const PendingChangesPage          = lazy(() => import('@/features/employees/components/PendingChangesPage').then(m => ({ default: m.PendingChangesPage })))
const ReportingHierarchyPage      = lazy(() => import('@/features/employees/components/ReportingHierarchyPage').then(m => ({ default: m.ReportingHierarchyPage })))

// Config pages — complex
const DepartmentsPage            = lazy(() => import('@/features/employees/components/config/DepartmentsPage'))
const CurrenciesPage             = lazy(() => import('@/features/employees/components/config/CurrenciesPage'))
const JobTasksPage               = lazy(() => import('@/features/employees/components/config/JobTasksPage'))
const GradesPage                 = lazy(() => import('@/features/employees/components/config/GradesPage'))
const OccupationalGradePage      = lazy(() => import('@/features/employees/components/config/OccupationalGradePage'))
const BenefitTypesPage           = lazy(() => import('@/features/employees/components/config/BenefitTypesPage'))
const RecreationalActivitiesPage = lazy(() => import('@/features/employees/components/config/RecreationalActivitiesPage'))
const QualificationsMasterPage   = lazy(() => import('@/features/employees/components/config/QualificationsMasterPage'))

// Config pages — simple (name-only), loaded via named exports
const CategoriesPage                    = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.CategoriesPage })))
const NationalitiesPage                 = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.NationalitiesPage })))
const RacesPage                         = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.RacesPage })))
const ReligionsPage                     = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.ReligionsPage })))
const RelationshipsPage                 = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.RelationshipsPage })))
const ExpertiseDomainsPage              = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.ExpertiseDomainsPage })))
const MembershipTypesPage               = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.MembershipTypesPage })))
const QualificationTypesPage            = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.QualificationTypesPage })))
const QualificationStatusesPage         = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.QualificationStatusesPage })))
const RecreationalActivityCategoriesPage = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.RecreationalActivityCategoriesPage })))
const MemberStatusDescriptionsPage      = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.MemberStatusDescriptionsPage })))
const AssetTypesPage                    = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.AssetTypesPage })))
const RequestTypesPage                  = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.RequestTypesPage })))
const MembershipInstitutesPage          = lazy(() => import('@/features/employees/components/config/SimpleConfigPages').then(m => ({ default: m.MembershipInstitutesPage })))

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const hasHydrated = useAuthStore((s) => s._hasHydrated)
  if (!hasHydrated) return null
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

const S = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={null}>{children}</Suspense>
)


export const router = createBrowserRouter([
  {
    path: '/login',
    element: <S><LoginPage /></S>,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard',   element: <S><DashboardPage /></S> },
      { path: 'ai/assistant', element: <S><HrAssistantPage /></S> },
      { path: 'ai/attrition-risk', element: <S><AttritionRiskPage /></S> },
      { path: 'ai/letters', element: <S><LetterWriterPage /></S> },
      { path: 'me', element: <S><MyPortalPage /></S> },
      {
        path: 'employees',
        element: <S><EmployeeLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/employees/list" replace /> },
          { path: 'list',                element: <S><EmployeeListPage /></S> },
          { path: 'pending-changes',     element: <S><PendingChangesPage /></S> },
          { path: 'reporting-hierarchy', element: <S><ReportingHierarchyPage /></S> },
          { path: 'config/departments',                      element: <S><DepartmentsPage /></S> },
          { path: 'config/designations',                     element: <S><DesignationsPage /></S> },
          { path: 'config/categories',                       element: <S><CategoriesPage /></S> },
          { path: 'config/nationalities',                    element: <S><NationalitiesPage /></S> },
          { path: 'config/races',                            element: <S><RacesPage /></S> },
          { path: 'config/currencies',                       element: <S><CurrenciesPage /></S> },
          { path: 'config/religions',                        element: <S><ReligionsPage /></S> },
          { path: 'config/relationships',                    element: <S><RelationshipsPage /></S> },
          { path: 'config/expertise-domains',                element: <S><ExpertiseDomainsPage /></S> },
          { path: 'config/job-tasks',                        element: <S><JobTasksPage /></S> },
          { path: 'config/membership-types',                 element: <S><MembershipTypesPage /></S> },
          { path: 'config/qualification-types',              element: <S><QualificationTypesPage /></S> },
          { path: 'config/qualifications',                   element: <S><QualificationsMasterPage /></S> },
          { path: 'config/membership-institutes',            element: <S><MembershipInstitutesPage /></S> },
          { path: 'config/grades',                           element: <S><GradesPage /></S> },
          { path: 'config/qualification-status',             element: <S><QualificationStatusesPage /></S> },
          { path: 'config/recreational-activity-categories', element: <S><RecreationalActivityCategoriesPage /></S> },
          { path: 'config/recreational-activities',          element: <S><RecreationalActivitiesPage /></S> },
          { path: 'config/asset-types',                      element: <S><AssetTypesPage /></S> },
          { path: 'config/request-types',                    element: <S><RequestTypesPage /></S> },
          { path: 'config/member-status',                    element: <S><MemberStatusDescriptionsPage /></S> },
          { path: 'config/occupational-grades',              element: <S><OccupationalGradePage /></S> },
          { path: 'config/benefit-types',                    element: <S><BenefitTypesPage /></S> },
        ],
      },
      {
        path: 'lifecycle',
        element: <S><LifecycleLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/lifecycle/applications" replace /> },
          { path: 'applications',         element: <S><LifecycleApplicationsPage /></S> },
          { path: 'approve',              element: <S><ApproveLifecycleApplicationPage /></S> },
          { path: 'config/types',         element: <S><LifecycleApplicationTypesPage /></S> },
          { path: 'config/reasons',       element: <S><LifecycleReasonsPage /></S> },
        ],
      },
      {
        path: 'attendance',
        element: <S><AttendanceLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/attendance/shifts" replace /> },
          { path: 'shifts',               element: <S><ShiftSchedulesPage /></S> },
          { path: 'roster-shifts',        element: <S><RosterShiftsPage /></S> },
          { path: 'rosters',              element: <S><RostersPage /></S> },
          { path: 'shift-entries',        element: <S><EmployeeShiftEntriesPage /></S> },
          { path: 'time-logs',            element: <S><TimeLogsPage /></S> },
          { path: 'attendance-sheets',    element: <S><AttendanceSheetsPage /></S> },
          { path: 'company-holidays',     element: <S><CompanyHolidaysPage /></S> },
          { path: 'special-working-days', element: <S><SpecialWorkingDaysPage /></S> },
          { path: 'employee-holidays',    element: <S><EmployeeHolidaysPage /></S> },
          { path: 'leave-entitlements',   element: <S><LeaveEntitlementsPage /></S> },
          { path: 'anomalies',            element: <S><AttendanceAnomaliesPage /></S> },
          { path: 'leaves',               element: <S><LeavesPage /></S> },
          { path: 'config/leave-types',    element: <S><LeaveTypesPage /></S> },
          { path: 'config/holidays',       element: <S><HolidaysPage /></S> },
          { path: 'config/leave-balances', element: <S><LeaveBalancesPage /></S> },
          { path: 'leave-applications',    element: <S><LeaveApplicationsPage /></S> },
          { path: 'approve-leave',         element: <S><ApproveLeave /></S> },
        ],
      },
      {
        path: 'payroll',
        element: <S><PayrollLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/payroll/salaries" replace /> },
          { path: 'advance-payments',    element: <S><AdvancePaymentPage /></S> },
          { path: 'approved-ot-hours',   element: <S><ApprovedOTHoursPage /></S> },
          { path: 'approved-no-pay',     element: <S><ApprovedNoPayPage /></S> },
          { path: 'no-pay-adjustments',  element: <S><NoPayAdjustmentsPage /></S> },
          { path: 'loans',               element: <S><LoanPage /></S> },
          { path: 'salaries',            element: <S><SalariesPage /></S> },
          { path: 'statutory-returns',   element: <S><StatutoryReturnsPage /></S> },
          { path: 'cost-planner',        element: <S><CostPlannerPage /></S> },
          { path: 'gratuity',            element: <S><GratuityPage /></S> },
          { path: 'bank-transfer-file',  element: <S><BankTransferFilePage /></S> },
          { path: 'variable-allowances', element: <S><VariableAllowancesPage /></S> },
          { path: 'variable-deductions', element: <S><VariableDeductionsPage /></S> },
          { path: 'config/loan-types',              element: <S><PayrollLoanTypesPage /></S> },
          { path: 'config/allowances',              element: <S><PayrollAllowancesPage /></S> },
          { path: 'config/deductions',              element: <S><PayrollDeductionsPage /></S> },
          { path: 'config/pay-groups',              element: <S><PayGroupsPage /></S> },
          { path: 'config/salary-grades',           element: <S><PayrollSalaryGradesPage /></S> },
          { path: 'config/bank-transfer-defs',      element: <S><BankTransferDefsPage /></S> },
          { path: 'config/tax-years',               element: <S><TaxYearsPage /></S> },
        ],
      },
      {
        path: 'performance',
        element: <S><PerformanceLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/performance/config/performance-scales" replace /> },
          { path: 'config/performance-scales',   element: <S><PerformanceScalesPage /></S> },
          { path: 'config/competency-groups',    element: <S><CompetencyGroupsPage /></S> },
          { path: 'config/competency-areas',     element: <S><CompetencyAreasPage /></S> },
          { path: 'config/competencies',         element: <S><CompetenciesPage /></S> },
          { path: 'config/proficiency-profiles', element: <S><ProficiencyProfilesPage /></S> },
          { path: 'config/performance-evaluations', element: <S><PerformanceEvaluationsPage /></S> },
          { path: 'config/goal-groups',          element: <S><GoalGroupsPage /></S> },
          { path: 'config/goal-proposals',       element: <S><GoalProposalsPage /></S> },
          { path: 'config/assessment-sheets',    element: <S><AssessmentSheetsPage /></S> },
        ],
      },
      {
        path: 'expenses',
        element: <S><ExpensesLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/expenses/claims" replace /> },
          { path: 'claims',            element: <S><ExpenseClaimsPage /></S> },
          { path: 'config/types',      element: <S><ExpenseTypesPage /></S> },
          { path: 'config/categories', element: <S><ExpenseCategoriesPage /></S> },
          { path: 'config/items',      element: <S><ExpenseItemsPage /></S> },
        ],
      },
      {
        path: 'training',
        element: <S><TrainingLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/training/need-applications" replace /> },
          { path: 'need-applications',           element: <S><TrainingNeedApplicationsPage /></S> },
          { path: 'courses',                     element: <S><TrainingCoursesPage /></S> },
          { path: 'programs',                    element: <S><TrainingProgramsPage /></S> },
          { path: 'config/types',                element: <S><TrainingTypesPage /></S> },
          { path: 'config/venues',               element: <S><TrainingVenuesPage /></S> },
          { path: 'config/needs',                element: <S><TrainingNeedsPage /></S> },
          { path: 'config/institutes',           element: <S><TrainingInstitutesPage /></S> },
          { path: 'config/subjects',             element: <S><TrainingSubjectsPage /></S> },
          { path: 'config/course-types',         element: <S><TrainingCourseTypesPage /></S> },
          { path: 'config/resource-persons',     element: <S><TrainingResourcePersonsPage /></S> },
        ],
      },
      {
        path: 'analytics',
        element: <S><AnalyticsLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/analytics/reports" replace /> },
          { path: 'reports',                 element: <S><ReportsPage /></S> },
          { path: 'bi-reports',              element: <S><BiReportsPage /></S> },
          { path: 'report-designer',         element: <S><ReportDesignerPage /></S> },
          { path: 'dashboard',               element: <S><AnalyticsDashboardPage /></S> },
          { path: 'bi-dashboards',           element: <S><BiDashboardsPage /></S> },
          { path: 'bi-dashboard-designer',   element: <S><BiDashboardDesignerPage /></S> },
        ],
      },
      {
        path: 'administration',
        element: <S><AdminLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/administration/users" replace /> },
          { path: 'users',                element: <S><UsersPage /></S> },
          { path: 'user-roles',           element: <S><UserRolesPage /></S> },
          { path: 'login-time-policies',  element: <S><LoginTimePoliciesPage /></S> },
          { path: 'evaluation-scripts',   element: <S><EvaluationScriptsPage /></S> },
          { path: 'failed-time-logs',     element: <S><FailedTimeLogsPage /></S> },
        ],
      },
      {
        path: 'organization',
        element: <S><OrganizationLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/organization/org-units" replace /> },
          { path: 'org-units',    element: <S><OrgUnitsTab /></S> },
          { path: 'org-chart',    element: <S><OrgChartTab /></S> },
          { path: 'cost-centers', element: <S><CostCentersTab /></S> },
          { path: 'countries',    element: <S><CountriesTab /></S> },
          { path: 'locations',    element: <S><LocationsTab /></S> },
          { path: 'levels',       element: <S><LevelsTab /></S> },
          { path: 'labour-act-rules', element: <S><LabourActRulesTab /></S> },
        ],
      },
      {
        path: 'data-center',
        element: <S><DataCenterLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/data-center/import" replace /> },
          { path: 'import', element: <S><ImportDataPage /></S> },
          { path: 'export', element: <S><ExportDataPage /></S> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
])
