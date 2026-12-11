import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, FileText, User } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import {
  applyMyLeave, cancelMyLeave, getMyLeaveBalances, getMyLeaves, getMyLeaveTypes, getMyPayslips, getMyProfile, Payslip,
} from '../api/selfServiceApi'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const rs = (n: number) => `Rs ${n.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const errMsg = (e: unknown) =>
  (e as { response?: { data?: { errors?: string[]; title?: string } } })?.response?.data?.errors?.[0]
  ?? (e as { response?: { data?: { title?: string } } })?.response?.data?.title ?? 'Something went wrong.'

type Tab = 'profile' | 'leave' | 'payslips'

/** Employee self-service: own profile, leave balances and applications, and payslips. */
export function MyPortalPage() {
  const [tab, setTab] = useState<Tab>('profile')
  const profile = useQuery({ queryKey: ['me', 'profile'], queryFn: getMyProfile, retry: false })

  if (profile.isError) {
    return (
      <div className="card p-8 max-w-xl">
        <h1 className="text-xl font-bold text-heading mb-2">My Portal</h1>
        <p className="text-body">{errMsg(profile.error)}</p>
      </div>
    )
  }

  const tabs: Array<{ k: Tab; l: string; icon: React.ElementType }> = [
    { k: 'profile', l: 'My profile', icon: User }, { k: 'leave', l: 'Leave', icon: CalendarDays }, { k: 'payslips', l: 'Payslips', icon: FileText },
  ]
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-heading">My Portal</h1>
        <p className="text-sm text-muted">{profile.data ? `${profile.data.fullName} · ${profile.data.staffNo}` : 'Loading…'}</p>
      </div>
      <div className="flex gap-2 border-b border-line">
        {tabs.map(t => (
          <button key={t.k} onClick={() => setTab(t.k)}
            className={`flex items-center gap-2 px-4 h-10 text-sm font-medium border-b-2 -mb-px ${tab === t.k ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-heading'}`}>
            <t.icon size={16} /> {t.l}
          </button>
        ))}
      </div>
      {tab === 'profile' && profile.data && <ProfileTab p={profile.data} />}
      {tab === 'leave' && <LeaveTab />}
      {tab === 'payslips' && <PayslipsTab />}
    </div>
  )
}

function ProfileTab({ p }: { p: Awaited<ReturnType<typeof getMyProfile>> }) {
  const rows: Array<[string, string | null | undefined]> = [
    ['Full name', p.fullName], ['Name with initials', p.nameWithInitials], ['Staff no.', p.staffNo], ['EPF no.', p.epfNo],
    ['NIC', p.nicNo], ['Designation', p.designationTitle], ['Department', p.departmentName], ['Org unit', p.orgUnitName],
    ['Supervisor', p.supervisorName], ['Joined', p.joinedDate], ['Work email', p.workEmail], ['Mobile', p.mobilePhone],
  ]
  return (
    <div className="card p-6">
      <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-line pb-2">
            <dt className="text-sm text-muted">{k}</dt><dd className="text-sm text-heading text-right">{v || '—'}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted mt-4">To correct any of these details, contact HR.</p>
    </div>
  )
}

function LeaveTab() {
  const qc = useQueryClient()
  const year = new Date().getFullYear()
  const balances = useQuery({ queryKey: ['me', 'balances', year], queryFn: () => getMyLeaveBalances(year) })
  const leaves = useQuery({ queryKey: ['me', 'leaves', year], queryFn: () => getMyLeaves(year) })
  const types = useQuery({ queryKey: ['me', 'leave-types'], queryFn: getMyLeaveTypes })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ leaveTypeId: 0, date: '', leaveDays: 1, reason: '' })
  const refresh = () => qc.invalidateQueries({ queryKey: ['me'] })
  const apply = useMutation({
    mutationFn: () => applyMyLeave({ ...form, reason: form.reason || undefined }),
    onSuccess: () => { setOpen(false); refresh() },
  })
  const cancel = useMutation({ mutationFn: cancelMyLeave, onSuccess: refresh })

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(balances.data ?? []).map(b => (
          <div key={b.id} className="card p-4">
            <div className="text-sm text-muted">{b.leaveType}</div>
            <div className="text-2xl font-bold text-heading">{b.remaining}</div>
            <div className="text-xs text-muted">of {b.entitled} days left{b.pending ? ` · ${b.pending} pending` : ''}</div>
          </div>
        ))}
        {balances.data?.length === 0 && <p className="text-sm text-muted col-span-full">No leave entitlements for {year} yet.</p>}
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-heading">My leave in {year}</h2>
          <button className="btn btn-primary btn-sm" onClick={() => { setForm({ leaveTypeId: types.data?.[0]?.id ?? 0, date: '', leaveDays: 1, reason: '' }); apply.reset(); setOpen(true) }}>
            Apply for leave
          </button>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted"><th className="py-2">Date</th><th>Type</th><th>Days</th><th>Status</th><th /></tr></thead>
          <tbody>
            {(leaves.data ?? []).map(l => (
              <tr key={l.id} className="border-t border-line">
                <td className="py-2">{l.date}</td><td>{l.leaveTypeName}</td><td>{l.leaveDays}</td><td>{l.status}</td>
                <td className="text-right">
                  {l.status === 'Pending' && (
                    <button className="text-danger text-xs" disabled={cancel.isPending} onClick={() => cancel.mutate(l.id)}>Cancel</button>
                  )}
                </td>
              </tr>
            ))}
            {leaves.data?.length === 0 && <tr><td colSpan={5} className="py-4 text-muted">No leave applied this year.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Apply for leave">
        <div className="space-y-4">
          <div>
            <label className="form-label">Leave type</label>
            <select className="form-control" value={form.leaveTypeId} onChange={e => setForm({ ...form, leaveTypeId: Number(e.target.value) })}>
              {(types.data ?? []).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="form-label">Date</label>
              <input type="date" className="form-control" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div><label className="form-label">Days</label>
              <select className="form-control" value={form.leaveDays} onChange={e => setForm({ ...form, leaveDays: Number(e.target.value) })}>
                <option value={1}>Full day</option><option value={0.5}>Half day</option>
              </select></div>
          </div>
          <div><label className="form-label">Reason</label>
            <input className="form-control" value={form.reason} maxLength={500} onChange={e => setForm({ ...form, reason: e.target.value })} /></div>
          {apply.isError && <p className="text-sm text-danger">{errMsg(apply.error)}</p>}
          <div className="flex justify-end gap-2">
            <button className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={!form.date || !form.leaveTypeId || apply.isPending} onClick={() => apply.mutate()}>
              {apply.isPending ? 'Submitting…' : 'Submit'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function PayslipsTab() {
  const slips = useQuery({ queryKey: ['me', 'payslips'], queryFn: getMyPayslips })
  const [sel, setSel] = useState<Payslip | null>(null)
  return (
    <div className="card p-6">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-muted"><th className="py-2">Month</th><th className="text-right">Gross</th><th className="text-right">Deductions</th><th className="text-right">Net pay</th><th /></tr></thead>
        <tbody>
          {(slips.data ?? []).map(p => (
            <tr key={p.id} className="border-t border-line">
              <td className="py-2">{MONTHS[p.month - 1]} {p.year}</td>
              <td className="text-right">{rs(p.gross)}</td><td className="text-right">{rs(p.totalDeductions)}</td>
              <td className="text-right font-semibold">{rs(p.net)}</td>
              <td className="text-right"><button className="text-primary text-xs" onClick={() => setSel(p)}>View</button></td>
            </tr>
          ))}
          {slips.data?.length === 0 && <tr><td colSpan={5} className="py-4 text-muted">No approved payslips yet.</td></tr>}
        </tbody>
      </table>
      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Payslip · ${MONTHS[sel.month - 1]} ${sel.year}` : ''}>
        {sel && (
          <div className="space-y-1 text-sm">
            {([['Basic salary', sel.basic], ['Allowances', sel.allowances], ['Overtime', sel.overtime], ['Gross pay', sel.gross],
              ['No-pay', -sel.noPay], ['EPF (8%)', -sel.epfEmployee], ['APIT', -sel.apit], ['Loan', -sel.loan], ['Advance', -sel.advance],
              ['Total deductions', -sel.totalDeductions], ['Net pay', sel.net]] as Array<[string, number]>).map(([k, v]) => (
              <div key={k} className={`flex justify-between py-1 ${k === 'Net pay' || k === 'Gross pay' ? 'font-semibold border-t border-line' : ''}`}>
                <span>{k}</span><span>{rs(v)}</span>
              </div>
            ))}
            <p className="text-xs text-muted pt-3">Employer contributions: EPF 12% {rs(sel.epfEmployer)} · ETF 3% {rs(sel.etf)}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
