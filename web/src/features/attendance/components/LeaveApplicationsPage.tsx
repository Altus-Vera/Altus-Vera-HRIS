import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, XCircle } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getLeaves, applyLeave, cancelLeave,
  LEAVE_TYPES, LeaveApplicationDto,
} from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

const statusColor: Record<string, string> = {
  Pending:   'bg-warning-soft text-warning',
  Approved:  'bg-success-soft text-success',
  Rejected:  'bg-danger-soft text-danger',
  Cancelled: 'bg-subtle text-muted',
};

function ApplyLeaveModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees-simple'], queryFn: () => employeeApi.getAll() });
  const [form, setForm] = useState({ employeeId: '', leaveType: 'Annual', startDate: '', endDate: '', reason: '' });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => applyLeave({ ...form, employeeId: Number(form.employeeId) }).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leaves'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title="Apply for Leave" size="lg">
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
            <label className={lbl}>Leave Type <span className="text-danger">*</span></label>
            <select className={inp} value={form.leaveType} onChange={set('leaveType')}>
              {LEAVE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Start Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.startDate} onChange={set('startDate')} />
          </div>
          <div>
            <label className={lbl}>End Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.endDate} onChange={set('endDate')} />
          </div>
        </div>
        <div>
          <label className={lbl}>Reason <span className="text-danger">*</span></label>
          <textarea className={inp} rows={3} value={form.reason} onChange={set('reason')} placeholder="Reason for leave…" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.startDate || !form.endDate || !form.reason || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Submitting…' : 'Submit'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function LeaveApplicationsPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const { data: leaves = [] } = useQuery({
    queryKey: ['leaves', statusFilter],
    queryFn: () => getLeaves(statusFilter || undefined),
  });
  const [applyModal, setApplyModal] = useState(false);

  const cancel = useMutation({
    mutationFn: (id: number) => cancelLeave(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });

  const columns = [
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'leaveType' as const, label: 'Type' },
    { key: 'startDate' as const, label: 'From' },
    { key: 'endDate' as const, label: 'To' },
    { key: 'days' as const, label: 'Days' },
    { key: 'reason' as const, label: 'Reason' },
    { key: 'status' as const, label: 'Status', render: (v: string) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${statusColor[v] ?? ''}`}>{v}</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LeaveApplicationDto) => row.status === 'Pending' ? (
        <button onClick={() => { if (confirm('Cancel this leave?')) cancel.mutate(row.id); }}
          className="btn btn-secondary btn-sm hover:text-danger">
          <XCircle size={12} /> Cancel
        </button>
      ) : null,
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">Leave Applications</h1>
        <button onClick={() => setApplyModal(true)}
          className="btn btn-primary">
          <Plus size={15} /> Apply for Leave
        </button>
      </div>

      <div className="flex gap-2">
        {['', 'Pending', 'Approved', 'Rejected', 'Cancelled'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`btn btn-secondary btn-sm ${statusFilter === s ? 'bg-primary border-primary text-white' : 'border-line-strong text-muted hover:text-heading hover:bg-subtle'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="card p-5">
        <DataTable data={leaves} columns={columns} searchKeys={['employeeName', 'leaveType', 'reason']} />
      </div>

      {applyModal && <ApplyLeaveModal open onClose={() => setApplyModal(false)} />}
    </div>
  );
}
