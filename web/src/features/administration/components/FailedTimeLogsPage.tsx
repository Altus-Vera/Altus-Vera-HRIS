import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, RefreshCw } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getFailedTimeLogs, reprocessFailedTimeLogs, FailedTimeLogDto } from '../api/administrationApi';

const inp = 'form-control';

export function FailedTimeLogsPage() {
  const qc = useQueryClient();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filter, setFilter] = useState<{ start?: string; end?: string }>({});

  const { data = [], isLoading } = useQuery({
    queryKey: ['failed-time-logs', filter.start, filter.end],
    queryFn: () => getFailedTimeLogs(filter.start, filter.end),
  });

  const reprocess = useMutation({
    mutationFn: () => reprocessFailedTimeLogs(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['failed-time-logs'] }),
  });

  const handleSubmit = () => setFilter({ start: startDate || undefined, end: endDate || undefined });

  const columns = [
    { key: 'dateTime' as const, label: 'Datetime', render: (v: string) => v ? new Date(v).toLocaleString() : '—' },
    { key: 'machineNumber' as const, label: 'Machine Number', render: (v: string | null) => v ?? '—' },
    { key: 'enrollNumber' as const, label: 'Enrol Number', render: (v: string | null) => v ?? '—' },
    { key: 'verifyMode' as const, label: 'Verify Mode', render: (v: string | null) => v ?? '—' },
    { key: 'dutyMode' as const, label: 'Duty Mode', render: (v: string | null) => v ?? '—' },
    { key: 'deviceSerial' as const, label: 'Device Serial', render: (v: string | null) => v ?? '—' },
    { key: 'errorMessage' as const, label: 'Error Message', render: (v: string | null) => v ? <span className="text-danger">{v}</span> : '—' },
    { key: 'enteredDate' as const, label: 'Entered Date', render: (v: string | null) => v ? new Date(v).toLocaleString() : '—' },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <h1 className='text-2xl font-bold text-heading'>Failed Time Logs</h1>
        <button onClick={() => reprocess.mutate()} disabled={reprocess.isPending}
          className='btn btn-sm bg-warning text-white hover:brightness-95'>
          <RefreshCw size={14} className={reprocess.isPending ? 'animate-spin' : ''} />
          {reprocess.isPending ? 'Processing…' : 'Reprocess'}
        </button>
      </div>
      <div className='card p-6'>

        <div className='flex flex-wrap items-end gap-3 bg-subtle border border-line rounded-lg p-4 mb-4'>
          <div>
            <label className='form-label'>Start Date</label>
            <input type='date' className={inp} value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className='form-label'>End Date</label>
            <input type='date' className={inp} value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <button onClick={handleSubmit} className='btn btn-primary btn-sm'>
            <Search size={14} /> Submit
          </button>
        </div>

        <DataTable<FailedTimeLogDto> data={data} columns={columns} isLoading={isLoading} searchKeys={['machineNumber', 'enrollNumber', 'errorMessage']} />
      </div>
    </div>
  );
}
