import { createBrowserRouter, Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { useAuthStore } from '@/store/authStore'

const LoginPage        = lazy(() => import('@/features/auth/components/LoginPage'))
const DashboardPage    = lazy(() => import('@/features/dashboard/components/DashboardPage'))
const AttendancePage   = lazy(() => import('@/features/attendance/components/AttendancePage'))
const PayrollPage      = lazy(() => import('@/features/payroll/components/PayrollPage'))

const OrganizationLayout = lazy(() => import('@/features/organization/components/OrganizationLayout'))
const OrgUnitsTab    = lazy(() => import('@/features/organization/components/tabs/OrgUnitsTab'))
const OrgChartTab    = lazy(() => import('@/features/organization/components/tabs/OrgChartTab'))
const CostCentersTab = lazy(() => import('@/features/organization/components/tabs/CostCentersTab'))
const CountriesTab   = lazy(() => import('@/features/organization/components/tabs/CountriesTab'))
const LocationsTab   = lazy(() => import('@/features/organization/components/tabs/LocationsTab'))
const LevelsTab      = lazy(() => import('@/features/organization/components/tabs/LevelsTab'))

const EmployeeLayout         = lazy(() => import('@/features/employees/components/EmployeeLayout'))
const EmployeeListPage       = lazy(() => import('@/features/employees/components/EmployeeListPage'))
const DesignationsPage       = lazy(() => import('@/features/employees/components/DesignationsPage'))
const PlaceholderPage        = lazy(() => import('@/features/employees/components/PlaceholderPage'))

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

const placeholder = (title: string) => <S><PlaceholderPage title={title} /></S>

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
      {
        path: 'employees',
        element: <S><EmployeeLayout /></S>,
        children: [
          { index: true, element: <Navigate to="/employees/list" replace /> },
          { path: 'list',                element: <S><EmployeeListPage /></S> },
          { path: 'pending-changes',     element: placeholder('Pending Changes') },
          { path: 'reporting-hierarchy', element: placeholder('Reporting Hierarchy') },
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
      { path: 'attendance',  element: <S><AttendancePage /></S> },
      { path: 'payroll',     element: <S><PayrollPage /></S> },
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
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
])
