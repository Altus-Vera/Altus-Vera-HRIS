import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, X, Check } from 'lucide-react'
import { employeeApi, DesignationDto, CreateDesignationRequest } from '../api/employeeApi'
import { DataTable } from '@/components/ui/DataTable'
import { orgUnitApi } from '@/services/api/organizationApi'
import { Modal } from '@/components/ui/Modal'

interface FormState {
  title: string
  code: string
  description: string
  orgUnitId: string
}

const blank = (): FormState => ({ title: '', code: '', description: '', orgUnitId: '' })

export default function DesignationsPage() {
  const qc = useQueryClient()

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing]     = useState<DesignationDto | null>(null)
  const [form, setForm]           = useState<FormState>(blank())
  const [errors, setErrors]       = useState<Record<string, string>>({})

  const { data: designations = [], isLoading } = useQuery({
    queryKey: ['designations'],
    queryFn: employeeApi.getDesignations,
  })

  const { data: orgUnits = [] } = useQuery({
    queryKey: ['orgUnits'],
    queryFn: orgUnitApi.getAll,
  })

  const createMut = useMutation({
    mutationFn: employeeApi.createDesignation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['designations'] }); closeModal() },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CreateDesignationRequest }) =>
      employeeApi.updateDesignation(id, { id, ...data }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['designations'] }); closeModal() },
  })

  const deleteMut = useMutation({
    mutationFn: employeeApi.deleteDesignation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['designations'] }),
  })

  const openNew = () => { setEditing(null); setForm(blank()); setErrors({}); setModalOpen(true) }
  const openEdit = (d: DesignationDto) => {
    setEditing(d)
    setForm({ title: d.title, code: d.code, description: d.description ?? '', orgUnitId: d.orgUnitId ? String(d.orgUnitId) : '' })
    setErrors({})
    setModalOpen(true)
  }
  const closeModal = () => { setModalOpen(false); setEditing(null); setForm(blank()); setErrors({}) }

  const set = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }))

  function validate(): boolean {
    const e: Record<string, string> = {}
    if (!form.title.trim()) e.title = 'Required'
    if (!form.code.trim())  e.code  = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    const data: CreateDesignationRequest = {
      title: form.title.trim(),
      code:  form.code.trim().toUpperCase(),
      description: form.description.trim() || null,
      orgUnitId: form.orgUnitId ? parseInt(form.orgUnitId) : null,
    }
    if (editing) {
      updateMut.mutate({ id: editing.id, data })
    } else {
      createMut.mutate(data)
    }
  }

  const handleDelete = (d: DesignationDto) => {
    if (!confirm(`Delete designation "${d.title}"?`)) return
    deleteMut.mutate(d.id)
  }

  const isBusy = createMut.isPending || updateMut.isPending

  const inputCls = (field?: string) =>
    `w-full rounded-lg bg-navy-800 border ${errors[field ?? ''] ? 'border-red-500' : 'border-navy-700'} px-3 py-2 text-sm text-white placeholder:text-navy-500 focus:outline-none focus:ring-1 focus:ring-brand-600`

  const columns = [
    {
      key: 'code',
      header: 'Code',
      render: (row: DesignationDto) => (
        <span className="font-mono text-xs text-navy-300 bg-navy-800 rounded px-2 py-0.5">{row.code}</span>
      ),
    },
    {
      key: 'title',
      header: 'Title',
      render: (row: DesignationDto) => <span className="font-medium text-white">{row.title}</span>,
    },
    {
      key: 'orgUnitName',
      header: 'Department',
      render: (row: DesignationDto) => <span className="text-navy-300">{row.orgUnitName ?? '—'}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (row: DesignationDto) => (
        <span className="text-navy-400 text-xs line-clamp-1">{row.description ?? '—'}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (row: DesignationDto) => (
        <div className="flex items-center gap-1 justify-end">
          <button
            onClick={() => openEdit(row)}
            className="p-1.5 rounded hover:bg-navy-700 text-navy-400 hover:text-white transition-colors"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => handleDelete(row)}
            className="p-1.5 rounded hover:bg-red-500/20 text-navy-400 hover:text-red-400 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Designations</h1>
          <p className="text-navy-400 text-sm mt-1">{designations.length} designation{designations.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          New Designation
        </button>
      </div>

      <DataTable
        columns={columns}
        data={designations}
        isLoading={isLoading}
        rowKey={r => r.id}
      />

      {/* Modal */}
      <Modal title={editing ? 'Edit Designation' : 'New Designation'} open={modalOpen} onClose={closeModal} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs text-navy-400 mb-1">Title <span className="text-red-400">*</span></label>
              <input value={form.title} onChange={set('title')} className={inputCls('title')} placeholder="e.g. Software Engineer" />
              {errors.title && <p className="text-xs text-red-400 mt-1">{errors.title}</p>}
            </div>
            <div>
              <label className="block text-xs text-navy-400 mb-1">Code <span className="text-red-400">*</span></label>
              <input value={form.code} onChange={set('code')} className={inputCls('code')} placeholder="e.g. SWE" />
              {errors.code && <p className="text-xs text-red-400 mt-1">{errors.code}</p>}
            </div>
            <div>
              <label className="block text-xs text-navy-400 mb-1">Department</label>
              <select value={form.orgUnitId} onChange={set('orgUnitId')} className={inputCls()}>
                <option value="">None</option>
                {orgUnits.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-navy-400 mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={set('description')}
                rows={3}
                className={`${inputCls()} resize-none`}
                placeholder="Optional description..."
              />
            </div>
          </div>

          {(createMut.isError || updateMut.isError) && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
              Failed to save. Please try again.
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t border-navy-700">
            <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg text-sm text-navy-300 hover:text-white hover:bg-navy-800 transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isBusy ? 'Saving...' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
