import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, ExternalLink } from 'lucide-react';
import { getBiDashboards } from '../api/analyticsApi';

export function BiDashboardsPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ['bi-dashboards'], queryFn: getBiDashboards });

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold text-white">BI Dashboards</h1>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        {isLoading && <p className="px-4 py-6 text-sm text-slate-500">Loading…</p>}
        {!isLoading && data.length === 0 && <p className="px-4 py-6 text-sm text-slate-500">No BI dashboards found.</p>}
        {data.map((d, i) => (
          <div key={d.id} className={['flex items-center justify-between px-4 py-3 text-sm', i > 0 ? 'border-t border-navy-700' : ''].join(' ')}>
            <div className="flex items-center gap-2">
              <LayoutDashboard size={14} className="text-blue-400 shrink-0" />
              {d.url ? (
                <a href={d.url} target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300 hover:underline">{d.name}</a>
              ) : (
                <span className="text-slate-300">{d.name}</span>
              )}
            </div>
            {d.url && (
              <a href={d.url} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-blue-400">
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
