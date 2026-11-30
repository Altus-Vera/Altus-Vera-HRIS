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
    { key: 'orgUnitName', header: 'Company', render: (v) => v ?? '–' },
    {
      key: 'actions', header: '', sortable: false,
      render: r => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(r)} className="text-primary hover:text-primary-hover transition"><Pencil size={15} /></button>
          <button onClick={() => setDeleteTarget(r)} className="text-danger hover:text-danger transition"><Trash2 size={15} /></button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-heading">Cost Center List</h1>
          <button onClick={openNew} className="btn btn-primary btn-sm">
            <Plus size={15} /> New
          </button>
        </div>
        <div className="card p-6">
          <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
        </div>
      </div>

      <Modal title={modal.editing ? 'Edit Cost Center' : 'New Cost Center'} open={modal.open} onClose={closeModal}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="form-label">Name *</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className={`form-control ${errors.name ? '!border-danger' : ''}`} />
            {errors.name && <p className="text-xs text-danger mt-0.5">{errors.name}</p>}
          </div>
          <div>
            <label className="form-label">Org Unit</label>
            <select value={form.orgUnitId ?? ''} onChange={e => setForm(f => ({ ...f, orgUnitId: e.target.value ? Number(e.target.value) : undefined }))}
              className="form-control">
              <option value="">Select</option>
              {orgUnits.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={closeModal} className="btn btn-secondary">Cancel</button>
          <button onClick={() => validate() && save.mutate()} disabled={save.isPending}
            className="btn btn-primary">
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

