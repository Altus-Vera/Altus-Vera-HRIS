import LookupPage from './LookupPage';
import { benefitTypeApi } from '../../api/lookupApi';
import type { BenefitTypeDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

const columns: Column<BenefitTypeDto>[] = [
  { key: 'code', header: 'Code', render: r => <span className="font-mono text-sm">{r.code}</span> },
  { key: 'name', header: 'Name', render: r => r.name },
  {
    key: 'isActive', header: 'Active', render: r => (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${r.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-500/20 text-slate-400'}`}>
        {r.isActive ? 'Active' : 'Inactive'}
      </span>
    )
  },
];

export default function BenefitTypesPage() {
  return (
    <LookupPage<BenefitTypeDto>
      title="Benefit Types"
      queryKey="benefit-types"
      fetchFn={benefitTypeApi.getAll}
      createFn={(d) => benefitTypeApi.create(d.code!, d.name!, d.isActive ?? true)}
      updateFn={(id, d) => benefitTypeApi.update(id, d.code!, d.name!, d.isActive ?? true)}
      deleteFn={benefitTypeApi.remove}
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
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={v.isActive ?? true} onChange={e => onChange({ ...v, isActive: e.target.checked })}
              className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600 focus:ring-blue-500" />
            <span className="text-sm font-medium text-slate-300">Active</span>
          </label>
        </div>
      )}
      emptyForm={{ code: '', name: '', isActive: true }}
    />
  );
}
