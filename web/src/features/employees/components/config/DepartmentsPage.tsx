import { useQuery } from '@tanstack/react-query';
import LookupPage from './LookupPage';
import { departmentApi } from '../../api/lookupApi';
import type { DepartmentDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';
import { apiClient } from '@/services/api/client';

interface OrgUnitOption { id: number; name: string; }

const columns: Column<DepartmentDto>[] = [
  { key: 'name', header: 'Name', render: r => r.name },
  { key: 'orgUnitName', header: 'Company / Org Unit', render: r => r.orgUnitName ?? '—' },
];

export default function DepartmentsPage() {
  const { data: orgUnits = [] } = useQuery<OrgUnitOption[]>({
    queryKey: ['org-units-simple'],
    queryFn: () => apiClient.get<OrgUnitOption[]>('/api/v1/orgunits').then(r => r.data),
  });

  const { data: depts = [] } = useQuery<DepartmentDto[]>({
    queryKey: ['departments'],
    queryFn: departmentApi.getAll,
  });

  return (
    <LookupPage<DepartmentDto>
      title="Departments"
      queryKey="departments"
      fetchFn={departmentApi.getAll}
      createFn={(d) => departmentApi.create(d.name!, d.orgUnitId, d.parentDepartmentId)}
      updateFn={(id, d) => departmentApi.update(id, d.name!, d.orgUnitId, d.parentDepartmentId)}
      deleteFn={departmentApi.remove}
      columns={columns}
      renderForm={(v, onChange) => (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input type="text" value={v.name ?? ''} onChange={e => onChange({ ...v, name: e.target.value })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company / Org Unit</label>
            <select value={v.orgUnitId ?? ''} onChange={e => onChange({ ...v, orgUnitId: e.target.value ? +e.target.value : undefined })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500">
              <option value="">— None —</option>
              {orgUnits.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Parent Department</label>
            <select value={v.parentDepartmentId ?? ''} onChange={e => onChange({ ...v, parentDepartmentId: e.target.value ? +e.target.value : undefined })}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500">
              <option value="">— None —</option>
              {depts.filter(d => d.id !== (v as DepartmentDto).id).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
      )}
      emptyForm={{ name: '', orgUnitId: undefined, parentDepartmentId: undefined }}
    />
  );
}
