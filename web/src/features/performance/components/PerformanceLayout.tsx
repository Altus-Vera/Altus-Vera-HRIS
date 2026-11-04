import { Outlet } from 'react-router-dom';

export default function PerformanceLayout() {
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto bg-navy-950">
        <Outlet />
      </div>
    </div>
  );
}
