﻿import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { countryApi, type Country } from '@/services/api/organizationApi'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

export default function CountriesTab() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<{ open: boolean; editing?: Country }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<Country | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const { data = [], isLoading } = useQuery({ queryKey: ['countries'], queryFn: countryApi.getAll })

  const save = useMutation({
    mutationFn: () => (modal.editing ? countryApi.update(modal.editing.id, name) : countryApi.create(name)).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['countries'] }); setModal({ open: false }) },
  })
  const del = useMutation({
    mutationFn: (id: number) => countryApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['countries'] }); setDeleteTarget(null) },
  })

  const openNew = () => { setName(''); setError(''); setModal({ open: true }) }
  const openEdit = (r: Country) => { setName(r.name); setError(''); setModal({ open: true, editing: r }) }

  const columns: Column<Country>[] = [
    { key: 'name', header: 'Name' },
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
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Country List</h2>
          <button onClick={openNew} className="flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition">
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
      </div>

      <Modal title={modal.editing ? 'Edit Country' : 'New Country'} open={modal.open} onClose={() => setModal({ open: false })} size="sm">
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Name *</label>
            <input value={name} onChange={e => setName(e.target.value)}
              className={`w-full px-3 py-2 bg-navy-800 border rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 ${error ? 'border-red-500' : 'border-navy-700'}`} />
            {error && <p className="text-xs text-red-400 mt-0.5">{error}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setModal({ open: false })} className="px-4 py-2 border border-navy-600 text-slate-300 hover:bg-navy-800 rounded-lg text-sm transition">Cancel</button>
            <button onClick={() => { if (!name.trim()) { setError('Name is required'); return } save.mutate() }}
              disabled={save.isPending} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm transition disabled:opacity-50">
              {save.isPending ? 'Saving...' : 'Submit'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete country "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  )
}

