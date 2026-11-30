import { ExternalLink, LayoutDashboard } from 'lucide-react';

export function DashboardPage() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">Dashboard</h1>
        <a
          href="/api/analytics/dashboard"
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary"
        >
          <ExternalLink size={14} /> Open Dashboard
        </a>
      </div>
      <div className="card flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-full bg-subtle border border-line-strong flex items-center justify-center">
          <LayoutDashboard size={28} className="text-primary" />
        </div>
        <div className="text-center">
          <p className="text-heading font-medium">Main Dashboard</p>
          <p className="text-sm text-muted mt-1">The interactive BI dashboard opens in a full-screen viewer.<br />Click "Open Dashboard" to launch it.</p>
        </div>
        <a
          href="/api/analytics/dashboard"
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary mt-2"
        >
          <ExternalLink size={14} /> Open Dashboard
        </a>
      </div>
    </div>
  );
}
