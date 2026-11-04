import { ExternalLink, PenSquare } from 'lucide-react';

export function BiDashboardDesignerPage() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">BI Dashboard Designer</h1>
        <a
          href="/api/analytics/bi-dashboard-designer"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <ExternalLink size={14} /> Open Designer
        </a>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-full bg-navy-800 border border-navy-600 flex items-center justify-center">
          <PenSquare size={28} className="text-blue-400" />
        </div>
        <div className="text-center">
          <p className="text-white font-medium">BI Dashboard Designer</p>
          <p className="text-sm text-slate-400 mt-1">The dashboard designer opens in a full-screen environment.<br />Click "Open Designer" to launch it.</p>
        </div>
        <a
          href="/api/analytics/bi-dashboard-designer"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg mt-2"
        >
          <ExternalLink size={14} /> Open Designer
        </a>
      </div>
    </div>
  );
}
