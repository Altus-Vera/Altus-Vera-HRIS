import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getApprovedNoPay } from '../api/payrollApi';

const fInp = 'form-control';

export function ApprovedNoPayPage() {
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [submitted, setSubmitted] = useState(true);

  const { data: items = [] } = useQuery({
    queryKey: ['payroll-approved-no-pay', from, to],
    queryFn: () => getApprovedNoPay({ from, to }),
    enabled: submitted,
  });

  const columns = [
    { key: 'date' as const, label: 'Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee Name' },
    { key: 'noPayDays' as const, label: 'No Pay Days' },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">Approved No Pay</h1>
        <button className="btn btn-green">
          <Check size={15} /> Approve
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Start Date</label>
          <input className={fInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">End Date</label>
          <input className={fInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <button onClick={() => setSubmitted(true)} className="btn btn-primary">Search</button>
      </div>
      <div className="card p-5">
        <DataTable data={items} columns={columns} searchKeys={['employeeName', 'employeeNo']} />
      </div>
    </div>
  );
}
