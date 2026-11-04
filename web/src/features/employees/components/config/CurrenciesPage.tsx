import LookupPage from './LookupPage';
import { currencyApi } from '../../api/lookupApi';
import type { LookupWithCodeDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const columns: Column<LookupWithCodeDto>[] = [
  { key: 'name', header: 'Name', render: r => r.name },
  { key: 'code', header: 'Code', render: r => <span className="font-mono text-sm">{r.code}</span> },
];

export default function CurrenciesPage() {
  return (
    <LookupPage<LookupWithCodeDto>
      title="Currencies"
      queryKey="currencies"
      fetchFn={currencyApi.getAll}
      createFn={(d) => currencyApi.create(d.name!, d.code!)}
      updateFn={(id, d) => currencyApi.update(id, d.name!, d.code!)}
      deleteFn={currencyApi.remove}
      columns={columns}
      renderForm={(v, onChange) => (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Code <span className="text-red-500">*</span></label>
            <input type="text" value={v.code ?? ''} onChange={e => onChange({ ...v, code: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" placeholder="e.g. USD" />
          </div>
        </div>
      )}
      emptyForm={{ name: '', code: '' }}
    />
  );
}
