import LookupPage from './LookupPage';
import { gradeApi } from '../../api/lookupApi';
import type { GradeDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })} className={inp} />
          </div>
          <div>
            <label className={lbl}>Ranking Order</label>
            <input type="number" value={v.rankingOrder ?? 0} onChange={e => onChange({ ...v, rankingOrder: +e.target.value })} className={inp} />
          </div>
        </div>
      )}
      emptyForm={{ name: '', rankingOrder: 0 }}
    />
  );
}
