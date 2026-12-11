import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { Users, UserCheck, UserX, UserPlus, Building2 } from 'lucide-react'
import { apiClient } from '@/services/api/client'
import type { DashboardSummary } from '../types'
import { formatDate } from '@/lib/utils'

const DEPT_COLORS = ['#3B6FE0', '#00B3A1', '#6B93F5', '#2DD4BF', '#F59E0B', '#94A3B8']
const GENDER_COLORS = { Male: '#3B6FE0', Female: '#00B3A1', Other: '#F59E0B' }

/** The dashboard counts only the employees the user's role reaches. */
const SCOPE_TEXT: Record<string, string> = {
  All: 'Organisation overview at a glance',
  Company: 'Overview of your company',
  Department: 'Overview of your department and the units below it',
  DirectReports: 'Overview of your team',
  Self: 'Your own record',
}

function StatCard({ icon: Icon, label, value, sub, color = 'blue' }: {
  icon: React.ElementType
  label: string
  value: number
  sub?: string
  color?: 'blue' | 'green' | 'amber' | 'red'
}) {
  const colorMap = {
    blue:  'bg-primary-soft text-primary',
    green: 'bg-success-soft text-success',
    amber: 'bg-warning-soft text-warning',
    red:   'bg-danger-soft text-danger',
  }
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${colorMap[color]}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted uppercase tracking-wider font-medium">{label}</p>
        <p className="text-2xl font-bold font-display text-heading tabular-nums">{value.toLocaleString()}</p>
        {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-subtle border border-line-strong rounded-lg px-3 py-2 shadow-xl text-sm">
      {label && <p className="text-body font-medium mb-1">{label}</p>}
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="tabular-nums">
          {p.name}: <span className="font-semibold">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { data } = useQuery<DashboardSummary>({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => apiClient.get('/dashboard/summary').then(r => r.data),
    staleTime: 1000 * 60 * 5,
  })

  // Demo data for development (shown when API is unavailable)
  const summary: DashboardSummary = data ?? {
    totalEmployees: 142,
    activeEmployees: 128,
    onProbation: 9,
    resigned: 5,
    newThisMonth: 4,
    genderBreakdown: [
      { gender: 'Male', count: 78 },
      { gender: 'Female', count: 62 },
      { gender: 'Other', count: 2 },
    ],
    departmentBreakdown: [
      { department: 'Engineering', total: 52, male: 38, female: 14 },
      { department: 'Finance', total: 24, male: 10, female: 14 },
      { department: 'Human Resources', total: 18, male: 6, female: 12 },
      { department: 'Administration', total: 28, male: 14, female: 14 },
      { department: 'IT', total: 20, male: 10, female: 10 },
    ],
    recentJoiners: [
      { id: 1, fullName: 'Dilani Fernandez', salutation: 'Ms', workEmail: 'dilani@example.com', joinedDate: '2026-10-28', department: 'Finance' },
      { id: 2, fullName: 'Kasun Perera', salutation: 'Mr', workEmail: 'kasun@example.com', joinedDate: '2026-10-22', department: 'IT' },
      { id: 3, fullName: 'Nadeesha Silva', salutation: 'Ms', workEmail: 'nadeesha@example.com', joinedDate: '2026-10-15', department: 'Finance' },
      { id: 4, fullName: 'Dinesh Kumar', salutation: 'Mr', workEmail: 'dinesh@example.com', joinedDate: '2026-10-10', department: 'HR' },
    ],
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-heading">Dashboard</h1>
        <p className="text-sm text-muted mt-0.5">{SCOPE_TEXT[(data as { scope?: string } | undefined)?.scope ?? 'All'] ?? SCOPE_TEXT.All}</p>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Users}     label="Total Employees" value={summary.totalEmployees} color="blue" />
        <StatCard icon={UserCheck} label="Active"          value={summary.activeEmployees} sub={`${Math.round(summary.activeEmployees / summary.totalEmployees * 100)}% of workforce`} color="green" />
        <StatCard icon={UserPlus}  label="On Probation"   value={summary.onProbation}    color="amber" />
        <StatCard icon={UserX}     label="New This Month" value={summary.newThisMonth}   color="blue" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

        {/* Dept employee count */}
        <div className="xl:col-span-2 card p-5">
          <p className="text-sm font-semibold text-heading mb-4 flex items-center gap-2">
            <Building2 size={15} className="text-primary" />
            Department Wise Employee Count
          </p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={summary.departmentBreakdown} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
              <XAxis dataKey="department" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(59,111,224,0.08)' }} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
              <Bar dataKey="male"   name="Male"   fill="#3B6FE0" radius={[3,3,0,0]} />
              <Bar dataKey="female" name="Female" fill="#00B3A1" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Gender breakdown */}
        <div className="card p-5">
          <p className="text-sm font-semibold text-heading mb-4 flex items-center gap-2">
            <Users size={15} className="text-primary" />
            Gender Distribution
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={summary.genderBreakdown}
                dataKey="count"
                nameKey="gender"
                cx="50%" cy="50%"
                innerRadius={52}
                outerRadius={80}
                paddingAngle={3}
              >
                {summary.genderBreakdown.map((entry, i) => (
                  <Cell
                    key={entry.gender}
                    fill={GENDER_COLORS[entry.gender as keyof typeof GENDER_COLORS] ?? DEPT_COLORS[i]}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-3 mt-2 justify-center">
            {summary.genderBreakdown.map((g, i) => (
              <div key={g.gender} className="flex items-center gap-1.5 text-xs text-muted">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: GENDER_COLORS[g.gender as keyof typeof GENDER_COLORS] ?? DEPT_COLORS[i] }} />
                {g.gender}: <span className="text-heading font-medium tabular-nums">{g.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent joiners */}
      <div className="card p-5">
        <p className="text-sm font-semibold text-heading mb-4">Recent Joiners (Last 30 Days)</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line">
                {['Name', 'Email', 'Department', 'Joined'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {summary.recentJoiners.map(emp => (
                <tr key={emp.id} className="hover:bg-surface-hover transition-colors">
                  <td className="py-3 pr-4 font-medium text-heading">
                    <span className="text-muted mr-1">{emp.salutation}</span>
                    {emp.fullName}
                  </td>
                  <td className="py-3 pr-4 text-muted">{emp.workEmail}</td>
                  <td className="py-3 pr-4">
                    <span className="badge bg-primary-soft text-primary">
                      {emp.department}
                    </span>
                  </td>
                  <td className="py-3 text-muted tabular-nums">
                    {formatDate(emp.joinedDate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
