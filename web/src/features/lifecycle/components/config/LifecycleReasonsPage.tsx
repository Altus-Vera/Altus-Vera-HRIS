import LookupPage from '@/features/employees/components/config/LookupPage';
import {
  getLifecycleReasons,
  createLifecycleReason,
  updateLifecycleReason,
  deleteLifecycleReason,
} from '../../api/lifecycleApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

export function LifecycleReasonsPage() {
  return (
    <LookupPage
      title="Lifecycle Reasons"
      queryKey="lifecycle-reasons"
      fetchFn={getLifecycleReasons}
      createFn={data => createLifecycleReason(data.name!)}
      updateFn={(id, data) => updateLifecycleReason(id, data.name!)}
      deleteFn={deleteLifecycleReason}
      columns={[{ key: 'name', label: 'Name' }]}
      emptyForm={{ name: '' }}
      renderForm={(value, onChange) => (
        <div>
          <label className={lbl}>Name <span className="text-red-400">*</span></label>
          <input
            className={inp}
            value={value.name ?? ''}
            onChange={e => onChange({ ...value, name: e.target.value })}
            placeholder="Reason name"
          />
        </div>
      )}
    />
  );
}
