import LookupPage from './LookupPage';
import { benefitTypeApi } from '../../api/lookupApi';
import type { BenefitTypeDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const columns: Column<BenefitTypeDto>[] = [
  { key: 'code', header: 'Code', render: r => <span className="font-mono text-sm">{r.code}</span> },
  { key: 'name', header: 'Name', render: r => r.name },
  {
    key: 'isActive', header: 'Active', render: r => (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${r.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Code <span className="text-red-500">*</span></label>
            <input type="text" value={v.code ?? ''} onChange={e => onChange({ ...v, code: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={v.isActive ?? true} onChange={e => onChange({ ...v, isActive: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-navy-600 focus:ring-navy-500" />
            <span className="text-sm font-medium text-gray-700">Active</span>
          </label>
        </div>
      )}
      emptyForm={{ code: '', name: '', isActive: true }}
    />
  );
}
