import LookupPage from './LookupPage';
import { occupationalGradeApi } from '../../api/lookupApi';
import type { OccupationalGradeDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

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
            <label className="block text-sm font-medium text-gray-700 mb-1">Code <span className="text-red-500">*</span></label>
            <input type="text" value={v.code ?? ''} onChange={e => onChange({ ...v, code: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
        </div>
      )}
      emptyForm={{ code: '', name: '' }}
    />
  );
}
