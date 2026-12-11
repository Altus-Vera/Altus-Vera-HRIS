import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getLifecycleApplications,
  getLifecycleApplicationById,
  createLifecycleApplication,
  updateLifecycleApplication,
  deleteLifecycleApplication,
  getLifecycleApplicationTypes,
  getLifecycleReasons,
  LifecycleApplicationListDto,
} from '../api/lifecycleApi';
import { employeeApi } from '@/features/employees/api/employeeApi';
import { ChangesEditor, type ChangeRow } from './ChangesEditor';

const inp = 'form-control';
const lbl = 'form-label';

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    Pending:  'bg-warning-soft text-warning',
    Approved: 'bg-success-soft text-success',
    Rejected: 'bg-danger-soft text-danger',
  };
  return <span className={`text-xs px-2 py-0.5 rounded font-medium ${map[status] ?? ''}`}>{status}</span>;
};

// â"€â"€ Application Form Modal â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

function AppFormModal({ open, onClose, existing }: {
  open: boolean;
  onClose: () => void;
  existing?: LifecycleApplicationListDto;
}) {
  const qc = useQueryClient();
  const { data: types = [] } = useQuery({ queryKey: ['lifecycle-app-types'], queryFn: getLifecycleApplicationTypes });
  const { data: reasons = [] } = useQuery({ queryKey: ['lifecycle-reasons'], queryFn: getLifecycleReasons });
  const { data: employees = [] } = useQuery({ queryKey: ['employees-simple'], queryFn: () => employeeApi.getAll() });

  const [form, setForm] = useState({
    employeeId: existing?.employeeId?.toString() ?? '',
    typeId: existing?.typeId?.toString() ?? '',
    reasonId: existing?.reasonId?.toString() ?? '',
    date: existing?.date ?? '',
    effectiveDate: existing?.effectiveDate ?? '',
    notes: '',
  });
  const [changes, setChanges] = useState<ChangeRow[]>([]);
  const [error, setError] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId: Number(form.employeeId),
        typeId: Number(form.typeId),
        reasonId: Number(form.reasonId),
        date: form.date,
        effectiveDate: form.effectiveDate,
        notes: form.notes || undefined,
        changes: changes.filter(c => c.fieldName && c.newValue !== ''),
      };
      return existing
        ? updateLifecycleApplication(existing.id, payload).then(() => {})
        : createLifecycleApplication(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lifecycle-applications'] }); onClose(); },
    onError: (e: { response?: { data?: { errors?: string[] } } }) => setError(e.response?.data?.errors?.join(' ') ?? 'Failed to save.'),
  });

  const isValid = form.employeeId && form.typeId && form.reasonId && form.date && form.effectiveDate;

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit Application' : 'New Lifecycle Application'}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Employee <span className="text-danger">*</span></label>
            <select className={inp} value={form.employeeId} onChange={set('employeeId')}>
              <option value="">Select Employee</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Application Type <span className="text-danger">*</span></label>
            <select className={inp} value={form.typeId} onChange={set('typeId')}>
              <option value="">Select type…</option>
              {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Reason <span className="text-danger">*</span></label>
            <select className={inp} value={form.reasonId} onChange={set('reasonId')}>
              <option value="">Select reason…</option>
              {reasons.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.date} onChange={set('date')} />
          </div>
          <div>
            <label className={lbl}>Effective Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.effectiveDate} onChange={set('effectiveDate')} />
          </div>
        </div>
        <div>
          <label className={lbl}>Notes</label>
          <textarea className={inp} rows={3} value={form.notes} onChange={set('notes')} placeholder="Optional notes…" />
        </div>
        {!existing && <ChangesEditor rows={changes} onChange={setChanges} />}
        {error && <p className="text-danger text-xs">{error}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!isValid || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// â"€â"€ Detail Modal â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

function AppDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { data } = useQuery({ queryKey: ['lifecycle-app', id], queryFn: () => getLifecycleApplicationById(id) });
  if (!data) return null;

  return (
    <Modal open onClose={onClose} title="Application Details">
      <div className="space-y-4 text-sm">
        <div className="grid grid-cols-2 gap-3">
          {[
            ['Employee', data.employeeName],
            ['Type', data.typeName],
            ['Reason', data.reasonName],
            ['Date', data.date],
            ['Effective Date', data.effectiveDate],
            ['Status', data.status],
          ].map(([k, v]) => (
            <div key={k}>
              <span className="text-muted">{k}</span>
              <div className="text-heading mt-0.5">{k === 'Status' ? statusBadge(v) : v}</div>
            </div>
          ))}
        </div>
        {data.notes && <div><span className="text-muted">Notes</span><p className="text-heading mt-0.5">{data.notes}</p></div>}
        {data.approvedBy && (
          <div className="bg-success-soft border border-success/30 rounded-lg p-3">
            <p className="text-success text-xs">Approved by {data.approvedBy} on {new Date(data.approvedAt!).toLocaleDateString()}</p>
          </div>
        )}
        {data.rejectionReason && (
          <div className="bg-danger-soft border border-danger/30 rounded-lg p-3">
            <p className="text-danger text-xs">Rejected: {data.rejectionReason}</p>
          </div>
        )}
        {data.changes.length > 0 && (
          <div>
            <p className="text-body font-medium mb-2">Change Log</p>
            <div className="space-y-1">
              {data.changes.map(c => (
                <div key={c.id} className="badge flex gap-2 bg-subtle border border-line">
                  <span className="text-muted w-28 shrink-0">{c.fieldName}</span>
                  <span className="text-danger line-through">{c.oldValue ?? '—'}</span>
                  <span className="text-muted">â†'</span>
                  <span className="text-success">{c.newValue ?? '—'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

// â"€â"€ Main Page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

export function LifecycleApplicationsPage() {
  const qc = useQueryClient();
  const { data: apps = [] } = useQuery({ queryKey: ['lifecycle-applications'], queryFn: () => getLifecycleApplications() });

  const [modal, setModal] = useState<{ open: boolean; row?: LifecycleApplicationListDto }>({ open: false });
  const [detailId, setDetailId] = useState<number | null>(null);

  const del = useMutation({
    mutationFn: (id: number) => deleteLifecycleApplication(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lifecycle-applications'] }),
  });

  const columns = [
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'typeName' as const, label: 'Type' },
    { key: 'reasonName' as const, label: 'Reason' },
    { key: 'date' as const, label: 'Date' },
    { key: 'effectiveDate' as const, label: 'Effective Date' },
    { key: 'status' as const, label: 'Status', render: (v: string) => statusBadge(v) },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LifecycleApplicationListDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setDetailId(row.id)} className="p-1 text-muted hover:text-primary"><Eye size={14} /></button>
          {row.status === 'Pending' && (
            <button onClick={() => setModal({ open: true, row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          )}
          {row.status === 'Pending' && (
            <button onClick={() => { if (confirm('Delete this application?')) del.mutate(row.id); }}
              className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Lifecycle Applications</h1>
        <button onClick={() => setModal({ open: true })}
          className="btn btn-primary">
          <Plus size={15} /> New Application
        </button>
      </div>

      <div className="card p-5">
        <DataTable data={apps} columns={columns} searchKeys={['employeeName', 'typeName', 'reasonName']} />
      </div>

      {modal.open && <AppFormModal open onClose={() => setModal({ open: false })} existing={modal.row} />}
      {detailId !== null && <AppDetailModal id={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
