import { useQuery } from '@tanstack/react-query';
import { FileText, ExternalLink } from 'lucide-react';
import { getBiReports } from '../api/analyticsApi';

export function BiReportsPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ['bi-reports'], queryFn: getBiReports });

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold text-white">Reports</h1>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        {isLoading && <p className="px-4 py-6 text-sm text-slate-500">Loading…</p>}
        {!isLoading && data.length === 0 && <p className="px-4 py-6 text-sm text-slate-500">No BI reports found.</p>}
        {data.map((r, i) => (
          <div key={r.id} className={['flex items-center justify-between px-4 py-3 text-sm', i > 0 ? 'border-t border-navy-700' : ''].join(' ')}>
            <div className="flex items-center gap-2 text-blue-400 hover:text-blue-300">
              <FileText size={14} />
              {r.url ? (
                <a href={r.url} target="_blank" rel="noreferrer" className="hover:underline">{r.name}</a>
              ) : (
                <span className="text-slate-300">{r.name}</span>
              )}
            </div>
            {r.url && (
              <a href={r.url} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-blue-400">
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
