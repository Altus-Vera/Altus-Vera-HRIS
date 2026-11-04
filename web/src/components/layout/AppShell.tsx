import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import {
  LayoutDashboard, Users, Clock, DollarSign, Building2,
  TrendingUp, GraduationCap, Receipt, Settings, BarChart3,
  Database, LogOut, Menu, X, Bell, ChevronDown, ChevronRight,
  Cog, RefreshCw,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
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
      {
        type: 'subgroup', label: 'Configuration',
        children: [
          { type: 'link', to: '/attendance/config/leave-types', label: 'Leave Types' },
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
  { type: 'link', to: '/data-center', icon: Database,      label: 'Data Center' },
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
        'block pl-4 pr-3 py-1.5 text-sm rounded-md transition-colors',
        isActive ? 'text-white font-medium' : 'text-slate-400 hover:text-slate-200 hover:bg-navy-700/50'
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
        className="w-full flex items-center justify-between pl-4 pr-3 py-1.5 text-sm text-slate-400 hover:text-slate-200 rounded-md transition-colors"
      >
        <span>{item.label}</span>
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
      </button>
      {open && (
        <div className="ml-3 border-l border-navy-600 pl-2 space-y-0.5 mt-0.5">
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
          'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
          isAnyActive ? 'text-white' : 'text-slate-400 hover:text-white hover:bg-navy-700'
        )}
        title={!sidebarOpen ? item.label : undefined}
      >
        <Icon size={16} className="shrink-0" />
        {sidebarOpen && (
          <>
            <span className="flex-1 text-left truncate">{item.label}</span>
            {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </>
        )}
      </button>

      {sidebarOpen && open && (
        <div className="ml-3 border-l border-navy-600 pl-2 space-y-0.5 mt-0.5 mb-1">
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
  const navigate = useNavigate()

  function handleLogout() {
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-navy-950 text-white overflow-hidden">

      {/* ── Sidebar ──────────────────────────────────────────── */}
      <aside className={cn(
        'flex flex-col bg-navy-900 border-r border-navy-700 transition-all duration-300 shrink-0',
        sidebarOpen ? 'w-60' : 'w-16'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-navy-700 h-16">
          <svg width="28" height="26" viewBox="0 0 56 52" fill="none" className="shrink-0">
            <polygon points="28,2 4,48 18,48" fill="#5BA4D8"/>
            <polygon points="28,2 52,48 38,48" fill="#2970B8"/>
            <polygon points="28,2 18,48 28,32" fill="#82BEE8"/>
            <polygon points="28,2 38,48 28,32" fill="#1A5499"/>
            <polygon points="18,48 28,32 38,48" fill="#3D87CC"/>
            <line x1="28" y1="2" x2="28" y2="32" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2"/>
          </svg>
          {sidebarOpen && (
            <div className="min-w-0">
              <p className="font-display font-bold text-sm tracking-widest text-white truncate">ALTUS VERA</p>
              <p className="text-[9px] tracking-[0.2em] text-brand-blue-light uppercase truncate">HRIS Platform</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {NAV.map((item, i) =>
            item.type === 'link' ? (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-blue text-white'
                    : 'text-slate-400 hover:text-white hover:bg-navy-700'
                )}
                title={!sidebarOpen ? item.label : undefined}
              >
                <item.icon size={16} className="shrink-0" />
                {sidebarOpen && <span className="truncate">{item.label}</span>}
              </NavLink>
            ) : (
              <NavGroup_ key={i} item={item} sidebarOpen={sidebarOpen} />
            )
          )}
        </nav>

        {/* Sidebar toggle */}
        <div className="p-2 border-t border-navy-700">
          <button
            onClick={() => setSidebarOpen(v => !v)}
            className="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-white hover:bg-navy-700 transition-colors"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">

        {/* Topbar */}
        <header className="h-16 flex items-center justify-between px-6 bg-navy-900 border-b border-navy-700 shrink-0">
          <div />
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-navy-700 transition-colors">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-blue rounded-full" />
            </button>
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(v => !v)}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-navy-700 transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-brand-blue flex items-center justify-center text-xs font-bold text-white">
                  {user?.username?.[0]?.toUpperCase() ?? 'U'}
                </div>
                <span className="text-sm text-slate-200">{user?.username}</span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-navy-800 border border-navy-600 rounded-lg shadow-xl z-50 overflow-hidden">
                  <div className="px-3 py-2 border-b border-navy-600">
                    <p className="text-xs text-slate-400">{user?.email}</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-navy-700 hover:text-white transition-colors"
                  >
                    <LogOut size={14} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-navy-950 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
