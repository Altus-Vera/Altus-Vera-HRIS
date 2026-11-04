import LookupPage from './LookupPage';
import { lookupApi } from '../../api/lookupApi';
import type { LookupDto } from '../../api/lookupApi';
import type { Column } from '@/components/ui/DataTable';

const nameCol: Column<LookupDto>[] = [
  { key: 'name', header: 'Name', render: r => r.name },
];

const nameForm = (v: Partial<LookupDto>, onChange: (x: Partial<LookupDto>) => void) => (
  <div>
    <label className="block text-sm font-medium text-slate-300 mb-1">Name <span className="text-red-400">*</span></label>
    <input
      type="text"
      value={v.name ?? ''}
      onChange={e => onChange({ ...v, name: e.target.value })}
      className="w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>
);

function makeSimplePage(title: string, endpoint: string) {
  return function SimplePage() {
    return (
      <LookupPage<LookupDto>
        title={title}
        queryKey={endpoint}
        fetchFn={() => lookupApi.getList(endpoint)}
        createFn={(d) => lookupApi.create(endpoint, d.name!)}
        updateFn={(id, d) => lookupApi.update(endpoint, id, d.name!)}
        deleteFn={(id) => lookupApi.remove(endpoint, id)}
        columns={nameCol}
        renderForm={nameForm}
        emptyForm={{ name: '' }}
      />
    );
  };
}

export const CategoriesPage = makeSimplePage('Employee Categories', 'employee-categories');
export const NationalitiesPage = makeSimplePage('Nationalities', 'nationalities');
export const RacesPage = makeSimplePage('Races', 'races');
export const ReligionsPage = makeSimplePage('Religions', 'religions');
export const RelationshipsPage = makeSimplePage('Relationships', 'relationships');
export const ExpertiseDomainsPage = makeSimplePage('Expertise Domains', 'expertise-domains');
export const MembershipTypesPage = makeSimplePage('Membership Types', 'membership-types');
export const QualificationTypesPage = makeSimplePage('Qualification Types', 'qualification-types');
export const QualificationStatusesPage = makeSimplePage('Qualification Statuses', 'qualification-statuses');
export const RecreationalActivityCategoriesPage = makeSimplePage('Recreational Activity Categories', 'recreational-activity-categories');
export const MemberStatusDescriptionsPage = makeSimplePage('Member Status Descriptions', 'member-status-descriptions');
export const AssetTypesPage = makeSimplePage('Asset Types', 'employee-asset-types');
export const RequestTypesPage = makeSimplePage('Request Types', 'employee-request-types');
export const MembershipInstitutesPage = makeSimplePage('Membership Institutes', 'membership-institutes');
