import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, ExternalLink } from 'lucide-react';
import { getBiDashboards } from '../api/analyticsApi';

export function BiDashboardsPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ['bi-dashboards'], queryFn: getBiDashboards });

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold text-heading">BI Dashboards</h1>
      <div className="card p-5">
        {isLoading && <p className="px-4 py-6 text-sm text-muted">Loading…</p>}
        {!isLoading && data.length === 0 && <p className="px-4 py-6 text-sm text-muted">No BI dashboards found.</p>}
        {data.map((d, i) => (
          <div key={d.id} className={['flex items-center justify-between px-4 py-3 text-sm', i > 0 ? 'border-t border-line' : ''].join(' ')}>
            <div className="flex items-center gap-2">
              <LayoutDashboard size={14} className="text-primary shrink-0" />
              {d.url ? (
                <a href={d.url} target="_blank" rel="noreferrer" className="text-primary hover:text-primary-hover hover:underline">{d.name}</a>
              ) : (
                <span className="text-body">{d.name}</span>
              )}
            </div>
            {d.url && (
              <a href={d.url} target="_blank" rel="noreferrer" className="text-muted hover:text-primary">
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
