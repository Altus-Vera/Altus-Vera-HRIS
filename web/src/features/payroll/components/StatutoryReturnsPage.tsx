import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, AlertTriangle } from 'lucide-react'
import { orgUnitApi } from '@/services/api/organizationApi'
import {
  getStatutoryReturn, getComplianceCalendar, downloadStatutoryCsv, MONTHS, YEARS,
  type StatutoryKind, type StatutoryParams,
} from '../api/payrollApi'

const money = (n: unknown) => Number(n ?? 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const TABS: Array<{ kind: StatutoryKind; label: string; note: string }> = [
  { kind: 'epf', label: 'EPF C-Form', note: 'Monthly EPF return: 8% employee and 12% employer contributions on EPF-liable earnings.' },
  { kind: 'etf', label: 'ETF Monthly', note: 'Monthly ETF return: 3% employer contribution on the same earnings.' },
  { kind: 'etf-r4', label: 'ETF R4 (Half-year)', note: 'Half-yearly ETF return per member: January–June or July–December.' },
  { kind: 'apit', label: 'APIT T-10', note: 'Annual APIT certificates per employee for the year of assessment (1 April – 31 March).' },
]

const COLUMNS: Record<StatutoryKind, Array<[string, string, boolean?]>> = {
  epf: [['staffNo', 'Staff No'], ['name', 'Name'], ['nic', 'NIC'], ['memberNo', 'Member No'], ['totalEarnings', 'Earnings', true], ['employeeContribution', 'Employee 8%', true], ['employerContribution', 'Employer 12%', true], ['totalContribution', 'Total', true]],
  etf: [['staffNo', 'Staff No'], ['name', 'Name'], ['nic', 'NIC'], ['memberNo', 'Member No'], ['totalEarnings', 'Earnings', true], ['contribution', 'ETF 3%', true]],
  'etf-r4': [['staffNo', 'Staff No'], ['name', 'Name'], ['nic', 'NIC'], ['memberNo', 'Member No'], ['months', 'Months'], ['contribution', 'Contribution', true]],
  apit: [['staffNo', 'Staff No'], ['name', 'Name'], ['nic', 'NIC'], ['tin', 'TIN'], ['months', 'Months'], ['employmentIncome', 'Employment Income', true], ['taxDeducted', 'APIT Deducted', true]],
}

const STATUS_STYLE = { Done: 'bg-success-soft text-success', Due: 'bg-primary-soft text-primary', Overdue: 'bg-danger-soft text-danger' }

/** Statutory returns and the compliance calendar, generated from approved payroll. */
export function StatutoryReturnsPage() {
  const now = new Date()
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const [tab, setTab] = useState<StatutoryKind>('epf')
  const [year, setYear] = useState(prev.getFullYear())
  const [month, setMonth] = useState(prev.getMonth() + 1)
  const [half, setHalf] = useState<1 | 2>(prev.getMonth() < 6 ? 1 : 2)
  const [taxYear, setTaxYear] = useState(now.getMonth() >= 3 ? now.getFullYear() - 1 : now.getFullYear() - 2)
  const [companyId, setCompanyId] = useState('')
  const { data: units = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() })
  const companies = (units as Array<{ id: number; name: string; isCompany: boolean }>).filter(u => u.isCompany)

  const params: StatutoryParams = {
    year: tab === 'apit' ? taxYear : year,
    month: tab === 'epf' || tab === 'etf' ? month : undefined,
    half: tab === 'etf-r4' ? half : undefined,
    companyId: companyId ? Number(companyId) : undefined,
  }
  const { data, isLoading } = useQuery({ queryKey: ['statutory', tab, params], queryFn: () => getStatutoryReturn(tab, params) })
  const { data: calendar = [] } = useQuery({ queryKey: ['compliance-calendar', year, month], queryFn: () => getComplianceCalendar(year, month) })
  const lines = data?.lines ?? []
  const missing = lines.filter(l => l.missing.length)
  const cols = COLUMNS[tab]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-heading">Statutory Returns</h1>
        <p className="text-sm text-muted mt-1">Built from approved payroll, ready to submit to the EPF, ETF and Inland Revenue.</p>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-heading mb-3">Compliance calendar — {MONTHS[month - 1].l} {year} payroll</h2>
        <div className="grid gap-2 md:grid-cols-2">
          {calendar.map(c => (
            <div key={c.key} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2">
              <div>
                <p className="text-sm text-heading">{c.title}</p>
                <p className="text-xs text-muted">Due {c.due}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLE[c.status]}`}>{c.status}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-line">
        {TABS.map(t => (
          <button key={t.kind} onClick={() => setTab(t.kind)}
            className={`px-4 py-2 text-sm -mb-px border-b-2 ${tab === t.kind ? 'border-primary text-primary font-semibold' : 'border-transparent text-muted'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">{TABS.find(t => t.kind === tab)!.note}</p>

      <div className="flex flex-wrap items-center gap-3">
        {tab === 'apit' ? (
          <select className="form-control w-40" value={taxYear} onChange={e => setTaxYear(Number(e.target.value))}>
            {YEARS.map(y => <option key={y} value={y}>{y}/{String((y + 1) % 100).padStart(2, '0')}</option>)}
          </select>
        ) : (
          <select className="form-control w-28" value={year} onChange={e => setYear(Number(e.target.value))}>
            {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        )}
        {(tab === 'epf' || tab === 'etf') && (
          <select className="form-control w-40" value={month} onChange={e => setMonth(Number(e.target.value))}>
            {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
          </select>
        )}
        {tab === 'etf-r4' && (
          <select className="form-control w-44" value={half} onChange={e => setHalf(Number(e.target.value) as 1 | 2)}>
            <option value={1}>January – June</option>
            <option value={2}>July – December</option>
          </select>
        )}
        <select className="form-control w-52" value={companyId} onChange={e => setCompanyId(e.target.value)}>
          <option value="">All companies</option>
          {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn btn-primary ml-auto" disabled={!lines.length} onClick={() => downloadStatutoryCsv(tab, params)}>
          <Download size={15} /> Download CSV
        </button>
      </div>

      {missing.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg bg-warning-soft text-warning px-4 py-3 text-sm">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{missing.length} employee(s) are missing details the return needs: {missing.slice(0, 5).map(l => `${l.name} (${l.missing.join(', ')})`).join('; ')}{missing.length > 5 ? '…' : ''}</span>
        </div>
      )}

      <div className="card p-5 overflow-x-auto">
        {isLoading ? <p className="text-sm text-muted">Loading…</p> : !lines.length ? (
          <p className="text-sm text-muted">No approved payroll for this period. Returns are built only from approved or frozen salary batches.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">{cols.map(([k, l, m]) => <th key={k} className={`p-2 ${m ? 'text-right' : ''}`}>{l}</th>)}</tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i} className="border-t border-line">
                  {cols.map(([k, , m]) => <td key={k} className={`p-2 ${m ? 'text-right tabular-nums' : ''}`}>{m ? money(l[k]) : String(l[k] ?? '') || '—'}</td>)}
                </tr>
              ))}
              <tr className="border-t-2 border-line font-semibold">
                {cols.map(([k, , m], i) => <td key={k} className={`p-2 ${m ? 'text-right tabular-nums' : ''}`}>{i === 0 ? 'Total' : m && data?.totals[k] !== undefined ? money(data.totals[k]) : ''}</td>)}
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
