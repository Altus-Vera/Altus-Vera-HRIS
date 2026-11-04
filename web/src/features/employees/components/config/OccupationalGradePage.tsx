import LookupPage from './LookupPage';
import { occupationalGradeApi } from '../../api/lookupApi';
import type { OccupationalGradeDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

const columns: Column<OccupationalGradeDto>[] = [
  { key: 'code', header: 'Code', render: r => <span className="font-mono text-sm">{r.code}</span> },
  { key: 'name', header: 'Name', render: r => r.name },
];

export default function OccupationalGradePage() {
  return (
    <LookupPage<OccupationalGradeDto>
      title="Occupational Grade Descriptions"
      queryKey="occupational-grade-descriptions"
      fetchFn={occupationalGradeApi.getAll}
      createFn={(d) => occupationalGradeApi.create(d.code!, d.name!)}
      updateFn={(id, d) => occupationalGradeApi.update(id, d.code!, d.name!)}
      deleteFn={occupationalGradeApi.remove}
      columns={columns}
      renderForm={(v, onChange) => (
        <div className="space-y-3">
          <div>
            <label className={lbl}>Code <span className="text-red-400">*</span></label>
            <input type="text" value={v.code ?? ''} onChange={e => onChange({ ...v, code: e.target.value })} className={inp} />
          </div>
          <div>
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })} className={inp} />
          </div>
        </div>
      )}
      emptyForm={{ code: '', name: '' }}
    />
  );
}
