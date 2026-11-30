import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Upload, Download } from 'lucide-react';
import { cn } from '@/lib/utils';

const tabs = [
  { to: '/data-center/import', label: 'Import Data', icon: Upload },
  { to: '/data-center/export', label: 'Export Data', icon: Download },
];

export default function DataCenterLayout() {
  const location = useLocation();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-heading">Data Center</h1>
        <p className="text-sm text-muted">Import and export HR data in bulk</p>
      </div>
      <div className="card overflow-hidden">
        <div className="flex border-b border-line">
          {tabs.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-colors',
                location.pathname.startsWith(to)
                  ? 'border-primary text-heading bg-subtle'
                  : 'border-transparent text-muted hover:text-heading hover:bg-surface-hover'
              )}
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </div>
        <div className="p-5">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
