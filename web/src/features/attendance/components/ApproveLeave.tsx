import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, XCircle } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getLeaves, approveLeave, rejectLeave, LeaveApplicationDto } from '../api/attendanceApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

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
            className="btn btn-sm bg-success-soft text-success hover:brightness-95 text-success">
            <CheckCircle size={13} /> Approve
          </button>
          <button onClick={() => setRejectModal({ open: true, id: row.id })}
            className="btn btn-sm bg-danger-soft text-danger hover:brightness-95 text-danger">
            <XCircle size={13} /> Reject
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold text-heading">Approve Leave</h1>
      <div className="card p-5">
        <DataTable data={leaves} columns={columns} searchKeys={['employeeName', 'leaveType']} />
      </div>

      <Modal open={rejectModal.open} onClose={() => setRejectModal({ open: false })} title="Reject Leave Application">
        <div className="space-y-4">
          <div>
            <label className={lbl}>Rejection Reason <span className="text-danger">*</span></label>
            <textarea className={inp} rows={3} value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)} placeholder="State the reason for rejection…" />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setRejectModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => reject.mutate()} disabled={!rejectionReason.trim() || reject.isPending}
              className="btn btn-danger">
              {reject.isPending ? 'Rejecting…' : 'Reject'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
