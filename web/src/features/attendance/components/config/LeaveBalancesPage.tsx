import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getLeaveBalances, setLeaveBalance, LEAVE_TYPES } from '../../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'form-control';
const lbl = 'form-label';

function SetBalanceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const currentYear = new Date().getFullYear();
  const { data: employees = [] } = useQuery({ queryKey: ['employees-simple'], queryFn: () => employeeApi.getAll() });
  const [form, setForm] = useState({ employeeId: '', year: String(currentYear), leaveType: 'Annual', entitled: '' });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => setLeaveBalance({ employeeId: Number(form.employeeId), year: Number(form.year), leaveType: form.leaveType, entitled: Number(form.entitled) }).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave-balances'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title="Set Leave Balance">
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
            <label className={lbl}>Year <span className="text-danger">*</span></label>
            <input className={inp} type="number" value={form.year} onChange={set('year')} min="2000" max="2100" />
          </div>
          <div>
            <label className={lbl}>Leave Type <span className="text-danger">*</span></label>
            <select className={inp} value={form.leaveType} onChange={set('leaveType')}>
              {LEAVE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Entitled Days <span className="text-danger">*</span></label>
            <input className={inp} type="number" step="0.5" value={form.entitled} onChange={set('entitled')} placeholder="e.g. 14" />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.entitled || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function LeaveBalancesPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const { data: balances = [] } = useQuery({ queryKey: ['leave-balances', year], queryFn: () => getLeaveBalances(undefined, year) });
  const [addModal, setAddModal] = useState(false);

  const columns = [
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'leaveType' as const, label: 'Leave Type' },
    { key: 'entitled' as const, label: 'Entitled', render: (v: number) => `${v} days` },
    { key: 'used' as const, label: 'Used', render: (v: number) => <span className="text-danger">{v} days</span> },
    { key: 'pending' as const, label: 'Pending', render: (v: number) => <span className="text-warning">{v} days</span> },
    { key: 'remaining' as const, label: 'Remaining', render: (v: number) => <span className={v > 0 ? 'text-success' : 'text-danger'}>{v} days</span> },
  ];

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-4'>
            <h1 className='text-2xl font-bold text-heading'>Leave Balances</h1>
            <div className='flex items-center gap-2'>
              <button onClick={() => setYear(y => y - 1)} className='btn btn-secondary btn-sm'>&#8249;</button>
              <span className='text-heading font-medium w-12 text-center'>{year}</span>
              <button onClick={() => setYear(y => y + 1)} className='btn btn-secondary btn-sm'>&#8250;</button>
            </div>
          </div>
          <button onClick={() => setAddModal(true)}
            className='btn btn-primary btn-sm'>
            <Plus size={15} /> Set Balance
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={balances} columns={columns} searchKeys={['employeeName', 'leaveType']} />
        </div>
      </div>
      {addModal && <SetBalanceModal open onClose={() => setAddModal(false)} />}
    </>
  );
}
