﻿import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { levelApi, type OrgUnitLevel } from '@/services/api/organizationApi'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

const EMPTY = { name: '', levelId: '' }

export default function LevelsTab() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<{ open: boolean; editing?: OrgUnitLevel }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<OrgUnitLevel | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data = [], isLoading } = useQuery({ queryKey: ['org-unit-levels'], queryFn: levelApi.getAll })

  const save = useMutation({
    mutationFn: () => (modal.editing
      ? levelApi.update(modal.editing.id, form.name, Number(form.levelId))
      : levelApi.create(form.name, Number(form.levelId))).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org-unit-levels'] }); setModal({ open: false }) },
  })
  const del = useMutation({
    mutationFn: (id: number) => levelApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org-unit-levels'] }); setDeleteTarget(null) },
  })

  const openNew = () => { setForm(EMPTY); setErrors({}); setModal({ open: true }) }
  const openEdit = (r: OrgUnitLevel) => { setForm({ name: r.name, levelId: String(r.levelId) }); setErrors({}); setModal({ open: true, editing: r }) }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.levelId || isNaN(Number(form.levelId))) e.levelId = 'Level ID is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const columns: Column<OrgUnitLevel>[] = [
    { key: 'name', header: 'Name' },
    { key: 'levelId', header: 'Level ID' },
    {
      key: 'actions', header: '', sortable: false,
      render: r => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(r)} className="text-primary hover:text-primary-hover"><Pencil size={15} /></button>
          <button onClick={() => setDeleteTarget(r)} className="text-danger hover:text-danger"><Trash2 size={15} /></button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-heading">Org Unit Level List</h1>
          <button onClick={openNew} className="btn btn-primary btn-sm">
            <Plus size={15} /> New
          </button>
        </div>
        <div className="card p-6">
          <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
        </div>
      </div>

      <Modal title={modal.editing ? 'Edit Level' : 'New Level'} open={modal.open} onClose={() => setModal({ open: false })} size="sm">
        <div className="flex flex-col gap-4">
          <div>
            <label className="form-label">Name *</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className={`form-control ${errors.name ? '!border-danger' : ''}`} />
            {errors.name && <p className="text-xs text-danger mt-0.5">{errors.name}</p>}
          </div>
          <div>
            <label className="form-label">Level ID *</label>
            <input type="number" value={form.levelId} onChange={e => setForm(f => ({ ...f, levelId: e.target.value }))}
              className={`form-control ${errors.levelId ? '!border-danger' : ''}`} />
            {errors.levelId && <p className="text-xs text-danger mt-0.5">{errors.levelId}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => validate() && save.mutate()} disabled={save.isPending}
              className="btn btn-primary">
              {save.isPending ? 'Saving...' : 'Submit'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete level "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  )
}

