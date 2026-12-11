import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TrendingDown } from 'lucide-react'
import { orgUnitApi } from '@/services/api/organizationApi'
import { getAttritionRisk } from '../api/aiApi'

const LEVEL_STYLE = { High: 'bg-danger-soft text-danger', Medium: 'bg-warning-soft text-warning', Low: 'bg-success-soft text-success' }

/** Premium: who is likely to leave, and why, from signals HR can act on. */
export function AttritionRiskPage() {
  const [companyId, setCompanyId] = useState('')
  const [level, setLevel] = useState<'' | 'High' | 'Medium' | 'Low'>('')
  const { data: units = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() })
  const companies = (units as Array<{ id: number; name: string; isCompany: boolean }>).filter(u => u.isCompany)
  const { data = [], isLoading } = useQuery({
    queryKey: ['attrition-risk', companyId],
    queryFn: () => getAttritionRisk(companyId ? Number(companyId) : undefined),
  })
  const counts = { High: 0, Medium: 0, Low: 0 }
  for (const r of data) counts[r.level]++
  const rows = level ? data.filter(r => r.level === level) : data

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center"><TrendingDown size={20} /></div>
        <div>
          <h1 className="text-2xl font-bold text-heading">Attrition Risk <span className="text-xs align-middle ml-1 px-2 py-0.5 rounded-full bg-accent-soft text-accent">Premium</span></h1>
          <p className="text-sm text-muted">Employees likely to leave, scored from tenure, pay, raises, overtime, leave patterns and probation. Every score shows its reasons.</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {(['High', 'Medium', 'Low'] as const).map(l => (
          <button key={l} onClick={() => setLevel(level === l ? '' : l)}
            className={`card p-4 text-left ${level === l ? 'ring-2 ring-primary' : ''}`}>
            <p className="text-sm text-muted">{l} risk</p>
            <p className="text-2xl font-bold text-heading">{counts[l]}</p>
          </button>
        ))}
      </div>

      <select className="form-control w-56" value={companyId} onChange={e => setCompanyId(e.target.value)}>
        <option value="">All companies</option>
        {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>

      <div className="card p-5 space-y-3">
        {isLoading ? <p className="text-sm text-muted">Scoring…</p> : !rows.length ? <p className="text-sm text-muted">No employees in this view.</p> : rows.map(r => (
          <div key={r.employeeId} className="flex gap-4 border-b border-line last:border-0 pb-3">
            <div className="w-14 text-center">
              <p className="text-xl font-bold text-heading">{r.score}</p>
              <span className={`text-[11px] px-1.5 py-0.5 rounded ${LEVEL_STYLE[r.level]}`}>{r.level}</span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-heading">{r.staffNo} · {r.name}</p>
              <p className="text-xs text-muted">{[r.designation, r.company].filter(Boolean).join(' · ') || '—'}</p>
              {r.reasons.length ? (
                <ul className="mt-1 text-sm text-body list-disc pl-5">{r.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul>
              ) : <p className="mt-1 text-sm text-muted">No risk signals.</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
