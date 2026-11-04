import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, XCircle } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getLeaves, applyLeave, cancelLeave,
  LEAVE_TYPES, LeaveApplicationDto,
} from '../api/attendanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

const statusColor: Record<string, string> = {
  Pending:   'bg-yellow-500/20 text-yellow-400',
  Approved:  'bg-emerald-500/20 text-emerald-400',
  Rejected:  'bg-red-500/20 text-red-400',
  Cancelled: 'bg-slate-500/20 text-slate-400',
};

function ApplyLeaveModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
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
            <label className={lbl}>Employee ID <span className="text-red-400">*</span></label>
            <input className={inp} type="number" value={form.employeeId} onChange={set('employeeId')} placeholder="Employee ID" />
          </div>
          <div>
            <label className={lbl}>Leave Type <span className="text-red-400">*</span></label>
            <select className={inp} value={form.leaveType} onChange={set('leaveType')}>
              {LEAVE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Start Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.startDate} onChange={set('startDate')} />
          </div>
          <div>
            <label className={lbl}>End Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.endDate} onChange={set('endDate')} />
          </div>
        </div>
        <div>
          <label className={lbl}>Reason <span className="text-red-400">*</span></label>
          <textarea className={inp} rows={3} value={form.reason} onChange={set('reason')} placeholder="Reason for leave…" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.startDate || !form.endDate || !form.reason || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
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
          className="flex items-center gap-1 px-2 py-1 text-xs text-slate-400 hover:text-red-400 border border-navy-600 rounded">
          <XCircle size={12} /> Cancel
        </button>
      ) : null,
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Leave Applications</h1>
        <button onClick={() => setApplyModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> Apply for Leave
        </button>
      </div>

      <div className="flex gap-2">
        {['', 'Pending', 'Approved', 'Rejected', 'Cancelled'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${statusFilter === s ? 'bg-blue-600 border-blue-600 text-white' : 'border-navy-600 text-slate-400 hover:text-white hover:bg-navy-800'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={leaves} columns={columns} searchKeys={['employeeName', 'leaveType', 'reason']} />
      </div>

      {applyModal && <ApplyLeaveModal open onClose={() => setApplyModal(false)} />}
    </div>
  );
}
