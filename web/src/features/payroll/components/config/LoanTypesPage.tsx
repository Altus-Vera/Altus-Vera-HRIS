import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getLoanTypes, createLoanType, updateLoanType, deleteLoanType, LoanTypeDto } from '../../api/payrollApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

function LoanTypeModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: LoanTypeDto }) {
  const qc = useQueryClient();
  const [name, setName] = useState(editing?.name ?? '');

  const save = useMutation({
    mutationFn: () => editing ? updateLoanType(editing.id, name).then(() => {}) : createLoanType(name).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-loan-types'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit Loan Type' : 'Add Loan Type'}>
      <div className="space-y-4">
        <div>
          <label className={lbl}>Name <span className="text-red-400">*</span></label>
          <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Personal Loan" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!name || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function LoanTypesPage() {
  const qc = useQueryClient();
  const { data: types = [] } = useQuery({ queryKey: ['payroll-loan-types'], queryFn: getLoanTypes });
  const [modal, setModal] = useState<{ open: boolean; editing?: LoanTypeDto }>({ open: false });

  const del = useMutation({
    mutationFn: (id: number) => deleteLoanType(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-loan-types'] }),
  });

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LoanTypeDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this loan type?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='bg-navy-900 rounded-xl border border-navy-700 p-5'>
        <div className='flex items-center justify-between mb-5'>
          <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Loan Types</h2>
          <button onClick={() => setModal({ open: true })}
            className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={types} columns={columns} searchKeys={['name']} />
      </div>
      {modal.open && <LoanTypeModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </>
  );
}
