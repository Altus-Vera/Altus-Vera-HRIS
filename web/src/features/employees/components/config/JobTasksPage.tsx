import LookupPage from './LookupPage';
import { jobTaskApi } from '../../api/lookupApi';
import type { JobTaskDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })} className={inp} />
          </div>
          <div>
            <label className={lbl}>Short Code</label>
            <input type="text" value={v.shortCode ?? ''} onChange={e => onChange({ ...v, shortCode: e.target.value })} className={inp} />
          </div>
        </div>
      )}
      emptyForm={{ name: '', shortCode: '' }}
    />
  );
}
