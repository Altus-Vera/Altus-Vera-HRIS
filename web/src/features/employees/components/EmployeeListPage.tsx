import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react'
import { employeeApi, EmployeeListDto } from '../api/employeeApi'
import { departmentApi } from '../api/lookupApi'
import { apiClient } from '@/services/api/client'
import { DataTable } from '@/components/ui/DataTable'
import EmployeeFormModal from './EmployeeFormModal'

interface SimpleOption { id: number; name: string }

type Filters = {
  departmentId?: number
  subDepartmentId?: number
  orgUnitId?: number
  designationId?: number
  isActive?: boolean | undefined
}

export default function EmployeeListPage() {
  const qc = useQueryClient()

  const [draft, setDraft]   = useState<Filters>({})
  const [applied, setApplied] = useState<Filters>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId]       = useState<number | null>(null)

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees', applied],
    queryFn: () => employeeApi.getAll({
      departmentId:    applied.departmentId,
      subDepartmentId: applied.subDepartmentId,
      orgUnitId:       applied.orgUnitId,
      designationId:   applied.designationId,
      isActive:        applied.isActive,
    }),
  })

  const { data: departments = [] } = useQuery({
    queryKey: ['departments-filter'],
    queryFn: departmentApi.getAll,
  })

  const { data: orgUnits = [] } = useQuery<SimpleOption[]>({
    queryKey: ['orgunits-filter'],
    queryFn: () => apiClient.get<SimpleOption[]>('/organization/org-units').then(r => r.data),
  })

  const { data: designations = [] } = useQuery<SimpleOption[]>({
    queryKey: ['designations-filter'],
    queryFn: () => apiClient.get<{ id: number; title: string }[]>('/employees/designations').then(r =>
      r.data.map(d => ({ id: d.id, name: d.title }))
    ),
  })

  const deleteMut = useMutation({
    mutationFn: employeeApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  })

  const handleSearch = () => setApplied({ ...draft })

  const handleClear = () => {
    setDraft({})
    setApplied({})
  }

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete employee "${name}"? This cannot be undone.`)) return
    deleteMut.mutate(id)
  }

  const columns = [
    {
      key: 'staffNo',
      header: 'Staff No',
      render: (row: EmployeeListDto) => (
        <span className="font-mono text-xs text-slate-300">{row.staffNo}</span>
      ),
    },
    {
      key: 'epfNo',
      header: 'EPF No',
      render: (row: EmployeeListDto) => (
        <span className="font-mono text-xs text-slate-400">{row.epfNo ?? '—'}</span>
      ),
    },
    {
      key: 'nameWithInitials',
      header: 'Name With Initials',
      render: (row: EmployeeListDto) => (
        <span className="text-white font-medium">{row.nameWithInitials}</span>
      ),
    },
    {
      key: 'fullName',
      header: 'Full Name',
      render: (row: EmployeeListDto) => (
        <span className="text-slate-300">{row.fullName}</span>
      ),
    },
    {
      key: 'designationTitle',
      header: 'Designation',
      render: (row: EmployeeListDto) => (
        <span className="text-slate-400 text-sm">{row.designationTitle ?? '—'}</span>
      ),
    },
    {
      key: 'orgUnitName',
      header: 'Assigned Unit',
      render: (row: EmployeeListDto) => (
        <span className="text-slate-400 text-sm">{row.orgUnitName ?? '—'}</span>
      ),
    },
    {
      key: 'departmentName',
      header: 'Department',
      render: (row: EmployeeListDto) => (
        <span className="text-slate-400 text-sm">{row.departmentName ?? '—'}</span>
      ),
    },
    {
      key: 'isActive',
      header: 'Active',
      render: (row: EmployeeListDto) => (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
          row.isActive
            ? 'bg-emerald-500/20 text-emerald-400'
            : 'bg-slate-500/20 text-slate-400'
        }`}>
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (row: EmployeeListDto) => (
        <div className="flex items-center gap-1 justify-end">
          <button
            onClick={() => { setEditId(row.id); setModalOpen(true) }}
            className="p-1.5 rounded hover:bg-navy-700 text-slate-400 hover:text-white transition-colors"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => handleDelete(row.id, row.fullName)}
            className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className='bg-navy-900 rounded-xl border border-navy-700 p-5'>
        <div className='flex items-center justify-between mb-5'>
          <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Employees</h2>
          <button
            onClick={() => { setEditId(null); setModalOpen(true) }}
            className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'
          >
            <Plus size={15} />
            New Employee
          </button>
        </div>

      {/* Filters bar */}
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400">Department</label>
            <select
              value={draft.departmentId ?? ''}
              onChange={e => setDraft(d => ({ ...d, departmentId: e.target.value ? Number(e.target.value) : undefined }))}
              className="rounded bg-navy-800 border border-navy-700 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-600 min-w-[140px]"
            >
              <option value="">Select Department</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400">Org Unit</label>
            <select
              value={draft.orgUnitId ?? ''}
              onChange={e => setDraft(d => ({ ...d, orgUnitId: e.target.value ? Number(e.target.value) : undefined }))}
              className="rounded bg-navy-800 border border-navy-700 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-600 min-w-[140px]"
            >
              <option value="">Select Org Unit</option>
              {orgUnits.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400">Designation</label>
            <select
              value={draft.designationId ?? ''}
              onChange={e => setDraft(d => ({ ...d, designationId: e.target.value ? Number(e.target.value) : undefined }))}
              className="rounded bg-navy-800 border border-navy-700 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-600 min-w-[140px]"
            >
              <option value="">Select Designation</option>
              {designations.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400">Status</label>
            <select
              value={draft.isActive === undefined ? '' : draft.isActive ? 'active' : 'inactive'}
              onChange={e => setDraft(d => ({
                ...d,
                isActive: e.target.value === '' ? undefined : e.target.value === 'active',
              }))}
              className="rounded bg-navy-800 border border-navy-700 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-600 min-w-[120px]"
            >
              <option value="">Select Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button
            onClick={handleClear}
            className="flex items-center gap-1.5 rounded bg-navy-800 border border-navy-700 px-3 py-1.5 text-sm text-slate-300 hover:text-white hover:bg-navy-700 transition-colors"
          >
            <X size={13} />
            Clear Filters
          </button>
          <button
            onClick={handleSearch}
            className="flex items-center gap-1.5 rounded bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-sm text-white font-medium transition-colors"
          >
            <Search size={13} />
            Search
          </button>
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={employees}
        isLoading={isLoading}
        rowKey={r => r.id}
      />

      {/* Modal */}
      {modalOpen && (
        <EmployeeFormModal
          employeeId={editId}
          onClose={() => { setModalOpen(false); setEditId(null) }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['employees'] })
            setModalOpen(false)
            setEditId(null)
          }}
        />
      )}
      </div>
    </>
  )
}
