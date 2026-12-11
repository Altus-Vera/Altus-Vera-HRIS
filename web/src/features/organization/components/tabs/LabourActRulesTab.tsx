import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { labourActRuleApi, LABOUR_ACTS, type LabourActRule } from '@/services/api/organizationApi'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

type Form = Omit<LabourActRule, 'id'>

const EMPTY: Form = {
  labourAct: 'ShopAndOffice', trade: null, name: '', payAsDailyWage: false,
  normalHoursPerDay: 8, normalHoursPerWeek: 45, monthlyHourDivisor: 240, noPayDayDivisor: 30,
  otMultiplier: 1.5, holidayMultiplier: 1.5, maxOTHoursPerWeek: 12,
  annualLeaveDays: 14, casualLeaveDays: 7, sickLeaveDays: 0, proRataFirstYear: true, remarks: null,
}

const NUMBER_FIELDS: { key: keyof Form; label: string; optional?: boolean }[] = [
  { key: 'normalHoursPerDay', label: 'Normal Hours / Day' },
  { key: 'normalHoursPerWeek', label: 'Normal Hours / Week' },
  { key: 'monthlyHourDivisor', label: 'Hourly Rate Divisor (monthly ÷)' },
  { key: 'noPayDayDivisor', label: 'Days per Month (no-pay ÷)' },
  { key: 'otMultiplier', label: 'OT Rate (× hourly)' },
  { key: 'holidayMultiplier', label: 'Holiday OT Rate (× hourly)' },
  { key: 'maxOTHoursPerWeek', label: 'Max OT Hours / Week', optional: true },
  { key: 'annualLeaveDays', label: 'Annual Leave Days' },
  { key: 'casualLeaveDays', label: 'Casual Leave Days' },
  { key: 'sickLeaveDays', label: 'Sick Leave Days' },
]

const actLabel = (v: string) => LABOUR_ACTS.find(a => a.value === v)?.label ?? v

export default function LabourActRulesTab() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<{ open: boolean; editing?: LabourActRule }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<LabourActRule | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [error, setError] = useState('')

  const { data = [], isLoading } = useQuery({ queryKey: ['labour-act-rules'], queryFn: labourActRuleApi.getAll })

  const save = useMutation({
    mutationFn: () => (modal.editing ? labourActRuleApi.update(modal.editing.id, form) : labourActRuleApi.create(form)).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['labour-act-rules'] }); setModal({ open: false }) },
    onError: (e: { response?: { data?: { errors?: string[] } } }) => setError(e.response?.data?.errors?.join(' ') ?? 'Failed to save.'),
  })
  const del = useMutation({
    mutationFn: (id: number) => labourActRuleApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['labour-act-rules'] }); setDeleteTarget(null) },
  })

  const open = (r?: LabourActRule) => {
    setError('')
    if (r) { const { id: _id, ...rest } = r; setForm(rest) } else setForm(EMPTY)
    setModal({ open: true, editing: r })
  }
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }))

  const columns: Column<LabourActRule>[] = [
    { key: 'name', header: 'Name' },
    { key: 'labourAct', header: 'Labour Act', render: v => actLabel(String(v)) },
    { key: 'trade', header: 'Trade', render: v => v ?? '-' },
    { key: 'payAsDailyWage', header: 'Pay Basis', render: v => (v ? 'Daily wage' : 'Monthly') },
    { key: 'otMultiplier', header: 'OT Rate', render: v => `× ${v}` },
    { key: 'annualLeaveDays', header: 'Annual / Casual / Sick', sortable: false,
      render: (_v, r) => `${r.annualLeaveDays} / ${r.casualLeaveDays} / ${r.sickLeaveDays}` },
    {
      key: 'id', header: '', sortable: false,
      render: (_v, r) => (
        <div className='flex gap-2'>
          <button onClick={() => open(r)} className='text-primary hover:text-primary-hover'><Pencil size={15} /></button>
          <button onClick={() => setDeleteTarget(r)} className='text-danger hover:text-danger'><Trash2 size={15} /></button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold text-heading'>Labour Act Rules</h1>
            <p className='text-sm text-muted mt-1'>
              Working hours, overtime, payroll and leave rules for each Act. Companies pick an Act (and optionally a profile) under Org Units.
            </p>
          </div>
          <button onClick={() => open()} className='btn btn-primary btn-sm'><Plus size={15} /> New</button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
        </div>
      </div>

      <Modal title={modal.editing ? 'Edit Rule Profile' : 'New Rule Profile'} open={modal.open} onClose={() => setModal({ open: false })} size='lg'>
        <div className='grid grid-cols-2 gap-4'>
          <div>
            <label className='form-label'>Name *</label>
            <input value={form.name} onChange={e => set('name', e.target.value)} className='form-control' />
          </div>
          <div>
            <label className='form-label'>Labour Act *</label>
            <select value={form.labourAct} onChange={e => set('labourAct', e.target.value as Form['labourAct'])} className='form-control'>
              {LABOUR_ACTS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </div>
          <div>
            <label className='form-label'>Trade (wages board)</label>
            <input value={form.trade ?? ''} onChange={e => set('trade', e.target.value || null)} className='form-control' />
          </div>
          <div className='flex items-end gap-6 pb-2'>
            <label className='flex items-center gap-2 text-sm text-body cursor-pointer'>
              <input type='checkbox' checked={form.payAsDailyWage} onChange={e => set('payAsDailyWage', e.target.checked)} className='w-4 h-4 accent-primary' />
              Pay as daily wage
            </label>
            <label className='flex items-center gap-2 text-sm text-body cursor-pointer'>
              <input type='checkbox' checked={form.proRataFirstYear} onChange={e => set('proRataFirstYear', e.target.checked)} className='w-4 h-4 accent-primary' />
              Pro-rata leave in first year
            </label>
          </div>
          {NUMBER_FIELDS.map(f => (
            <div key={f.key}>
              <label className='form-label'>{f.label}{f.optional ? '' : ' *'}</label>
              <input type='number' step='0.5' className='form-control'
                value={form[f.key] === null ? '' : String(form[f.key])}
                onChange={e => set(f.key, (e.target.value === '' && f.optional ? null : Number(e.target.value)) as never)} />
            </div>
          ))}
          <div className='col-span-2'>
            <label className='form-label'>Remarks</label>
            <input value={form.remarks ?? ''} onChange={e => set('remarks', e.target.value || null)} className='form-control' />
          </div>
        </div>
        {error && <p className='text-danger text-xs mt-3'>{error}</p>}
        <div className='flex justify-end gap-3 mt-5'>
          <button onClick={() => setModal({ open: false })} className='btn btn-secondary'>Cancel</button>
          <button onClick={() => (form.name.trim() ? save.mutate() : setError('Name is required.'))} disabled={save.isPending} className='btn btn-primary'>
            {save.isPending ? 'Saving...' : 'Submit'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete rule profile "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  )
}
