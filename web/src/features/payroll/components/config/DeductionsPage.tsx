import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getDeductions, createDeduction, updateDeduction, deleteDeduction, DeductionDto } from '../../api/payrollApi';

const inp = 'form-control';
const lbl = 'form-label';

type FormState = Omit<DeductionDto, 'id'>;

const defaultForm = (): FormState => ({
  name: '', basis: 'Monthly', type: 'Fixed',
  evaluationMethod: 'Value', considerForPayslip: true, remarks: null,
});

function DeductionForm({ editing, onDone }: { editing?: DeductionDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(editing ? { ...editing } : defaultForm());

  const setF = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => editing
      ? updateDeduction(editing.id, { ...form, remarks: form.remarks || null }).then(() => {})
      : createDeduction({ ...form, remarks: form.remarks || null }).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-deductions'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Deductions</button>
        <span>/</span>
        <span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>

      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={form.name} onChange={setF('name')} placeholder="e.g. Medical Deduction" />
          </div>
          <div>
            <label className={lbl}>Basis <span className="text-danger">*</span></label>
            <select className={inp} value={form.basis} onChange={setF('basis')}>
              <option value="Monthly">Monthly</option>
              <option value="Daily">Daily</option>
            </select>
          </div>
          <div>
            <label className={lbl}>Type <span className="text-danger">*</span></label>
            <select className={inp} value={form.type} onChange={setF('type')}>
              <option value="Fixed">Fixed</option>
              <option value="Variable">Variable</option>
            </select>
          </div>
          <div>
            <label className={lbl}>Evaluation Method <span className="text-danger">*</span></label>
            <select className={inp} value={form.evaluationMethod} onChange={setF('evaluationMethod')}>
              <option value="Value">Value</option>
              <option value="Formula">Formula</option>
            </select>
          </div>
          <div>
            <label className={lbl}>Remarks</label>
            <input className={inp} value={form.remarks ?? ''} onChange={setF('remarks')} placeholder="Optional" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="cfs" checked={form.considerForPayslip}
            onChange={e => setForm(f => ({ ...f, considerForPayslip: e.target.checked }))}
            className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
          <label htmlFor="cfs" className="form-label">Consider For Payslip</label>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.name || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: DeductionDto };

export function DeductionsPage() {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({ queryKey: ['payroll-deductions'], queryFn: getDeductions });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const del = useMutation({
    mutationFn: (id: number) => deleteDeduction(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-deductions'] }),
  });

  if (view.mode === 'form') return <DeductionForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'basis' as const, label: 'Basis' },
    { key: 'type' as const, label: 'Type' },
    { key: 'considerForPayslip' as const, label: 'Consider For PaySlip', render: (v: boolean) => v ? 'Yes' : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: DeductionDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this deduction?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <h1 className='text-2xl font-bold text-heading'>Deductions</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className='btn btn-primary btn-sm'>
          <Plus size={15} /> New
        </button>
      </div>
      <div className='card p-6'>
        <DataTable data={items} columns={columns} searchKeys={['name', 'basis', 'type']} />
      </div>
    </div>
  );
}
