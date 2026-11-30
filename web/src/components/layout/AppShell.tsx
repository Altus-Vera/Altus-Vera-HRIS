import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import {
  LayoutDashboard, Users, Clock, DollarSign, Building2,
  TrendingUp, GraduationCap, Receipt, Settings, BarChart3,
  Database, LogOut, PanelLeft, Bell, ChevronDown, ChevronRight,
  Cog, RefreshCw, Sun, Moon,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

/* ─── Nav schema ──────────────────────────────────────────────────────── */
type NavLink_ = { type: 'link'; to: string; label: string }
type NavSubGroup = { type: 'subgroup'; label: string; icon?: React.ElementType; children: NavLink_[] }
type NavGroup = { type: 'group'; label: string; icon: React.ElementType; children: (NavLink_ | NavSubGroup)[] }
type NavItem  = { type: 'link'; to: string; label: string; icon: React.ElementType } | NavGroup

const NAV: NavItem[] = [
  { type: 'link', to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  {
    type: 'group', icon: Building2, label: 'Organization',
    children: [
      { type: 'link', to: '/organization/org-units',    label: 'Org Units' },
      { type: 'link', to: '/organization/org-chart',    label: 'Org Chart' },
      { type: 'link', to: '/organization/cost-centers', label: 'Cost Centers' },
      {
        type: 'subgroup', icon: Cog, label: 'Configuration',
        children: [
          { type: 'link', to: '/organization/countries', label: 'Countries' },
          { type: 'link', to: '/organization/locations', label: 'Locations' },
          { type: 'link', to: '/organization/levels',    label: 'Levels' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: Users, label: 'Employees',
    children: [
      { type: 'link', to: '/employees/list',                label: 'Employees' },
      { type: 'link', to: '/employees/pending-changes',     label: 'Pending Changes' },
      { type: 'link', to: '/employees/reporting-hierarchy', label: 'Reporting Hierarchy' },
      {
        type: 'subgroup', label: 'Configuration',
        children: [
          { type: 'link', to: '/employees/config/departments',           label: 'Departments' },
          { type: 'link', to: '/employees/config/designations',          label: 'Designations' },
          { type: 'link', to: '/employees/config/categories',            label: 'Categories' },
          { type: 'link', to: '/employees/config/nationalities',         label: 'Nationalities' },
          { type: 'link', to: '/employees/config/races',                 label: 'Races' },
          { type: 'link', to: '/employees/config/currencies',            label: 'Currencies' },
          { type: 'link', to: '/employees/config/religions',             label: 'Religions' },
          { type: 'link', to: '/employees/config/relationships',         label: 'Relationships' },
          { type: 'link', to: '/employees/config/expertise-domains',     label: 'Expertise Domains' },
          { type: 'link', to: '/employees/config/job-tasks',             label: 'Job Tasks' },
          { type: 'link', to: '/employees/config/membership-types',      label: 'Membership Types' },
          { type: 'link', to: '/employees/config/qualification-types',   label: 'Qualification Types' },
          { type: 'link', to: '/employees/config/qualifications',        label: 'Qualifications' },
          { type: 'link', to: '/employees/config/membership-institutes', label: 'Membership Institutes' },
          { type: 'link', to: '/employees/config/grades',                label: 'Grades' },
          { type: 'link', to: '/employees/config/qualification-status',  label: 'Qualification Status' },
          { type: 'link', to: '/employees/config/recreational-activity-categories', label: 'Recreational Activity Categories' },
          { type: 'link', to: '/employees/config/recreational-activities', label: 'Recreational Activities' },
          { type: 'link', to: '/employees/config/asset-types',           label: 'Asset Types' },
          { type: 'link', to: '/employees/config/request-types',         label: 'Request Types' },
          { type: 'link', to: '/employees/config/member-status',         label: 'Member Status Description' },
          { type: 'link', to: '/employees/config/occupational-grades',   label: 'Occupational Grade Description' },
          { type: 'link', to: '/employees/config/benefit-types',         label: 'Benefit Types' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: RefreshCw, label: 'Lifecycle',
    children: [
      { type: 'link', to: '/lifecycle/applications', label: 'Lifecycle Applications' },
      { type: 'link', to: '/lifecycle/approve',      label: 'Approve Application' },
      {
        type: 'subgroup', label: 'Configuration',
        children: [
          { type: 'link', to: '/lifecycle/config/types',   label: 'Application Types' },
          { type: 'link', to: '/lifecycle/config/reasons', label: 'Lifecycle Reasons' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: Clock, label: 'Attendance',
    children: [
      { type: 'link', to: '/attendance/shifts',               label: 'Shift Schedules' },
      { type: 'link', to: '/attendance/roster-shifts',        label: 'Roster Shifts' },
      { type: 'link', to: '/attendance/rosters',              label: 'Rosters' },
      { type: 'link', to: '/attendance/shift-entries',        label: 'Employee Shift Entries' },
      { type: 'link', to: '/attendance/time-logs',            label: 'Time Logs' },
      { type: 'link', to: '/attendance/attendance-sheets',    label: 'Attendance Sheets' },
      { type: 'link', to: '/attendance/company-holidays',     label: 'Company Holidays' },
      { type: 'link', to: '/attendance/special-working-days', label: 'Special Working Days' },
      { type: 'link', to: '/attendance/employee-holidays',    label: 'Employee Holidays' },
      { type: 'link', to: '/attendance/leave-entitlements',   label: 'Leave Entitlements' },
      { type: 'link', to: '/attendance/leaves',               label: 'Leaves' },
      { type: 'link', to: '/attendance/leave-applications',   label: 'Leave Applications' },
      { type: 'link', to: '/attendance/approve-leave',        label: 'Approve Leave' },
      {
        type: 'subgroup', label: 'Configuration',
        children: [
          { type: 'link', to: '/attendance/config/leave-types',    label: 'Leave Types' },
          { type: 'link', to: '/attendance/config/holidays',       label: 'Holidays' },
          { type: 'link', to: '/attendance/config/leave-balances', label: 'Leave Balances' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: DollarSign, label: 'Payroll',
    children: [
      { type: 'link', to: '/payroll/advance-payments',   label: 'Advance Payment' },
      { type: 'link', to: '/payroll/approved-ot-hours',  label: 'Approved OT Hours' },
      { type: 'link', to: '/payroll/approved-no-pay',    label: 'Approved No Pay' },
      { type: 'link', to: '/payroll/no-pay-adjustments', label: 'No Pay Adjustments' },
      { type: 'link', to: '/payroll/loans',              label: 'Loan' },
      { type: 'link', to: '/payroll/salaries',           label: 'Salaries' },
      { type: 'link', to: '/payroll/bank-transfer-file', label: 'Bank Transfer File' },
      {
        type: 'subgroup', label: 'Configuration',
        children: [
          { type: 'link', to: '/payroll/config/loan-types',         label: 'Loan Type' },
          { type: 'link', to: '/payroll/config/allowances',         label: 'Allowances' },
          { type: 'link', to: '/payroll/config/deductions',         label: 'Deductions' },
          { type: 'link', to: '/payroll/variable-allowances',       label: 'Variable Allowances' },
          { type: 'link', to: '/payroll/variable-deductions',       label: 'Variable Deductions' },
          { type: 'link', to: '/payroll/config/pay-groups',         label: 'Pay Groups' },
          { type: 'link', to: '/payroll/config/salary-grades',      label: 'Salary Grades' },
          { type: 'link', to: '/payroll/config/bank-transfer-defs', label: 'Bank Transfer Definitions' },
          { type: 'link', to: '/payroll/config/tax-years',          label: 'Tax Year' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: TrendingUp, label: 'Performance',
    children: [
      {
        type: 'subgroup', label: 'Configuration',
        children: [
          { type: 'link', to: '/performance/config/performance-scales',    label: 'Performance Scale' },
          { type: 'link', to: '/performance/config/competency-groups',     label: 'Competency Group' },
          { type: 'link', to: '/performance/config/competency-areas',      label: 'Competency Area' },
          { type: 'link', to: '/performance/config/competencies',          label: 'Competency' },
          { type: 'link', to: '/performance/config/proficiency-profiles',  label: 'Proficiency Profile' },
          { type: 'link', to: '/performance/config/performance-evaluations', label: 'Performance Evaluation' },
          { type: 'link', to: '/performance/config/goal-groups',           label: 'Goal Group' },
          { type: 'link', to: '/performance/config/goal-proposals',        label: 'Goal Proposal' },
          { type: 'link', to: '/performance/config/assessment-sheets',     label: 'Assessment Sheet' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: GraduationCap, label: 'Training',
    children: [
      { type: 'link', to: '/training/need-applications', label: 'Training Need Application' },
      {
        type: 'subgroup', label: 'Configuration',
        children: [
          { type: 'link', to: '/training/config/types',            label: 'Training Type' },
          { type: 'link', to: '/training/config/venues',           label: 'Venue' },
          { type: 'link', to: '/training/config/needs',            label: 'Training Need' },
          { type: 'link', to: '/training/config/institutes',       label: 'Institute' },
          { type: 'link', to: '/training/config/subjects',         label: 'Subject' },
          { type: 'link', to: '/training/config/course-types',     label: 'Training Course Type' },
          { type: 'link', to: '/training/config/resource-persons', label: 'Resource Person' },
          { type: 'link', to: '/training/courses',                 label: 'Training Course' },
          { type: 'link', to: '/training/programs',                label: 'Training Program' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: Receipt, label: 'Expenses',
    children: [
      { type: 'link', to: '/expenses/claims', label: 'Expense Claims' },
      {
        type: 'subgroup', label: 'Configuration',
        children: [
          { type: 'link', to: '/expenses/config/types',      label: 'Expense Types' },
          { type: 'link', to: '/expenses/config/categories', label: 'Expense Category' },
          { type: 'link', to: '/expenses/config/items',      label: 'Expense Item' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: BarChart3, label: 'Analytics',
    children: [
      {
        type: 'subgroup', label: 'Reports',
        children: [
          { type: 'link', to: '/analytics/reports',         label: 'Reports' },
          { type: 'link', to: '/analytics/bi-reports',      label: 'BI Reports' },
          { type: 'link', to: '/analytics/report-designer', label: 'Report Designer' },
        ],
      },
      {
        type: 'subgroup', label: 'Dashboards',
        children: [
          { type: 'link', to: '/analytics/dashboard',              label: 'Dashboard' },
          { type: 'link', to: '/analytics/bi-dashboards',          label: 'BI Dashboards' },
          { type: 'link', to: '/analytics/bi-dashboard-designer',  label: 'BI Dashboard Designer' },
        ],
      },
    ],
  },
  {
    type: 'group', icon: Database, label: 'Data Center',
    children: [
      { type: 'link', to: '/data-center/import', label: 'Import Data' },
      { type: 'link', to: '/data-center/export', label: 'Export Data' },
    ],
  },
  {
    type: 'group', icon: Settings, label: 'Administration',
    children: [
      { type: 'link', to: '/administration/users',               label: 'Users' },
      { type: 'link', to: '/administration/user-roles',          label: 'User Roles' },
      { type: 'link', to: '/administration/login-time-policies', label: 'Login Time Policies' },
      { type: 'link', to: '/administration/evaluation-scripts',  label: 'Evaluation Scripts' },
      { type: 'link', to: '/administration/failed-time-logs',    label: 'Failed Time Logs' },
    ],
  },
]

/* ─── Sub-link (leaf) ─────────────────────────────────────────────────── */
function SubLink({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => cn(
        'block pl-4 pr-3 py-2 text-sm rounded-lg transition-colors',
        isActive ? 'bg-primary-soft text-primary font-semibold' : 'text-body hover:text-heading hover:bg-subtle'
      )}
    >
      {label}
    </NavLink>
  )
}

/* ─── Sub-group (Configuration, etc.) ────────────────────────────────── */
function SubGroup({ item, sidebarOpen }: { item: NavSubGroup; sidebarOpen: boolean }) {
  const location = useLocation()
  const isAnyActive = item.children.some(c => location.pathname.startsWith(c.to))
  const [open, setOpen] = useState(isAnyActive)

  if (!sidebarOpen) return null

  return (
    <div>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between pl-4 pr-3 py-2 text-[11px] font-bold uppercase tracking-wider text-muted hover:text-heading rounded-lg transition-colors"
      >
        <span>{item.label}</span>
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
      </button>
      {open && (
        <div className="ml-3 border-l border-line-strong pl-2 space-y-0.5 mt-0.5">
          {item.children.map(c => <SubLink key={c.to} {...c} />)}
        </div>
      )}
    </div>
  )
}

/* ─── Group (Organization, etc.) ─────────────────────────────────────── */
function NavGroup_({ item, sidebarOpen }: { item: NavGroup; sidebarOpen: boolean }) {
  const location = useLocation()
  const isAnyActive = item.children.some(c =>
    c.type === 'link'
      ? location.pathname.startsWith(c.to)
      : c.children.some(sc => location.pathname.startsWith(sc.to))
  )
  const [open, setOpen] = useState(isAnyActive)
  const Icon = item.icon

  return (
    <div>
      <button
        onClick={() => setOpen(v => !v)}
        className={cn(
          'w-full flex items-center gap-3 px-3 h-10 rounded-xl text-sm font-medium transition-colors',
          isAnyActive ? 'text-heading' : 'text-body hover:text-heading hover:bg-subtle'
        )}
        title={!sidebarOpen ? item.label : undefined}
      >
        <Icon size={19} className={cn('shrink-0', isAnyActive && 'text-primary')} />
        {sidebarOpen && (
          <>
            <span className="flex-1 text-left truncate">{item.label}</span>
            {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </>
        )}
      </button>

      {sidebarOpen && open && (
        <div className="ml-3 border-l border-line-strong pl-2 space-y-0.5 mt-0.5 mb-1">
          {item.children.map((child, i) =>
            child.type === 'link'
              ? <SubLink key={child.to} {...child} />
              : <SubGroup key={i} item={child} sidebarOpen={sidebarOpen} />
          )}
        </div>
      )}
    </div>
  )
}

/* ─── AppShell ────────────────────────────────────────────────────────── */
export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const { user, clearAuth } = useAuthStore()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  function handleLogout() {
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-page text-body overflow-hidden">

      {/* ── Sidebar ──────────────────────────────────────────── */}
      <aside className={cn(
        'flex flex-col bg-sidebar border-r border-line transition-all duration-200 shrink-0',
        sidebarOpen ? 'w-[268px]' : 'w-[76px]'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 h-16 px-5 shrink-0">
          <img
            src={`/brand/logo-mark${theme === 'dark' ? '-white' : ''}.png`}
            alt="Altus Vera"
            className="h-[34px] w-auto shrink-0 select-none"
            draggable={false}
          />
          {sidebarOpen && (
            <div className="min-w-0 leading-tight">
              <p className="font-extrabold text-[15px] tracking-[0.06em] text-primary truncate">ALTUS VERA</p>
              <p className="text-[8.5px] font-semibold tracking-[0.1em] text-muted uppercase truncate">HRIS Platform</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 pb-6 space-y-1">
          {NAV.map((item, i) =>
            item.type === 'link' ? (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 h-10 rounded-xl text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-soft text-primary'
                    : 'text-body hover:text-heading hover:bg-subtle'
                )}
                title={!sidebarOpen ? item.label : undefined}
              >
                <item.icon size={19} className="shrink-0" />
                {sidebarOpen && <span className="truncate">{item.label}</span>}
              </NavLink>
            ) : (
              <NavGroup_ key={i} item={item} sidebarOpen={sidebarOpen} />
            )
          )}
        </nav>

      </aside>

      {/* ── Main ─────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">

        {/* Topbar */}
        <header className="h-16 flex items-center gap-2 px-4 lg:px-6 border-b border-line shrink-0 backdrop-blur"
          style={{ background: 'color-mix(in srgb, var(--color-bg-header) 85%, transparent)' }}
        >
          <button
            onClick={() => setSidebarOpen(v => !v)}
            className="icon-btn"
            aria-label="Toggle sidebar"
          >
            <PanelLeft size={20} />
          </button>
          <div className="ml-auto flex items-center gap-1">
            <button className="icon-btn relative" aria-label="Notifications">
              <Bell size={19} />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-danger rounded-full" />
            </button>
            <button
              onClick={toggleTheme}
              className="icon-btn"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <div className="relative ml-1">
              <button
                onClick={() => setUserMenuOpen(v => !v)}
                className="flex items-center gap-2.5 h-10 pl-1 pr-2 rounded-xl hover:bg-subtle transition-colors"
              >
                <span
                  className="w-8 h-8 rounded-full grid place-items-center text-xs font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #00B3A1, #0033A0)' }}
                >
                  {user?.username?.[0]?.toUpperCase() ?? 'U'}
                </span>
                <span className="hidden md:block text-left leading-tight">
                  <span className="block text-sm font-semibold text-heading">{user?.username}</span>
                  <span className="block text-[11px] text-muted">{user?.email}</span>
                </span>
                <ChevronDown size={15} className="text-muted hidden md:block" />
              </button>
              {userMenuOpen && (
                <div className="dropdown-menu right-0 top-12 w-[220px]">
                  <button onClick={handleLogout} className="dropdown-item w-[calc(100%-12px)] !text-danger">
                    <LogOut size={16} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-page px-4 lg:px-8 py-6 lg:py-8">
          <div className="mx-auto max-w-[1600px] animate-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
