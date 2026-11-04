import { useQuery } from '@tanstack/react-query';
import LookupPage from './LookupPage';
import { qualificationMasterApi, lookupApi } from '../../api/lookupApi';
import type { QualificationMasterDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const columns: Column<QualificationMasterDto>[] = [
  { key: 'name', header: 'Name', render: r => r.name },
  { key: 'qualificationTypeName', header: 'Qualification Type', render: r => r.qualificationTypeName ?? '—' },
];

export default function QualificationsMasterPage() {
  const { data: types = [] } = useQuery({
    queryKey: ['qualification-types'],
    queryFn: () => lookupApi.getList('qualification-types'),
  });

  return (
    <LookupPage<QualificationMasterDto>
      title="Qualifications"
      queryKey="qualifications-master"
      fetchFn={qualificationMasterApi.getAll}
      createFn={(d) => qualificationMasterApi.create(d.name!, d.qualificationTypeId)}
      updateFn={(id, d) => qualificationMasterApi.update(id, d.name!, d.qualificationTypeId)}
      deleteFn={qualificationMasterApi.remove}
      columns={columns}
      renderForm={(v, onChange) => (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Qualification Type</label>
            <select value={v.qualificationTypeId ?? ''} onChange={e => onChange({ ...v, qualificationTypeId: e.target.value ? +e.target.value : undefined })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500">
              <option value="">— None —</option>
              {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>
      )}
      emptyForm={{ name: '', qualificationTypeId: undefined }}
    />
  );
}
