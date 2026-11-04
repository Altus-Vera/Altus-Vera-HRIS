import LookupPage from './LookupPage';
import { gradeApi } from '../../api/lookupApi';
import type { GradeDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const columns: Column<GradeDto>[] = [
  { key: 'name', header: 'Name', render: r => r.name },
  { key: 'rankingOrder', header: 'Ranking Order', render: r => r.rankingOrder },
];

export default function GradesPage() {
  return (
    <LookupPage<GradeDto>
      title="Grades"
      queryKey="grades"
      fetchFn={gradeApi.getAll}
      createFn={(d) => gradeApi.create(d.name!, d.rankingOrder ?? 0)}
      updateFn={(id, d) => gradeApi.update(id, d.name!, d.rankingOrder ?? 0)}
      deleteFn={gradeApi.remove}
      columns={columns}
      renderForm={(v, onChange) => (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ranking Order</label>
            <input type="number" value={v.rankingOrder ?? 0} onChange={e => onChange({ ...v, rankingOrder: +e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
        </div>
      )}
      emptyForm={{ name: '', rankingOrder: 0 }}
    />
  );
}
