import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react'
import { employeeApi, EmployeeListDto } from '../api/employeeApi'
import { DataTable } from '@/components/ui/DataTable'
import EmployeeFormModal from './EmployeeFormModal'

type Filters = {
  departmentId?: number
  subDepartmentId?: number
  orgUnitId?: number
  designationId?: number
  isActive?: boolean | undefined
  search?: string
}

export default function EmployeeListPage() {
  const qc = useQueryClient()

  const [draft, setDraft]     = useState<Filters>({})
  const [applied, setApplied] = useState<Filters>({})
  const [search, setSearch]   = useState('')
  const [pageSize, setPageSize] = useState(25)
  const [modalOpen, setModalOpen]   = useState(false)
  const [editId, setEditId]         = useState<number | null>(null)

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees', applied],
    queryFn: () => employeeApi.getAll({
      search:          applied.search,
      departmentId:    applied.departmentId,
      subDepartmentId: applied.subDepartmentId,
      orgUnitId:       applied.orgUnitId,
      designationId:   applied.designationId,
      isActive:        applied.isActive,
    }),
  })

  const deleteMut = useMutation({
    mutationFn: employeeApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  })

  const handleSearch = () =>
    setApplied({ ...draft, search: search || undefined })

  const handleClear = () => {
    setDraft({})
    setSearch('')
    setApplied({})
  }

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete employee "${name}"? This cannot be undone.`)) return
    deleteMut.mutate(id)
  }

  const shown = employees.slice(0, pageSize)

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
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Employees</h1>
        <button
          onClick={() => { setEditId(null); setModalOpen(true) }}
          className="flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-sm font-medium transition-colors"
        >
          <Plus size={15} />
          New Employee
        </button>
      </div>

      {/* Filters bar — matches old system */}
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400">Department</label>
            <select
              value={draft.departmentId ?? ''}
              onChange={e => setDraft(d => ({ ...d, departmentId: e.target.value ? Number(e.target.value) : undefined }))}
              className="rounded bg-navy-800 border border-navy-700 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-600 min-w-[140px]"
            >
              <option value="">All</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400">Subdepartment</label>
            <select
              value={draft.subDepartmentId ?? ''}
              onChange={e => setDraft(d => ({ ...d, subDepartmentId: e.target.value ? Number(e.target.value) : undefined }))}
              className="rounded bg-navy-800 border border-navy-700 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-600 min-w-[140px]"
            >
              <option value="">All</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400">Org Unit</label>
            <select
              value={draft.orgUnitId ?? ''}
              onChange={e => setDraft(d => ({ ...d, orgUnitId: e.target.value ? Number(e.target.value) : undefined }))}
              className="rounded bg-navy-800 border border-navy-700 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-600 min-w-[140px]"
            >
              <option value="">All</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400">Designation</label>
            <select
              value={draft.designationId ?? ''}
              onChange={e => setDraft(d => ({ ...d, designationId: e.target.value ? Number(e.target.value) : undefined }))}
              className="rounded bg-navy-800 border border-navy-700 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-600 min-w-[140px]"
            >
              <option value="">All</option>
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
              <option value="">All</option>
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

      {/* Table controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <span>Display</span>
          <select
            value={pageSize}
            onChange={e => setPageSize(Number(e.target.value))}
            className="rounded bg-navy-800 border border-navy-700 px-2 py-1 text-sm text-white focus:outline-none"
          >
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <span>records per page</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="rounded bg-navy-800 border border-navy-700 pl-8 pr-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-600 w-48"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={shown}
        isLoading={isLoading}
        rowKey={r => r.id}
      />

      <p className="text-xs text-slate-500">
        Showing {shown.length} of {employees.length} employees
      </p>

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
  )
}
