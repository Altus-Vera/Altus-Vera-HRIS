import LookupPage from '@/features/employees/components/config/LookupPage';
import {
  getLifecycleReasons,
  createLifecycleReason,
  updateLifecycleReason,
  deleteLifecycleReason,
} from '../../api/lifecycleApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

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
          <label className={lbl}>Name <span className="text-danger">*</span></label>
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
