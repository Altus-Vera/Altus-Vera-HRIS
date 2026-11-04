import { ExternalLink, LayoutDashboard } from 'lucide-react';

export function DashboardPage() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Dashboard</h1>
        <a
          href="/api/analytics/dashboard"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <ExternalLink size={14} /> Open Dashboard
        </a>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-full bg-navy-800 border border-navy-600 flex items-center justify-center">
          <LayoutDashboard size={28} className="text-blue-400" />
        </div>
        <div className="text-center">
          <p className="text-white font-medium">Main Dashboard</p>
          <p className="text-sm text-slate-400 mt-1">The interactive BI dashboard opens in a full-screen viewer.<br />Click "Open Dashboard" to launch it.</p>
        </div>
        <a
          href="/api/analytics/dashboard"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg mt-2"
        >
          <ExternalLink size={14} /> Open Dashboard
        </a>
      </div>
    </div>
  );
}
