import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, CheckCircle, XCircle } from 'lucide-react'
import { orgUnitApi, levelApi, locationApi, labourActRuleApi, LABOUR_ACTS, type OrgUnit } from '@/services/api/organizationApi'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

const EMPTY: Omit<OrgUnit, 'id' | 'levelName' | 'locationName' | 'parentName' | 'path'> = {
  name: '', abbreviation: '', orgUnitLevelId: undefined, locationId: undefined,
  parentOrgUnitId: undefined, address: '', phoneNo: '', faxNo: '', email: '',
  isActive: true, isCompany: false, labourAct: 'ShopAndOffice', labourActRuleId: null,
}

export default function OrgUnitsTab() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<{ open: boolean; editing?: OrgUnit }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<OrgUnit | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data = [], isLoading } = useQuery({ queryKey: ['org-units'], queryFn: orgUnitApi.getAll })
  const { data: levels = [] } = useQuery({ queryKey: ['org-unit-levels'], queryFn: levelApi.getAll })
  const { data: locations = [] } = useQuery({ queryKey: ['locations'], queryFn: locationApi.getAll })
  const { data: rules = [] } = useQuery({ queryKey: ['labour-act-rules'], queryFn: labourActRuleApi.getAll })

  const save = useMutation({
    mutationFn: () => (modal.editing
      ? orgUnitApi.update(modal.editing.id, form)
      : orgUnitApi.create(form)).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org-units'] }); qc.invalidateQueries({ queryKey: ['employees'] }); closeModal() },
  })

  const del = useMutation({
    mutationFn: (id: number) => orgUnitApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org-units'] }); setDeleteTarget(null) },
  })

  const openNew = () => { setForm(EMPTY); setErrors({}); setModal({ open: true }) }
  const openEdit = (row: OrgUnit) => {
    setForm({ name: row.name, abbreviation: row.abbreviation, orgUnitLevelId: row.orgUnitLevelId,
      locationId: row.locationId, parentOrgUnitId: row.parentOrgUnitId, address: row.address ?? '',
      phoneNo: row.phoneNo ?? '', faxNo: row.faxNo ?? '', email: row.email ?? '',
      isActive: row.isActive, isCompany: row.isCompany, labourAct: row.labourAct ?? 'ShopAndOffice', labourActRuleId: row.labourActRuleId ?? null })
    setErrors({})
    setModal({ open: true, editing: row })
  }
  const closeModal = () => setModal({ open: false })

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.abbreviation.trim()) e.abbreviation = 'Abbreviation is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => { if (validate()) save.mutate() }

  const set = (k: keyof typeof form, v: unknown) => setForm(f => ({ ...f, [k]: v }))

  const columns: Column<OrgUnit>[] = [
    { key: 'name', header: 'Name' },
    { key: 'abbreviation', header: 'Abbreviation' },
    { key: 'levelName', header: 'Level', render: (v) => v ?? '-' },
    { key: 'locationName', header: 'Location', render: (v) => v ?? '-' },
    {
      key: 'labourAct', header: 'Labour Act',
      render: (v, row) => (row as OrgUnit).isCompany ? (LABOUR_ACTS.find(a => a.value === v)?.label ?? '-') : <span className='text-xs text-muted'>From company</span>,
    },
    { key: 'path', header: 'Path', render: (v) => <span className='text-xs text-muted'>{v}</span> },
    {
      key: 'isActive', header: 'Active', sortable: false,
      render: (v) => v
        ? <CheckCircle size={16} className='text-success' />
        : <XCircle size={16} className='text-danger' />,
    },
    {
      key: 'id', header: '', sortable: false,
      render: (_v, row) => (
        <div className='flex gap-2'>
          <button onClick={() => openEdit(row as OrgUnit)} className='text-primary hover:text-primary-hover transition'><Pencil size={15} /></button>
          <button onClick={() => setDeleteTarget(row as OrgUnit)} className='text-danger hover:text-danger transition'><Trash2 size={15} /></button>
        </div>
      ),
    },
  ]

  const input = (label: string, key: keyof typeof form, type = 'text') => (
    <div>
      <label className='form-label'>{label}</label>
      <input
        type={type}
        value={String(form[key] ?? '')}
        onChange={e => set(key, e.target.value)}
        className={`form-control ${errors[key as string] ? '!border-danger' : ''}`}
      />
      {errors[key as string] && <p className='text-xs text-danger mt-0.5'>{errors[key as string]}</p>}
    </div>
  )

  const select = (label: string, key: keyof typeof form, options: { value: number | string; label: string }[], required?: boolean) => (
    <div>
      <label className='form-label'>{label}{required && ' *'}</label>
      <select
        value={String(form[key] ?? '')}
        onChange={e => set(key, e.target.value ? Number(e.target.value) : undefined)}
        className='form-control'
      >
        <option value=''>Select</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold text-heading'>Org Unit List</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
        </div>
      </div>

      <Modal title={modal.editing ? 'Edit Org Unit' : 'New Org Unit'} open={modal.open} onClose={closeModal} size='lg'>
        <div className='grid grid-cols-2 gap-4'>
          {input('Name *', 'name')}
          {input('Abbreviation *', 'abbreviation')}
          {select('Level', 'orgUnitLevelId', levels.map(l => ({ value: l.id, label: l.name })))}
          {select('Location', 'locationId', locations.map(l => ({ value: l.id, label: l.name })))}
          {select('Parent', 'parentOrgUnitId', data.filter(u => u.id !== modal.editing?.id).map(u => ({ value: u.id, label: u.name })))}
          {input('Address', 'address')}
          {input('Phone No', 'phoneNo')}
          {input('Fax No', 'faxNo')}
          <div className='col-span-2'>{input('E-mail', 'email', 'email')}</div>
          <div className='flex items-center gap-6 col-span-2'>
            <label className='flex items-center gap-2 text-sm text-body cursor-pointer'>
              <input type='checkbox' checked={form.isActive} onChange={e => set('isActive', e.target.checked)} className='w-4 h-4 accent-primary' />
              Active
            </label>
            <label className='flex items-center gap-2 text-sm text-body cursor-pointer'>
              <input type='checkbox' checked={form.isCompany} onChange={e => set('isCompany', e.target.checked)} className='w-4 h-4 accent-primary' />
              Company
            </label>
          </div>
          {form.isCompany && (
            <>
              <div>
                <label className='form-label'>Labour Act *</label>
                <select value={form.labourAct} className='form-control'
                  onChange={e => setForm(f => ({ ...f, labourAct: e.target.value as OrgUnit['labourAct'], labourActRuleId: null }))}>
                  {LABOUR_ACTS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </div>
              <div>
                <label className='form-label'>Rule Profile</label>
                <select value={String(form.labourActRuleId ?? '')} className='form-control'
                  onChange={e => set('labourActRuleId', e.target.value ? Number(e.target.value) : null)}>
                  <option value=''>Default for the Act</option>
                  {rules.filter(r => r.labourAct === form.labourAct).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <p className='col-span-2 text-xs text-muted'>
                Every employee in this company, and in the units under it, follows this Act for working hours, overtime, payroll and leave.
              </p>
            </>
          )}
        </div>
        <div className='flex justify-end gap-3 mt-5'>
          <button onClick={closeModal} className='btn btn-secondary'>Cancel</button>
          <button onClick={handleSubmit} disabled={save.isPending} className='btn btn-primary'>
            {save.isPending ? 'Saving...' : 'Submit'}
          </button>
        </div>
        {save.isError && <p className='text-danger text-xs mt-2'>Failed to save. Please try again.</p>}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        message={`Delete org unit "${deleteTarget?.name}"? This cannot be undone.`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
        isLoading={del.isPending}
      />
    </>
  )
}
