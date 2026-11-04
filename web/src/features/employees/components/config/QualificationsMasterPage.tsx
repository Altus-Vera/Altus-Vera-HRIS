import { useQuery } from '@tanstack/react-query';
import LookupPage from './LookupPage';
import { qualificationMasterApi, lookupApi } from '../../api/lookupApi';
import type { QualificationMasterDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })} className={inp} />
          </div>
          <div>
            <label className={lbl}>Qualification Type</label>
            <select value={v.qualificationTypeId ?? ''} onChange={e => onChange({ ...v, qualificationTypeId: e.target.value ? +e.target.value : undefined })} className={inp}>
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
