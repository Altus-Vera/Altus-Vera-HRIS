﻿import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { locationApi, countryApi, type Location } from '@/services/api/organizationApi'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

const EMPTY = { name: '', countryId: 0 }

export default function LocationsTab() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<{ open: boolean; editing?: Location }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<Location | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data = [], isLoading } = useQuery({ queryKey: ['locations'], queryFn: locationApi.getAll })
  const { data: countries = [] } = useQuery({ queryKey: ['countries'], queryFn: countryApi.getAll })

  const save = useMutation({
    mutationFn: () => (modal.editing
      ? locationApi.update(modal.editing.id, form.name, form.countryId)
      : locationApi.create(form.name, form.countryId)).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['locations'] }); setModal({ open: false }) },
  })
  const del = useMutation({
    mutationFn: (id: number) => locationApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['locations'] }); setDeleteTarget(null) },
  })

  const openNew = () => { setForm(EMPTY); setErrors({}); setModal({ open: true }) }
  const openEdit = (r: Location) => { setForm({ name: r.name, countryId: r.countryId }); setErrors({}); setModal({ open: true, editing: r }) }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.countryId) e.countryId = 'Country is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const columns: Column<Location>[] = [
    { key: 'name', header: 'Name' },
    { key: 'countryName', header: 'Country' },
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
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Location List</h2>
          <button onClick={openNew} className="flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition">
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
      </div>

      <Modal title={modal.editing ? 'Edit Location' : 'New Location'} open={modal.open} onClose={() => setModal({ open: false })} size="sm">
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Name *</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className={`w-full px-3 py-2 bg-navy-800 border rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 ${errors.name ? 'border-red-500' : 'border-navy-700'}`} />
            {errors.name && <p className="text-xs text-red-400 mt-0.5">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Country *</label>
            <select value={form.countryId || ''} onChange={e => setForm(f => ({ ...f, countryId: Number(e.target.value) }))}
              className={`w-full px-3 py-2 bg-navy-800 border rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 ${errors.countryId ? 'border-red-500' : 'border-navy-700'}`}>
              <option value="">Select</option>
              {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {errors.countryId && <p className="text-xs text-red-400 mt-0.5">{errors.countryId}</p>}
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

      <ConfirmDialog open={!!deleteTarget} message={`Delete location "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  )
}

