import { useQuery } from '@tanstack/react-query';
import LookupPage from './LookupPage';
import { recreationalActivityApi, lookupApi } from '../../api/lookupApi';
import type { RecreationalActivityDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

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
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select value={v.categoryId ?? ''} onChange={e => onChange({ ...v, categoryId: e.target.value ? +e.target.value : undefined })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500">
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
