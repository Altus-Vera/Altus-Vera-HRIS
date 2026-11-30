import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getAllowances, createAllowance, updateAllowance, deleteAllowance, AllowanceDto } from '../../api/payrollApi';

const inp = 'form-control';
const lbl = 'form-label';

type FormState = Omit<AllowanceDto, 'id'>;

const defaultForm = (): FormState => ({
  name: '', displaySequence: 0, basis: 'Monthly', type: 'Fixed',
  evaluationMethod: 'Value', deductNoPay: false, considerForBasic: false,
  considerForEPF: false, considerForPayee: false, considerForPayslip: true,
  attendanceAllowance: false, remarks: null,
});

function AllowanceForm({ editing, onDone }: { editing?: AllowanceDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(editing ? { ...editing } : defaultForm());

  const setF = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));
  const setCheck = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.checked }));

  const save = useMutation({
    mutationFn: () => editing
      ? updateAllowance(editing.id, { ...form, displaySequence: Number(form.displaySequence), remarks: form.remarks || null }).then(() => {})
      : createAllowance({ ...form, displaySequence: Number(form.displaySequence), remarks: form.remarks || null }).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-allowances'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Allowances</button>
        <span>/</span>
        <span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>

      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={form.name} onChange={setF('name')} placeholder="e.g. Transport Allowance" />
          </div>
          <div>
            <label className={lbl}>Display Sequence <span className="text-danger">*</span></label>
            <input className={inp} type="number" value={form.displaySequence} onChange={setF('displaySequence')} />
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

        <div className="grid grid-cols-3 gap-4">
          {(
            [
              ['deductNoPay', 'Deduct No Pay'],
              ['considerForBasic', 'Consider For Basic'],
              ['considerForEPF', 'Consider For EPF'],
              ['considerForPayee', 'Consider For Payee'],
              ['considerForPayslip', 'Consider For Payslip'],
              ['attendanceAllowance', 'Attendance Allowance'],
            ] as [keyof FormState, string][]
          ).map(([key, label]) => (
            <div key={key} className="flex items-center gap-2">
              <input type="checkbox" id={key} checked={form[key] as boolean} onChange={setCheck(key)}
                className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
              <label htmlFor={key} className="form-label">{label}</label>
            </div>
          ))}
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

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: AllowanceDto };

export function AllowancesPage() {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({ queryKey: ['payroll-allowances'], queryFn: getAllowances });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const del = useMutation({
    mutationFn: (id: number) => deleteAllowance(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-allowances'] }),
  });

  if (view.mode === 'form') return <AllowanceForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'basis' as const, label: 'Basis' },
    { key: 'type' as const, label: 'Type' },
    { key: 'considerForBasic' as const, label: 'Consider For Basic', render: (v: boolean) => v ? 'Yes' : '—' },
    { key: 'considerForEPF' as const, label: 'Consider For EPF', render: (v: boolean) => v ? 'Yes' : '—' },
    { key: 'deductNoPay' as const, label: 'Deduct No Pay', render: (v: boolean) => v ? 'Yes' : '—' },
    { key: 'considerForPayslip' as const, label: 'Consider For PaySlip', render: (v: boolean) => v ? 'Yes' : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: AllowanceDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this allowance?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <h1 className='text-2xl font-bold text-heading'>Allowances</h1>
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
