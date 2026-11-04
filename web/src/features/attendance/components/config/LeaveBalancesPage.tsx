import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getLeaveBalances, setLeaveBalance, LEAVE_TYPES } from '../../api/attendanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

function SetBalanceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const currentYear = new Date().getFullYear();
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
            <label className={lbl}>Employee ID <span className="text-red-400">*</span></label>
            <input className={inp} type="number" value={form.employeeId} onChange={set('employeeId')} placeholder="Employee ID" />
          </div>
          <div>
            <label className={lbl}>Year <span className="text-red-400">*</span></label>
            <input className={inp} type="number" value={form.year} onChange={set('year')} min="2000" max="2100" />
          </div>
          <div>
            <label className={lbl}>Leave Type <span className="text-red-400">*</span></label>
            <select className={inp} value={form.leaveType} onChange={set('leaveType')}>
              {LEAVE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Entitled Days <span className="text-red-400">*</span></label>
            <input className={inp} type="number" step="0.5" value={form.entitled} onChange={set('entitled')} placeholder="e.g. 14" />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.entitled || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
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
    { key: 'used' as const, label: 'Used', render: (v: number) => <span className="text-red-400">{v} days</span> },
    { key: 'pending' as const, label: 'Pending', render: (v: number) => <span className="text-yellow-400">{v} days</span> },
    { key: 'remaining' as const, label: 'Remaining', render: (v: number) => <span className={v > 0 ? 'text-emerald-400' : 'text-red-400'}>{v} days</span> },
  ];

  return (
    <>
      <div className='bg-navy-900 rounded-xl border border-navy-700 p-5'>
        <div className='flex items-center justify-between mb-5'>
          <div className='flex items-center gap-4'>
            <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Leave Balances</h2>
            <div className='flex items-center gap-2'>
              <button onClick={() => setYear(y => y - 1)} className='px-2 py-1 text-slate-400 hover:text-white border border-navy-600 rounded'>‹</button>
              <span className='text-white font-medium w-12 text-center'>{year}</span>
              <button onClick={() => setYear(y => y + 1)} className='px-2 py-1 text-slate-400 hover:text-white border border-navy-600 rounded'>›</button>
            </div>
          </div>
          <button onClick={() => setAddModal(true)}
            className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
            <Plus size={15} /> Set Balance
          </button>
        </div>
        <DataTable data={balances} columns={columns} searchKeys={['employeeName', 'leaveType']} />
      </div>
      {addModal && <SetBalanceModal open onClose={() => setAddModal(false)} />}
    </>
  );
}
