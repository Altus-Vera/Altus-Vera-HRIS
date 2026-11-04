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
          <button onClick={() => openEdit(r)} className="text-blue-400 hover:text-blue-300"><Pencil size={15} /></button>
          <button onClick={() => setDeleteTarget(r)} className="text-red-400 hover:text-red-300"><Trash2 size={15} /></button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="bg-navy-900 rounded-xl border border-navy-700 p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Org Unit Level List</h2>
          <button onClick={openNew} className="flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition">
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
      </div>

      <Modal title={modal.editing ? 'Edit Level' : 'New Level'} open={modal.open} onClose={() => setModal({ open: false })} size="sm">
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Name *</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className={`w-full px-3 py-2 bg-navy-800 border rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 ${errors.name ? 'border-red-500' : 'border-navy-700'}`} />
            {errors.name && <p className="text-xs text-red-400 mt-0.5">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Level ID *</label>
            <input type="number" value={form.levelId} onChange={e => setForm(f => ({ ...f, levelId: e.target.value }))}
              className={`w-full px-3 py-2 bg-navy-800 border rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 ${errors.levelId ? 'border-red-500' : 'border-navy-700'}`} />
            {errors.levelId && <p className="text-xs text-red-400 mt-0.5">{errors.levelId}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setModal({ open: false })} className="px-4 py-2 border border-navy-600 text-slate-300 hover:bg-navy-800 rounded-lg text-sm transition">Cancel</button>
            <button onClick={() => validate() && save.mutate()} disabled={save.isPending}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm transition disabled:opacity-50">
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

