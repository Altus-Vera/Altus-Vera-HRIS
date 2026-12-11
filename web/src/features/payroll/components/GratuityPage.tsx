import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { DataTable } from '@/components/ui/DataTable'
import { getGratuity, type GratuityDto } from '../api/payrollApi'

const money = (n: number) => n.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Gratuity due or accrued under the Payment of Gratuity Act No. 12 of 1983. */
export function GratuityPage() {
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10))
  const [query, setQuery] = useState(asOf)
  const { data = [], isLoading } = useQuery({ queryKey: ['payroll-gratuity', query], queryFn: () => getGratuity(query) })
  const total = data.reduce((s, r) => s + r.amount, 0)

  const columns = [
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'company' as const, label: 'Company' },
    { key: 'joinedDate' as const, label: 'Joined' },
    { key: 'completedYears' as const, label: 'Completed Years' },
    { key: 'monthlySalary' as const, label: 'Last Salary', render: (v: number) => money(v) },
    { key: 'eligible' as const, label: 'Eligible', render: (v: boolean, r: GratuityDto) => (v ? 'Yes' : <span className='text-muted'>No — {r.reason}</span>) },
    { key: 'amount' as const, label: 'Gratuity (Rs.)', render: (v: number) => money(v) },
  ]

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold text-heading'>Gratuity</h1>
        <p className='text-sm text-muted mt-1'>
          Payment of Gratuity Act No. 12 of 1983: after 5 completed years, half a month's last salary per year of service
          (14 days' wages per year for daily-paid staff), for companies with 15 or more workmen.
        </p>
      </div>
      <div className='flex flex-wrap items-center gap-3'>
        <label className='form-label !mb-0'>As of</label>
        <input className='form-control w-44' type='date' value={asOf} onChange={e => setAsOf(e.target.value)} />
        <button className='btn btn-primary' onClick={() => setQuery(asOf)}>Calculate</button>
        <span className='text-sm text-muted ml-auto'>Total liability: <strong className='text-heading'>Rs. {money(total)}</strong></span>
      </div>
      <div className='card p-5'>
        {isLoading ? <p className='text-sm text-muted'>Loading…</p> : <DataTable data={data} columns={columns} searchKeys={['employeeName', 'employeeNo', 'company']} />}
      </div>
    </div>
  )
}
