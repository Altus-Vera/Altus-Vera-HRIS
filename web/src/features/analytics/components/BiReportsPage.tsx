import { useQuery } from '@tanstack/react-query';
import { FileText, ExternalLink } from 'lucide-react';
import { getBiReports } from '../api/analyticsApi';

export function BiReportsPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ['bi-reports'], queryFn: getBiReports });

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold text-heading">Reports</h1>
      <div className="card p-5">
        {isLoading && <p className="px-4 py-6 text-sm text-muted">Loading…</p>}
        {!isLoading && data.length === 0 && <p className="px-4 py-6 text-sm text-muted">No BI reports found.</p>}
        {data.map((r, i) => (
          <div key={r.id} className={['flex items-center justify-between px-4 py-3 text-sm', i > 0 ? 'border-t border-line' : ''].join(' ')}>
            <div className="flex items-center gap-2 text-primary hover:text-primary-hover">
              <FileText size={14} />
              {r.url ? (
                <a href={r.url} target="_blank" rel="noreferrer" className="hover:underline">{r.name}</a>
              ) : (
                <span className="text-body">{r.name}</span>
              )}
            </div>
            {r.url && (
              <a href={r.url} target="_blank" rel="noreferrer" className="text-muted hover:text-primary">
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
