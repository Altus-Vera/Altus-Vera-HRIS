﻿import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { costCenterApi, orgUnitApi, type CostCenter } from '@/services/api/organizationApi'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

const EMPTY = { code: '', name: '', description: '', orgUnitId: undefined as number | undefined }

export default function CostCentersTab() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<{ open: boolean; editing?: CostCenter }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<CostCenter | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data = [], isLoading } = useQuery({ queryKey: ['cost-centers'], queryFn: costCenterApi.getAll })
  const { data: orgUnits = [] } = useQuery({ queryKey: ['org-units'], queryFn: orgUnitApi.getAll })

  const save = useMutation({
    mutationFn: () => (modal.editing
      ? costCenterApi.update(modal.editing.id, { code: form.code, name: form.name, description: form.description || undefined, orgUnitId: form.orgUnitId })
      : costCenterApi.create({ code: form.code, name: form.name, description: form.description || undefined, orgUnitId: form.orgUnitId })).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cost-centers'] }); closeModal() },
  })

  const del = useMutation({
    mutationFn: (id: number) => costCenterApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cost-centers'] }); setDeleteTarget(null) },
  })

  const openNew = () => { setForm(EMPTY); setErrors({}); setModal({ open: true }) }
  const openEdit = (r: CostCenter) => {
    setForm({ code: r.code, name: r.name, description: r.description ?? '', orgUnitId: r.orgUnitId })
    setErrors({})
    setModal({ open: true, editing: r })
  }
  const closeModal = () => setModal({ open: false })

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Name is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const columns: Column<CostCenter>[] = [
    { key: 'name', header: 'Name' },
    { key: 'orgUnitName', header: 'Company', render: r => r.orgUnitName ?? 'â€”' },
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

  return (
    <>
      <div className="bg-navy-900 rounded-xl border border-navy-700 p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Cost Center List</h2>
          <button onClick={openNew} className="flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition">
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
      </div>

      <Modal title={modal.editing ? 'Edit Cost Center' : 'New Cost Center'} open={modal.open} onClose={closeModal}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Name *</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className={`w-full px-3 py-2 bg-navy-800 border rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 ${errors.name ? 'border-red-500' : 'border-navy-700'}`} />
            {errors.name && <p className="text-xs text-red-400 mt-0.5">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Org Unit</label>
            <select value={form.orgUnitId ?? ''} onChange={e => setForm(f => ({ ...f, orgUnitId: e.target.value ? Number(e.target.value) : undefined }))}
              className="w-full px-3 py-2 bg-navy-800 border border-navy-700 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500">
              <option value="">Select</option>
              {orgUnits.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={closeModal} className="px-4 py-2 border border-navy-600 text-slate-300 hover:bg-navy-800 rounded-lg text-sm transition">Cancel</button>
          <button onClick={() => validate() && save.mutate()} disabled={save.isPending}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm transition disabled:opacity-50">
            {save.isPending ? 'Saving...' : 'Submit'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete cost center "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  )
}

