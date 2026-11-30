import { ExternalLink, Pencil } from 'lucide-react';

export function ReportDesignerPage() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">Report Designer</h1>
        <a
          href="/api/analytics/report-designer"
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary"
        >
          <ExternalLink size={14} /> Open Designer
        </a>
      </div>
      <div className="card flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-full bg-subtle border border-line-strong flex items-center justify-center">
          <Pencil size={28} className="text-primary" />
        </div>
        <div className="text-center">
          <p className="text-heading font-medium">Report Designer</p>
          <p className="text-sm text-muted mt-1">The report designer opens in a full-screen environment.<br />Click "Open Designer" to launch it.</p>
        </div>
        <a
          href="/api/analytics/report-designer"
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
