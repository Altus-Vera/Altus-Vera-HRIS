import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ShieldAlert } from 'lucide-react'
import { getAttendanceAnomalies, type AttendanceAnomaly } from '../api/attendanceApi'

const LABELS: Record<AttendanceAnomaly['code'], string> = {
  'missing-punch': 'Missing punch', 'long-day': 'Very long day', 'punch-on-leave': 'Punched on leave',
  'ot-exceeds-punches': 'OT above punches', 'buddy-punching': 'Possible proxy punching',
}
const SEV = { critical: 'bg-danger-soft text-danger', warning: 'bg-warning-soft text-warning' }

/** Attendance checks that catch errors and payroll leakage before payroll is processed. */
export function AttendanceAnomaliesPage() {
  const today = new Date().toISOString().slice(0, 10)
  const [from, setFrom] = useState(today.slice(0, 8) + '01')
  const [to, setTo] = useState(today)
  const [query, setQuery] = useState({ from, to })
  const [code, setCode] = useState<'' | AttendanceAnomaly['code']>('')
  const { data, isLoading, error } = useQuery({ queryKey: ['attendance-anomalies', query], queryFn: () => getAttendanceAnomalies(query.from, query.to) })
  const all = data?.anomalies ?? []
  const rows = code ? all.filter(a => a.code === code) : all

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center"><ShieldAlert size={20} /></div>
        <div>
          <h1 className="text-2xl font-bold text-heading">Attendance Anomalies <span className="text-xs align-middle ml-1 px-2 py-0.5 rounded-full bg-accent-soft text-accent">Premium</span></h1>
          <p className="text-sm text-muted">Missing punches, punches on leave days, approved OT the punches don't support, and patterns that suggest proxy punching.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input className="form-control w-44" type="date" value={from} onChange={e => setFrom(e.target.value)} />
        <input className="form-control w-44" type="date" value={to} onChange={e => setTo(e.target.value)} />
        <button className="btn btn-primary" onClick={() => setQuery({ from, to })}>Check</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setCode('')} className={`text-xs px-3 py-1 rounded-full border ${!code ? 'border-primary text-primary' : 'border-line text-muted'}`}>All ({all.length})</button>
        {(Object.keys(LABELS) as AttendanceAnomaly['code'][]).map(k => (
          <button key={k} onClick={() => setCode(k)} className={`text-xs px-3 py-1 rounded-full border ${code === k ? 'border-primary text-primary' : 'border-line text-muted'}`}>
            {LABELS[k]} ({all.filter(a => a.code === k).length})
          </button>
        ))}
      </div>
      <div className="card p-5 overflow-x-auto">
        {isLoading ? <p className="text-sm text-muted">Checking…</p> : error ? <p className="text-sm text-danger">The check could not run for this period (at most three months).</p> : !rows.length ? (
          <p className="text-sm text-success">No issues found for this period.</p>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-muted"><th className="p-2">Severity</th><th className="p-2">Date</th><th className="p-2">Staff No</th><th className="p-2">Employee</th><th className="p-2">Issue</th><th className="p-2">Details</th></tr></thead>
            <tbody>{rows.map((a, i) => (
              <tr key={i} className="border-t border-line">
                <td className="p-2"><span className={`text-[11px] px-1.5 py-0.5 rounded ${SEV[a.severity]}`}>{a.severity}</span></td>
                <td className="p-2">{a.date ?? '—'}</td><td className="p-2">{a.staffNo}</td><td className="p-2">{a.name}</td>
                <td className="p-2">{LABELS[a.code]}</td><td className="p-2 text-muted">{a.message}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  )
}
