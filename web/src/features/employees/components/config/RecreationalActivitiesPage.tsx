import { useQuery } from '@tanstack/react-query';
import LookupPage from './LookupPage';
import { recreationalActivityApi, lookupApi } from '../../api/lookupApi';
import type { RecreationalActivityDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

const columns: Column<RecreationalActivityDto>[] = [
  { key: 'name', header: 'Name', render: r => r.name },
  { key: 'categoryName', header: 'Category', render: r => r.categoryName ?? '—' },
];

export default function RecreationalActivitiesPage() {
  const { data: categories = [] } = useQuery({
    queryKey: ['recreational-activity-categories'],
    queryFn: () => lookupApi.getList('recreational-activity-categories'),
  });

  return (
    <LookupPage<RecreationalActivityDto>
      title="Recreational Activities"
      queryKey="recreational-activities"
      fetchFn={recreationalActivityApi.getAll}
      createFn={(d) => recreationalActivityApi.create(d.name!, d.categoryId)}
      updateFn={(id, d) => recreationalActivityApi.update(id, d.name!, d.categoryId)}
      deleteFn={recreationalActivityApi.remove}
      columns={columns}
      renderForm={(v, onChange) => (
        <div className="space-y-3">
          <div>
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })} className={inp} />
          </div>
          <div>
            <label className={lbl}>Category</label>
            <select value={v.categoryId ?? ''} onChange={e => onChange({ ...v, categoryId: e.target.value ? +e.target.value : undefined })} className={inp}>
              <option value="">— None —</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
      )}
      emptyForm={{ name: '', categoryId: undefined }}
    />
  );
}
