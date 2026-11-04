﻿import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, CheckCircle, XCircle } from 'lucide-react'
import { orgUnitApi, levelApi, locationApi, type OrgUnit } from '@/services/api/organizationApi'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

const EMPTY: Omit<OrgUnit, 'id' | 'levelName' | 'locationName' | 'parentName' | 'path'> = {
  name: '', abbreviation: '', orgUnitLevelId: undefined, locationId: undefined,
  parentOrgUnitId: undefined, address: '', phoneNo: '', faxNo: '', email: '',
  isActive: true, isCompany: false,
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

  const save = useMutation({
    mutationFn: () => (modal.editing
      ? orgUnitApi.update(modal.editing.id, form)
      : orgUnitApi.create(form)).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org-units'] }); closeModal() },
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
      isActive: row.isActive, isCompany: row.isCompany })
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
    { key: 'levelName', header: 'Level', render: r => r.levelName ?? 'â€”' },
    { key: 'locationName', header: 'Location', render: r => r.locationName ?? 'â€”' },
    { key: 'path', header: 'Path', render: r => <span className="text-xs text-slate-400">{r.path}</span> },
    {
      key: 'isActive', header: 'Active', sortable: false,
      render: r => r.isActive
        ? <CheckCircle size={16} className="text-green-400" />
        : <XCircle size={16} className="text-red-400" />,
    },
    {
      key: 'actions', header: '', sortable: false,
      render: r => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(r)} className="text-blue-400 hover:text-blue-300 transition"><Pencil size={15} /></button>
          <button onClick={() => setDeleteTarget(r)} className="text-red-400 hover:text-red-300 transition"><Trash2 size={15} /></button>
        </div>
      ),
    },
  ]

  const input = (label: string, key: keyof typeof form, type = 'text') => (
    <div>
      <label className="block text-xs text-slate-400 mb-1">{label}</label>
      <input
        type={type}
        value={String(form[key] ?? '')}
        onChange={e => set(key, e.target.value)}
        className={`w-full px-3 py-2 bg-navy-800 border rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 ${errors[key as string] ? 'border-red-500' : 'border-navy-700'}`}
      />
      {errors[key as string] && <p className="text-xs text-red-400 mt-0.5">{errors[key as string]}</p>}
    </div>
  )

  const select = (label: string, key: keyof typeof form, options: { value: number | string; label: string }[], required?: boolean) => (
    <div>
      <label className="block text-xs text-slate-400 mb-1">{label}{required && ' *'}</label>
      <select
        value={String(form[key] ?? '')}
        onChange={e => set(key, e.target.value ? Number(e.target.value) : undefined)}
        className="w-full px-3 py-2 bg-navy-800 border border-navy-700 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
      >
        <option value="">Select</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )

  return (
    <>
      <div className="bg-navy-900 rounded-xl border border-navy-700 p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Org Unit List</h2>
          <button onClick={openNew} className="flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition">
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
      </div>

      <Modal title={modal.editing ? 'Edit Org Unit' : 'New Org Unit'} open={modal.open} onClose={closeModal} size="lg">
        <div className="grid grid-cols-2 gap-4">
          {input('Name *', 'name')}
          {input('Abbreviation *', 'abbreviation')}
          {select('Level', 'orgUnitLevelId', levels.map(l => ({ value: l.id, label: l.name })))}
          {select('Location', 'locationId', locations.map(l => ({ value: l.id, label: l.name })))}
          {select('Parent', 'parentOrgUnitId', data.filter(u => u.id !== modal.editing?.id).map(u => ({ value: u.id, label: u.name })))}
          {input('Address', 'address')}
          {input('Phone No', 'phoneNo')}
          {input('Fax No', 'faxNo')}
          <div className="col-span-2">{input('E-mail', 'email', 'email')}</div>
          <div className="flex items-center gap-6 col-span-2">
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={e => set('isActive', e.target.checked)} className="w-4 h-4 accent-brand-600" />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" checked={form.isCompany} onChange={e => set('isCompany', e.target.checked)} className="w-4 h-4 accent-brand-600" />
              Company
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={closeModal} className="px-4 py-2 border border-navy-600 text-slate-300 hover:bg-navy-800 rounded-lg text-sm transition">Cancel</button>
          <button onClick={handleSubmit} disabled={save.isPending} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm transition disabled:opacity-50">
            {save.isPending ? 'Saving...' : 'Submit'}
          </button>
        </div>
        {save.isError && <p className="text-red-400 text-xs mt-2">Failed to save. Please try again.</p>}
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

