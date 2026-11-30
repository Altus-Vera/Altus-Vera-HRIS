import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getLoanTypes, createLoanType, updateLoanType, deleteLoanType, LoanTypeDto } from '../../api/payrollApi';

const inp = 'form-control';
const lbl = 'form-label';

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
          <label className={lbl}>Name <span className="text-danger">*</span></label>
          <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Personal Loan" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!name || save.isPending}
            className="btn btn-primary">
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
          <button onClick={() => setModal({ open: true, editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this loan type?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold text-heading'>Loan Types</h1>
          <button onClick={() => setModal({ open: true })}
            className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={types} columns={columns} searchKeys={['name']} />
        </div>
      </div>
      {modal.open && <LoanTypeModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </>
  );
}
