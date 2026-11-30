import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, CheckCircle, XCircle } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiClient } from '@/services/api/client';
import { employeeApi } from '../api/employeeApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

export interface PendingChangeDto {
  id: number;
  employeeId: number;
  employeeName: string;
  employeeNo: string;
  fieldName: string;
  currentValue: string | null;
  proposedValue: string;
  requestedBy: string | null;
  requestedAt: string;
  status: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
}

const getPendingChanges = (status?: string) =>
  apiClient.get<PendingChangeDto[]>('/employees/pending-changes', { params: status ? { status } : undefined }).then(r => r.data);
const createPendingChange = (d: object) =>
  apiClient.post('/employees/pending-changes', d).then(r => r.data);
const updatePendingChange = (id: number, d: object) =>
  apiClient.put(`/employees/pending-changes/${id}`, d);
const approvePendingChange = (id: number) =>
  apiClient.post(`/employees/pending-changes/${id}/approve`);
const rejectPendingChange = (id: number, reason: string) =>
  apiClient.post(`/employees/pending-changes/${id}/reject`, { reason });
const deletePendingChange = (id: number) =>
  apiClient.delete(`/employees/pending-changes/${id}`);

const CHANGE_FIELDS = [
  'Designation', 'Department', 'OrgUnit', 'Salary', 'PayGroup',
  'ShiftSchedule', 'PunchMode', 'SupervisorId', 'EmploymentBasis',
  'ProbationStatus', 'ContractExpiry',
];

function PendingChangeForm({ editing, onClose }: { editing?: PendingChangeDto; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [form, setForm] = useState({
    employeeId: editing?.employeeId?.toString() ?? '',
    fieldName: editing?.fieldName ?? '',
    currentValue: editing?.currentValue ?? '',
    proposedValue: editing?.proposedValue ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId: parseInt(form.employeeId),
        fieldName: form.fieldName,
        currentValue: form.currentValue || null,
        proposedValue: form.proposedValue,
      };
      return editing ? updatePendingChange(editing.id, payload).then(() => {}) : createPendingChange(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pending-changes'] }); onClose(); },
  });

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Pending Change' : 'New Pending Change'}>
      <div className="space-y-4">
        <div>
          <label className={lbl}>Employee <span className="text-danger">*</span></label>
          <select className={inp} value={form.employeeId} onChange={set('employeeId')}>
            <option value="">Select Employee</option>
            {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.nameWithInitials} ({e.staffNo})</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Field <span className="text-danger">*</span></label>
          <select className={inp} value={form.fieldName} onChange={set('fieldName')}>
            <option value="">Select field</option>
            {CHANGE_FIELDS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Current Value</label>
          <input className={inp} value={form.currentValue} onChange={set('currentValue')} placeholder="Current value (optional)" />
        </div>
        <div>
          <label className={lbl}>Proposed Value <span className="text-danger">*</span></label>
          <input className={inp} value={form.proposedValue} onChange={set('proposedValue')} placeholder="New value" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()}
            disabled={!form.employeeId || !form.fieldName || !form.proposedValue || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function RejectModal({ item, onClose }: { item: PendingChangeDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const reject = useMutation({
    mutationFn: () => rejectPendingChange(item.id, reason).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pending-changes'] }); onClose(); },
  });
  return (
    <Modal open onClose={onClose} title="Reject Change" size="sm">
      <div className="space-y-4">
        <p className="text-sm text-body">Rejecting: <strong>{item.fieldName}</strong> for {item.employeeName}</p>
        <div>
          <label className={lbl}>Rejection Reason</label>
          <textarea className={inp} rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Enter reason…" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => reject.mutate()} disabled={reject.isPending}
            className="btn btn-danger">
            {reject.isPending ? 'Rejecting…' : 'Reject'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function PendingChangesPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('Pending');
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['pending-changes', statusFilter],
    queryFn: () => getPendingChanges(statusFilter || undefined),
  });
  const [modal, setModal] = useState<{ open: boolean; row?: PendingChangeDto }>({ open: false });
  const [rejectTarget, setRejectTarget] = useState<PendingChangeDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PendingChangeDto | null>(null);

  const approve = useMutation({
    mutationFn: (id: number) => approvePendingChange(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pending-changes'] }),
  });
  const del = useMutation({
    mutationFn: (id: number) => deletePendingChange(id).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pending-changes'] }); setDeleteTarget(null); },
  });

  const statusBadge = (s: string) => {
    const cls = s === 'Approved' ? 'bg-success-soft text-success' : s === 'Rejected' ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning';
    return <span className={`text-xs px-2 py-0.5 rounded font-medium ${cls}`}>{s}</span>;
  };

  const columns = [
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'fieldName' as const, label: 'Field' },
    { key: 'currentValue' as const, label: 'Current', render: (v: string | null) => v ?? '—' },
    { key: 'proposedValue' as const, label: 'Proposed' },
    { key: 'requestedAt' as const, label: 'Requested', render: (v: string) => v?.slice(0, 10) ?? '—' },
    { key: 'status' as const, label: 'Status', render: statusBadge },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: PendingChangeDto) => (
        <div className="flex items-center gap-1">
          {row.status === 'Pending' && (
            <>
              <button onClick={() => approve.mutate(row.id)} className="p-1 text-muted hover:text-success" title="Approve">
                <CheckCircle size={14} />
              </button>
              <button onClick={() => setRejectTarget(row)} className="p-1 text-muted hover:text-danger" title="Reject">
                <XCircle size={14} />
              </button>
              <button onClick={() => setModal({ open: true, row })} className="p-1 text-muted hover:text-primary" title="Edit">
                <Pencil size={14} />
              </button>
            </>
          )}
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-muted hover:text-danger" title="Delete">
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-heading">Pending Changes</h1>
          <button onClick={() => setModal({ open: true })}
            className="btn btn-primary">
            <Plus size={15} /> New Request
          </button>
        </div>
        <div className="flex items-center gap-3">
          <label className="form-label !mb-0 whitespace-nowrap">Status</label>
          <select
            className="form-control"
            value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
        <div className="card p-5">
          <DataTable data={items} columns={columns} isLoading={isLoading} searchKeys={['employeeName', 'employeeNo', 'fieldName']} />
        </div>
      </div>

      {modal.open && <PendingChangeForm editing={modal.row} onClose={() => setModal({ open: false })} />}
      {rejectTarget && <RejectModal item={rejectTarget} onClose={() => setRejectTarget(null)} />}
      <ConfirmDialog
        open={!!deleteTarget}
        message={`Delete pending change for "${deleteTarget?.employeeName}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
        isLoading={del.isPending}
      />
    </>
  );
}
