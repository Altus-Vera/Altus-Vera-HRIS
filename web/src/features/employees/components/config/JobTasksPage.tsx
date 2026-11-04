import LookupPage from './LookupPage';
import { jobTaskApi } from '../../api/lookupApi';
import type { JobTaskDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const columns: Column<JobTaskDto>[] = [
  { key: 'name', header: 'Name', render: r => r.name },
  { key: 'shortCode', header: 'Short Code', render: r => r.shortCode ?? '—' },
];

export default function JobTasksPage() {
  return (
    <LookupPage<JobTaskDto>
      title="Job Tasks"
      queryKey="job-tasks"
      fetchFn={jobTaskApi.getAll}
      createFn={(d) => jobTaskApi.create(d.name!, d.shortCode)}
      updateFn={(id, d) => jobTaskApi.update(id, d.name!, d.shortCode)}
      deleteFn={jobTaskApi.remove}
      columns={columns}
      renderForm={(v, onChange) => (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Short Code</label>
            <input type="text" value={v.shortCode ?? ''} onChange={e => onChange({ ...v, shortCode: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
        </div>
      )}
      emptyForm={{ name: '', shortCode: '' }}
    />
  );
}
