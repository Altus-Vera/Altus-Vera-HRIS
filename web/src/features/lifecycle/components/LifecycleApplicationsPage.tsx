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

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    Pending:  'bg-yellow-500/20 text-yellow-400',
    Approved: 'bg-emerald-500/20 text-emerald-400',
    Rejected: 'bg-red-500/20 text-red-400',
  };
  return <span className={`text-xs px-2 py-0.5 rounded font-medium ${map[status] ?? ''}`}>{status}</span>;
};

// ── Application Form Modal ────────────────────────────────────────────────────

function AppFormModal({ open, onClose, existing }: {
  open: boolean;
  onClose: () => void;
  existing?: LifecycleApplicationListDto;
}) {
  const qc = useQueryClient();
  const { data: types = [] } = useQuery({ queryKey: ['lifecycle-app-types'], queryFn: getLifecycleApplicationTypes });
  const { data: reasons = [] } = useQuery({ queryKey: ['lifecycle-reasons'], queryFn: getLifecycleReasons });

  const [form, setForm] = useState({
    employeeId: existing?.employeeId?.toString() ?? '',
    typeId: existing?.typeId?.toString() ?? '',
    reasonId: existing?.reasonId?.toString() ?? '',
    date: existing?.date ?? '',
    effectiveDate: existing?.effectiveDate ?? '',
    notes: '',
  });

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
      };
      return existing
        ? updateLifecycleApplication(existing.id, payload).then(() => {})
        : createLifecycleApplication(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lifecycle-applications'] }); onClose(); },
  });

  const isValid = form.employeeId && form.typeId && form.reasonId && form.date && form.effectiveDate;

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit Application' : 'New Lifecycle Application'}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Employee ID <span className="text-red-400">*</span></label>
            <input className={inp} type="number" value={form.employeeId} onChange={set('employeeId')} placeholder="Employee ID" />
          </div>
          <div>
            <label className={lbl}>Application Type <span className="text-red-400">*</span></label>
            <select className={inp} value={form.typeId} onChange={set('typeId')}>
              <option value="">Select type…</option>
              {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Reason <span className="text-red-400">*</span></label>
            <select className={inp} value={form.reasonId} onChange={set('reasonId')}>
              <option value="">Select reason…</option>
              {reasons.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.date} onChange={set('date')} />
          </div>
          <div>
            <label className={lbl}>Effective Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.effectiveDate} onChange={set('effectiveDate')} />
          </div>
        </div>
        <div>
          <label className={lbl}>Notes</label>
          <textarea className={inp} rows={3} value={form.notes} onChange={set('notes')} placeholder="Optional notes…" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!isValid || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Detail Modal ──────────────────────────────────────────────────────────────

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
              <span className="text-slate-400">{k}</span>
              <div className="text-white mt-0.5">{k === 'Status' ? statusBadge(v) : v}</div>
            </div>
          ))}
        </div>
        {data.notes && <div><span className="text-slate-400">Notes</span><p className="text-white mt-0.5">{data.notes}</p></div>}
        {data.approvedBy && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
            <p className="text-emerald-400 text-xs">Approved by {data.approvedBy} on {new Date(data.approvedAt!).toLocaleDateString()}</p>
          </div>
        )}
        {data.rejectionReason && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
            <p className="text-red-400 text-xs">Rejected: {data.rejectionReason}</p>
          </div>
        )}
        {data.changes.length > 0 && (
          <div>
            <p className="text-slate-300 font-medium mb-2">Change Log</p>
            <div className="space-y-1">
              {data.changes.map(c => (
                <div key={c.id} className="flex gap-2 text-xs bg-navy-800 border border-navy-700 rounded px-3 py-2">
                  <span className="text-slate-400 w-28 shrink-0">{c.fieldName}</span>
                  <span className="text-red-400 line-through">{c.oldValue ?? '—'}</span>
                  <span className="text-slate-500">→</span>
                  <span className="text-emerald-400">{c.newValue ?? '—'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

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
          <button onClick={() => setDetailId(row.id)} className="p-1 text-slate-400 hover:text-blue-400"><Eye size={14} /></button>
          {row.status === 'Pending' && (
            <button onClick={() => setModal({ open: true, row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          )}
          {row.status === 'Pending' && (
            <button onClick={() => { if (confirm('Delete this application?')) del.mutate(row.id); }}
              className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Lifecycle Applications</h1>
        <button onClick={() => setModal({ open: true })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New Application
        </button>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={apps} columns={columns} searchKeys={['employeeName', 'typeName', 'reasonName']} />
      </div>

      {modal.open && <AppFormModal open onClose={() => setModal({ open: false })} existing={modal.row} />}
      {detailId !== null && <AppDetailModal id={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
