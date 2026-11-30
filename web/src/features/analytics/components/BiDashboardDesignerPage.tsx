import { ExternalLink, PenSquare } from 'lucide-react';

export function BiDashboardDesignerPage() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">BI Dashboard Designer</h1>
        <a
          href="/api/analytics/bi-dashboard-designer"
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary"
        >
          <ExternalLink size={14} /> Open Designer
        </a>
      </div>
      <div className="card flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-full bg-subtle border border-line-strong flex items-center justify-center">
          <PenSquare size={28} className="text-primary" />
        </div>
        <div className="text-center">
          <p className="text-heading font-medium">BI Dashboard Designer</p>
          <p className="text-sm text-muted mt-1">The dashboard designer opens in a full-screen environment.<br />Click "Open Designer" to launch it.</p>
        </div>
        <a
          href="/api/analytics/bi-dashboard-designer"
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary mt-2"
        >
          <ExternalLink size={14} /> Open Designer
        </a>
      </div>
    </div>
  );
}
