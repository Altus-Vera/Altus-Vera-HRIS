import LookupPage from './LookupPage';
import { jobTaskApi } from '../../api/lookupApi';
import type { JobTaskDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

const columns: Column<JobTaskDto>[] = [
  { key: 'name', header: 'Name', render: (v) => v },
  { key: 'shortCode', header: 'Short Code', render: (v) => v ?? '—' },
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
            <label className={lbl}>Name <span className="text-danger">*</span></label>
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
