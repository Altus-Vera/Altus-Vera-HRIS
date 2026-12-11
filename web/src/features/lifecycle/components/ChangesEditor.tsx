import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { apiClient } from '@/services/api/client'
import { getLifecycleChangeFields } from '../api/lifecycleApi'

export interface ChangeRow { fieldName: string; newValue: string }

type Option = { id: number | string; name: string }

/** Where the choices for each changeable employee field come from. */
const SOURCES: Record<string, { url?: string; label?: (r: Record<string, unknown>) => string; fixed?: Option[] }> = {
  designationId: { url: '/employees/designations', label: r => String(r.title) },
  gradeId: { url: '/lookups/grades' },
  orgUnitId: { url: '/organization/org-units' },
  departmentId: { url: '/lookups/departments' },
  supervisorId: { url: '/employees', label: r => String(r.fullName) },
  costCenterId: { url: '/organization/cost-centers' },
  salaryGradeId: { url: '/payroll/salary-grades' },
  payGroupId: { url: '/payroll/pay-groups' },
  basis: { fixed: [{ id: 'Permanent', name: 'Permanent' }, { id: 'Contract', name: 'Contract' }, { id: 'Casual', name: 'Casual' }] },
}

function ValueInput({ field, value, onChange }: { field: string; value: string; onChange: (v: string) => void }) {
  const src = SOURCES[field]
  const { data = [] } = useQuery({
    queryKey: ['lifecycle-change-options', field],
    queryFn: () => apiClient.get<Record<string, unknown>[]>(src!.url!).then(r =>
      r.data.map(x => ({ id: x.id as number, name: src!.label ? src!.label(x) : String(x.name ?? x.id) }))),
    enabled: !!src?.url,
  })
  if (field === 'basicSalary' || !src) {
    return <input className='form-control' type='number' min={0} value={value} onChange={e => onChange(e.target.value)} placeholder='New value' />
  }
  const options: Option[] = src.fixed ?? data
  return (
    <select className='form-control' value={value} onChange={e => onChange(e.target.value)}>
      <option value=''>Select…</option>
      {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  )
}

/** Employee changes proposed by a lifecycle application; applied to the employee when it is approved. */
export function ChangesEditor({ rows, onChange }: { rows: ChangeRow[]; onChange: (rows: ChangeRow[]) => void }) {
  const { data: fields = [] } = useQuery({ queryKey: ['lifecycle-change-fields'], queryFn: getLifecycleChangeFields })
  const used = new Set(rows.map(r => r.fieldName))
  const update = (i: number, patch: Partial<ChangeRow>) => onChange(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)))

  return (
    <div>
      <div className='flex items-center justify-between mb-2'>
        <label className='form-label !mb-0'>Proposed Changes</label>
        <button type='button' className='btn btn-secondary btn-sm' disabled={used.size >= fields.length}
          onClick={() => onChange([...rows, { fieldName: '', newValue: '' }])}>
          <Plus size={14} /> Add change
        </button>
      </div>
      {rows.length === 0 && <p className='text-xs text-muted'>No field changes. Confirmation and resignation are applied automatically on approval.</p>}
      <div className='space-y-2'>
        {rows.map((r, i) => (
          <div key={i} className='grid grid-cols-[1fr_1fr_auto] gap-2 items-center'>
            <select className='form-control' value={r.fieldName} onChange={e => update(i, { fieldName: e.target.value, newValue: '' })}>
              <option value=''>Field…</option>
              {fields.filter(f => f.key === r.fieldName || !used.has(f.key)).map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
            {r.fieldName ? <ValueInput field={r.fieldName} value={r.newValue} onChange={v => update(i, { newValue: v })} /> : <span />}
            <button type='button' className='text-danger p-1' onClick={() => onChange(rows.filter((_, k) => k !== i))}><Trash2 size={15} /></button>
          </div>
        ))}
      </div>
    </div>
  )
}
