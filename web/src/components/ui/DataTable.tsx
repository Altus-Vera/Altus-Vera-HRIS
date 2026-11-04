import { useState, useMemo } from 'react'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'

export interface Column<T> {
  key: keyof T | string
  label?: string
  header?: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  render?: (value: any, row: T) => React.ReactNode
  sortable?: boolean
}

interface Props<T> {
  data: T[]
  columns: Column<T>[]
  rowKey?: (row: T) => string | number
  searchKeys?: string[]
  isLoading?: boolean
  emptyText?: string
}

const PAGE_SIZES = [10, 25, 50, 100]

export function DataTable<T>({ data, columns, rowKey, searchKeys, isLoading, emptyText = 'No records found' }: Props<T>) {
  const [search, setSearch] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const filtered = useMemo(() => {
    if (!search) return data
    const q = search.toLowerCase()
    const keysToSearch = searchKeys ?? columns.map(c => String(c.key))
    return data.filter(row =>
      keysToSearch.some(k => {
        const val = String((row as Record<string, unknown>)[k] ?? '')
        return val.toLowerCase().includes(q)
      })
    )
  }, [data, search, columns, searchKeys])

  const sorted = useMemo(() => {
    if (!sortKey) return filtered
    return [...filtered].sort((a, b) => {
      const av = String((a as Record<string, unknown>)[sortKey] ?? '')
      const bv = String((b as Record<string, unknown>)[sortKey] ?? '')
      return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
    })
  }, [filtered, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize)

  const handleSort = (key: string) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  const handleSearch = (v: string) => { setSearch(v); setPage(1) }

  return (
    <div className="flex flex-col gap-3">
      {/* Controls */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <span>Display</span>
          <select
            value={pageSize}
            onChange={e => { setPageSize(Number(e.target.value)); setPage(1) }}
            className="bg-navy-800 border border-navy-700 text-white rounded px-2 py-1 text-sm"
          >
            {PAGE_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <span>records</span>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search…"
            className="pl-8 pr-3 py-1.5 bg-navy-800 border border-navy-700 text-white text-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 w-52"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-navy-700">
        <table className="w-full text-sm">
          <thead className="bg-navy-800 text-slate-300">
            <tr>
              {columns.map(col => (
                <th
                  key={String(col.key)}
                  onClick={() => col.sortable !== false && handleSort(String(col.key))}
                  className={`px-4 py-3 text-left font-medium whitespace-nowrap ${col.sortable !== false ? 'cursor-pointer select-none hover:text-white' : ''}`}
                >
                  {col.label ?? col.header}
                  {sortKey === String(col.key) && (
                    <span className="ml-1 text-brand-500">{sortDir === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-700/50">
            {isLoading ? (
              <tr><td colSpan={columns.length} className="text-center py-8 text-slate-500">Loading…</td></tr>
            ) : paginated.length === 0 ? (
              <tr><td colSpan={columns.length} className="text-center py-8 text-slate-500">{emptyText}</td></tr>
            ) : paginated.map((row, ri) => (
              <tr key={rowKey ? rowKey(row) : ri} className="hover:bg-navy-800/50 transition-colors">
                {columns.map(col => (
                  <td key={String(col.key)} className="px-4 py-3 text-slate-300">
                    {col.render ? col.render((row as Record<string, unknown>)[col.key as string], row) : String((row as Record<string, unknown>)[col.key as string] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>
          {sorted.length === 0
            ? 'No entries'
            : `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, sorted.length)} of ${sorted.length} entries`}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-1.5 rounded hover:bg-navy-700 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
            const n = totalPages <= 5 ? i + 1 : Math.max(1, page - 2) + i
            if (n > totalPages) return null
            return (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={`px-3 py-1 rounded text-sm ${n === page ? 'bg-brand-600 text-white' : 'hover:bg-navy-700'}`}
              >
                {n}
              </button>
            )
          })}
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-1.5 rounded hover:bg-navy-700 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
