import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Calculator } from 'lucide-react'
import { runCostPlan, type CostPlanResult } from '../api/payrollApi'

const money = (n: number) => n.toLocaleString('en-LK', { maximumFractionDigits: 0 })

/** What-if salary increments: annual employer cost (with EPF/ETF and overtime) and gratuity liability. */
export function CostPlannerPage() {
  const [pct, setPct] = useState('5')
  const [amount, setAmount] = useState('0')
  const [useMin, setUseMin] = useState(true)
  const [min, setMin] = useState('17500')
  const [result, setResult] = useState<CostPlanResult | null>(null)
  const plan = useMutation({
    mutationFn: () => runCostPlan({ increasePercent: Number(pct) || 0, increaseAmount: Number(amount) || 0, minimumBasic: useMin ? Number(min) || undefined : undefined }),
    onSuccess: setResult,
  })
  const t = result?.total

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-heading">Cost Planner</h1>
        <p className="text-sm text-muted mt-1">Model a salary increment before you commit: annual employer cost with EPF 12% and ETF 3%, allowances and overtime, and the change in gratuity liability.</p>
      </div>
      <div className="card p-5 grid gap-4 md:grid-cols-4 items-end">
        <div><label className="form-label">Increase %</label><input className="form-control" type="number" value={pct} onChange={e => setPct(e.target.value)} /></div>
        <div><label className="form-label">Plus fixed amount (Rs)</label><input className="form-control" type="number" value={amount} onChange={e => setAmount(e.target.value)} /></div>
        <div>
          <label className="form-label flex items-center gap-2"><input type="checkbox" checked={useMin} onChange={e => setUseMin(e.target.checked)} /> Minimum basic (Rs)</label>
          <input className="form-control" type="number" value={min} disabled={!useMin} onChange={e => setMin(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={() => plan.mutate()} disabled={plan.isPending}><Calculator size={15} /> {plan.isPending ? 'Calculating...' : 'Calculate'}</button>
      </div>

      {t && (
        <>
          <div className="grid gap-3 md:grid-cols-4">
            {[
              ['Annual cost now', `Rs ${money(t.annualNow)}`],
              ['Annual cost after', `Rs ${money(t.annualNew)}`],
              ['Extra per year', `Rs ${money(t.annualIncrease)} (${t.annualIncreasePercent}%)`],
              ['Gratuity liability', `Rs ${money(t.gratuityNow)} → ${money(t.gratuityNew)}`],
            ].map(([l, v]) => (
              <div key={l} className="card p-4"><p className="text-sm text-muted">{l}</p><p className="text-lg font-bold text-heading">{v}</p></div>
            ))}
          </div>
          <p className="text-xs text-muted">
            {t.employees} active employees{t.raisedToMinimum ? `, ${t.raisedToMinimum} raised to the minimum` : ''}. Allowances and overtime are averaged from {result!.basedOnMonths.length ? result!.basedOnMonths.join(', ') : 'no approved payroll yet'}.
          </p>
          <div className="card p-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted">
                <th className="p-2">Company</th><th className="p-2 text-right">Employees</th><th className="p-2 text-right">Monthly basic now</th><th className="p-2 text-right">Monthly basic after</th>
                <th className="p-2 text-right">Annual cost now</th><th className="p-2 text-right">Annual cost after</th><th className="p-2 text-right">Extra / year</th><th className="p-2 text-right">Gratuity after</th>
              </tr></thead>
              <tbody>{result!.companies.map(c => (
                <tr key={c.company} className="border-t border-line tabular-nums">
                  <td className="p-2">{c.company}</td><td className="p-2 text-right">{c.employees}</td>
                  <td className="p-2 text-right">{money(c.basicNow)}</td><td className="p-2 text-right">{money(c.basicNew)}</td>
                  <td className="p-2 text-right">{money(c.annualNow)}</td><td className="p-2 text-right">{money(c.annualNew)}</td>
                  <td className="p-2 text-right">{money(c.annualIncrease)}</td><td className="p-2 text-right">{money(c.gratuityNew)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
