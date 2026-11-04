import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, XCircle } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getLeaves, approveLeave, rejectLeave, LeaveApplicationDto } from '../api/attendanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

export function ApproveLeave() {
  const qc = useQueryClient();
  const { data: leaves = [] } = useQuery({
    queryKey: ['leaves', 'Pending'],
    queryFn: () => getLeaves('Pending'),
  });

  const [rejectModal, setRejectModal] = useState<{ open: boolean; id?: number }>({ open: false });
  const [rejectionReason, setRejectionReason] = useState('');

  const approve = useMutation({
    mutationFn: (id: number) => approveLeave(id, 'Admin').then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });

  const reject = useMutation({
    mutationFn: () => rejectLeave(rejectModal.id!, 'Admin', rejectionReason).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leaves'] }); setRejectModal({ open: false }); setRejectionReason(''); },
  });

  const columns = [
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'leaveType' as const, label: 'Type' },
    { key: 'startDate' as const, label: 'From' },
    { key: 'endDate' as const, label: 'To' },
    { key: 'days' as const, label: 'Days' },
    { key: 'reason' as const, label: 'Reason' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LeaveApplicationDto) => (
        <div className="flex items-center gap-2">
          <button onClick={() => { if (confirm('Approve this leave?')) approve.mutate(row.id); }} disabled={approve.isPending}
            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-xs rounded-lg border border-emerald-600/30">
            <CheckCircle size={13} /> Approve
          </button>
          <button onClick={() => setRejectModal({ open: true, id: row.id })}
            className="flex items-center gap-1 px-3 py-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 text-xs rounded-lg border border-red-600/30">
            <XCircle size={13} /> Reject
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold text-white">Approve Leave</h1>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={leaves} columns={columns} searchKeys={['employeeName', 'leaveType']} />
      </div>

      <Modal open={rejectModal.open} onClose={() => setRejectModal({ open: false })} title="Reject Leave Application">
        <div className="space-y-4">
          <div>
            <label className={lbl}>Rejection Reason <span className="text-red-400">*</span></label>
            <textarea className={inp} rows={3} value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)} placeholder="State the reason for rejection…" />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setRejectModal({ open: false })} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
            <button onClick={() => reject.mutate()} disabled={!rejectionReason.trim() || reject.isPending}
              className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50">
              {reject.isPending ? 'Rejecting…' : 'Reject'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
