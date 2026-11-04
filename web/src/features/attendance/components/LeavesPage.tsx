import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Check, X, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getLeaves, applyLeave, approveLeave, rejectLeave, cancelLeave, deleteLeave,
  getLeaveTypes, getLeaveEntitlements,
  LeaveDto,
} from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const dateInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

const STATUS_COLORS: Record<string, string> = {
  Pending: 'bg-yellow-500/20 text-yellow-400',
  Approved: 'bg-emerald-500/20 text-emerald-400',
  Rejected: 'bg-red-500/20 text-red-400',
  Cancelled: 'bg-slate-500/20 text-slate-400',
};

function ApplyLeaveModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: leaveTypes = [] } = useQuery({ queryKey: ['leave-types', true], queryFn: () => getLeaveTypes(true) });

  const [form, setForm] = useState({
    employeeId: '', leaveTypeId: '', date: '',
    leaveDays: '1', coverPersonId: '', reason: '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const { data: entitlements = [] } = useQuery({
    queryKey: ['leave-entitlements', form.employeeId],
    queryFn: () => getLeaveEntitlements({ employeeId: parseInt(form.employeeId) }),
    enabled: !!form.employeeId,
  });

  const save = useMutation({
    mutationFn: () => applyLeave({
      employeeId: parseInt(form.employeeId),
      leaveTypeId: parseInt(form.leaveTypeId),
      date: form.date,
      leaveDays: parseFloat(form.leaveDays),
      coverPersonId: form.coverPersonId ? parseInt(form.coverPersonId) : null,
      reason: form.reason || null,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leaves'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title="Apply Leave" size="lg">
      <div className="space-y-4">
        {form.employeeId && entitlements.length > 0 && (
          <div className="bg-navy-800 border border-navy-600 rounded-lg p-3">
            <p className="text-xs text-slate-400 mb-2">Entitlement Balance</p>
            <div className="flex flex-wrap gap-2">
              {entitlements.map(e => (
                <div key={e.id} className="text-xs bg-navy-700 rounded px-2 py-1">
                  <span className="text-slate-400">{e.leaveTypeName}:</span>
                  <span className="text-white ml-1">{e.daysEntitled} days</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={lbl}>Employee <span className="text-red-400">*</span></label>
            <select className={inp} value={form.employeeId} onChange={set('employeeId')}>
              <option value="">Select Employee</option>
              {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Leave Type <span className="text-red-400">*</span></label>
            <select className={inp} value={form.leaveTypeId} onChange={set('leaveTypeId')}>
              <option value="">Select Type</option>
              {leaveTypes.map(t => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.date} onChange={set('date')} />
          </div>
          <div>
            <label className={lbl}>Leave Days <span className="text-red-400">*</span></label>
            <select className={inp} value={form.leaveDays} onChange={set('leaveDays')}>
              <option value="0.25">¼ Day</option>
              <option value="0.5">½ Day</option>
              <option value="1">1 Day</option>
            </select>
          </div>
          <div>
            <label className={lbl}>Cover Person</label>
            <select className={inp} value={form.coverPersonId} onChange={set('coverPersonId')}>
              <option value="">None</option>
              {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className={lbl}>Reason</label>
            <textarea className={inp} rows={2} value={form.reason} onChange={set('reason')} placeholder="Optional" />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()}
            disabled={!form.employeeId || !form.leaveTypeId || !form.date || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
            {save.isPending ? 'Saving…' : 'Apply'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function RejectModal({ leave, onClose }: { leave: LeaveDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const reject = useMutation({
    mutationFn: () => rejectLeave(leave.id, reason).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leaves'] }); onClose(); },
  });
  return (
    <Modal open onClose={onClose} title="Reject Leave">
      <div className="space-y-4">
        <p className="text-sm text-slate-300">Reject leave for <strong>{leave.employeeName}</strong> on {leave.date}?</p>
        <div>
          <label className={lbl}>Rejection Reason <span className="text-red-400">*</span></label>
          <textarea className={inp} rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Enter reason…" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => reject.mutate()} disabled={!reason || reject.isPending}
            className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50">
            {reject.isPending ? 'Rejecting…' : 'Reject'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function LeavesPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  const monthEnd = today.slice(0, 7) + '-' + new Date(parseInt(today.slice(0, 4)), parseInt(today.slice(5, 7)), 0).getDate();

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(monthEnd);
  const [status, setStatus] = useState('');
  const [submitted, setSubmitted] = useState(true);
  const [applyModal, setApplyModal] = useState(false);
  const [rejectLeaveItem, setRejectLeaveItem] = useState<LeaveDto | null>(null);

  const { data: leaves = [] } = useQuery({
    queryKey: ['leaves', from, to, status],
    queryFn: () => getLeaves({ status: status || undefined, from, to }),
    enabled: submitted,
  });

  const approve = useMutation({
    mutationFn: (id: number) => approveLeave(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });
  const cancel = useMutation({
    mutationFn: (id: number) => cancelLeave(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteLeave(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });

  const columns = [
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'orgUnitName' as const, label: 'Org Unit', render: (v: string | null) => v ?? '—' },
    { key: 'date' as const, label: 'Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'leaveTypeName' as const, label: 'Leave Type' },
    { key: 'leaveDays' as const, label: 'Leave Days' },
    { key: 'status' as const, label: 'Status', render: (v: string) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[v] ?? ''}`}>{v}</span> },
    { key: 'enteredDate' as const, label: 'Entered Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'approvedAt' as const, label: 'Approved/Rejected Date', render: (v: string | null) => v ? v.slice(0, 10) : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LeaveDto) => (
        <div className="flex items-center gap-1">
          {row.status === 'Pending' && (
            <>
              <button onClick={() => approve.mutate(row.id)} title="Approve"
                className="p-1 text-slate-400 hover:text-emerald-400"><Check size={14} /></button>
              <button onClick={() => setRejectLeaveItem(row)} title="Reject"
                className="p-1 text-slate-400 hover:text-red-400"><X size={14} /></button>
            </>
          )}
          {row.status === 'Approved' && (
            <button onClick={() => { if (confirm('Cancel this leave?')) cancel.mutate(row.id); }} title="Cancel"
              className="p-1 text-slate-400 hover:text-yellow-400"><X size={14} /></button>
          )}
          <button onClick={() => { if (confirm('Delete this leave record?')) del.mutate(row.id); }}
            className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Leaves</h1>
        <button onClick={() => setApplyModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Start Date</label>
          <input className={dateInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">End Date</label>
          <input className={dateInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Status</label>
          <select className={dateInp} value={status} onChange={e => { setStatus(e.target.value); setSubmitted(false); }}>
            <option value="">All</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
        <button onClick={() => setSubmitted(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          Submit
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={leaves} columns={columns} searchKeys={['employeeName', 'employeeNo', 'leaveTypeName', 'orgUnitName']} />
      </div>
      {applyModal && <ApplyLeaveModal open onClose={() => setApplyModal(false)} />}
      {rejectLeaveItem && <RejectModal leave={rejectLeaveItem} onClose={() => setRejectLeaveItem(null)} />}
    </div>
  );
}
