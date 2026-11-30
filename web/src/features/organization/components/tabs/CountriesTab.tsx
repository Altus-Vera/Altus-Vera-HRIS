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
          <h1 className="text-2xl font-bold text-heading">Country List</h1>
          <button onClick={openNew} className="btn btn-primary btn-sm">
            <Plus size={15} /> New
          </button>
        </div>
        <div className="card p-6">
          <DataTable data={data} columns={columns} rowKey={r => r.id} isLoading={isLoading} />
        </div>
      </div>

      <Modal title={modal.editing ? 'Edit Country' : 'New Country'} open={modal.open} onClose={() => setModal({ open: false })} size="sm">
        <div className="flex flex-col gap-4">
          <div>
            <label className="form-label">Name *</label>
            <input value={name} onChange={e => setName(e.target.value)}
              className={`form-control ${error ? '!border-danger' : ''}`} />
            {error && <p className="text-xs text-danger mt-0.5">{error}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => { if (!name.trim()) { setError('Name is required'); return } save.mutate() }}
              disabled={save.isPending} className="btn btn-primary">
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

