import LookupPage from './LookupPage';
import { benefitTypeApi } from '../../api/lookupApi';
import type { BenefitTypeDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

const columns: Column<BenefitTypeDto>[] = [
  { key: 'code', header: 'Code', render: r => <span className="font-mono text-sm">{r.code}</span> },
  { key: 'name', header: 'Name', render: (v) => v },
  {
    key: 'isActive', header: 'Active', render: r => (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${r.isActive ? 'bg-success-soft text-success' : 'bg-subtle text-muted'}`}>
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
            <label className={lbl}>Code <span className="text-danger">*</span></label>
            <input type="text" value={v.code ?? ''} onChange={e => onChange({ ...v, code: e.target.value })} className={inp} />
          </div>
          <div>
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })} className={inp} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={v.isActive ?? true} onChange={e => onChange({ ...v, isActive: e.target.checked })}
              className="w-4 h-4 rounded border-line-strong bg-input text-primary focus:ring-primary" />
            <span className="text-sm font-medium text-body">Active</span>
          </label>
        </div>
      )}
      emptyForm={{ code: '', name: '', isActive: true }}
    />
  );
}
