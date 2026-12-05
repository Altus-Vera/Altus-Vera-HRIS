import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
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
    `form-control ${errors[field ?? ''] ? '!border-danger' : ''}`

  const columns = [
    {
      key: 'code',
      header: 'Code',
      render: (_: unknown, row: DesignationDto) => (
        <span className="badge font-mono text-body bg-subtle">{row.code}</span>
      ),
    },
    {
      key: 'title',
      header: 'Title',
      render: (_: unknown, row: DesignationDto) => <span className="font-medium text-heading">{row.title}</span>,
    },
    {
      key: 'orgUnitName',
      header: 'Department',
      render: (_: unknown, row: DesignationDto) => <span className="text-body">{row.orgUnitName ?? '—'}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (_: unknown, row: DesignationDto) => (
        <span className="text-muted text-xs line-clamp-1">{row.description ?? '—'}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (_: unknown, row: DesignationDto) => (
        <div className="flex items-center gap-1 justify-end">
          <button
            onClick={() => openEdit(row)}
            className="icon-btn !w-8 !h-8"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => handleDelete(row)}
            className="icon-btn !w-8 !h-8 hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold text-heading'>Designations</h1>
          <button
            onClick={openNew}
            className='btn btn-primary btn-sm'
          >
            <Plus size={15} />
            New Designation
          </button>
        </div>
        <div className='card p-6'>
          <DataTable
            columns={columns}
            data={designations}
            isLoading={isLoading}
            rowKey={r => r.id}
          />
        </div>
      </div>

      <Modal title={editing ? 'Edit Designation' : 'New Designation'} open={modalOpen} onClose={closeModal} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="form-label">Title <span className="text-danger">*</span></label>
              <input value={form.title} onChange={set('title')} className={inputCls('title')} placeholder="e.g. Software Engineer" />
              {errors.title && <p className="text-xs text-danger mt-1">{errors.title}</p>}
            </div>
            <div>
              <label className="form-label">Code <span className="text-danger">*</span></label>
              <input value={form.code} onChange={set('code')} className={inputCls('code')} placeholder="e.g. SWE" />
              {errors.code && <p className="text-xs text-danger mt-1">{errors.code}</p>}
            </div>
            <div>
              <label className="form-label">Department</label>
              <select value={form.orgUnitId} onChange={set('orgUnitId')} className={inputCls()}>
                <option value="">None</option>
                {orgUnits.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="form-label">Description</label>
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
            <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded-lg px-4 py-2">
              Failed to save. Please try again.
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t border-line">
            <button type="button" onClick={closeModal} className="btn btn-ghost">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="btn btn-primary"
            >
              {isBusy ? 'Saving...' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  )
}
