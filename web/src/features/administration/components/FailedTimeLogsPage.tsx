import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, RefreshCw } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getFailedTimeLogs, reprocessFailedTimeLogs, FailedTimeLogDto } from '../api/administrationApi';

const inp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';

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
    { key: 'errorMessage' as const, label: 'Error Message', render: (v: string | null) => v ? <span className="text-red-400">{v}</span> : '—' },
    { key: 'enteredDate' as const, label: 'Entered Date', render: (v: string | null) => v ? new Date(v).toLocaleString() : '—' },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Failed Time Logs</h1>
        <button onClick={() => reprocess.mutate()} disabled={reprocess.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          <RefreshCw size={14} className={reprocess.isPending ? 'animate-spin' : ''} />
          {reprocess.isPending ? 'Processing…' : 'Reprocess'}
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3 bg-navy-900 border border-navy-700 rounded-lg p-4">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Start Date</label>
          <input type="date" className={inp} value={startDate} onChange={e => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">End Date</label>
          <input type="date" className={inp} value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
        <button onClick={handleSubmit} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Search size={14} /> Submit
        </button>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable<FailedTimeLogDto> data={data} columns={columns} isLoading={isLoading} searchKeys={['machineNumber', 'enrollNumber', 'errorMessage']} />
      </div>
    </div>
  );
}
