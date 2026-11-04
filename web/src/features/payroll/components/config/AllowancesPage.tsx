import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getAllowances, createAllowance, updateAllowance, deleteAllowance, AllowanceDto } from '../../api/payrollApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Allowances</button>
        <span>/</span>
        <span className="text-white">{editing ? 'Edit' : 'New'}</span>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input className={inp} value={form.name} onChange={setF('name')} placeholder="e.g. Transport Allowance" />
          </div>
          <div>
            <label className={lbl}>Display Sequence <span className="text-red-400">*</span></label>
            <input className={inp} type="number" value={form.displaySequence} onChange={setF('displaySequence')} />
          </div>
          <div>
            <label className={lbl}>Basis <span className="text-red-400">*</span></label>
            <select className={inp} value={form.basis} onChange={setF('basis')}>
              <option value="Monthly">Monthly</option>
              <option value="Daily">Daily</option>
            </select>
          </div>
          <div>
            <label className={lbl}>Type <span className="text-red-400">*</span></label>
            <select className={inp} value={form.type} onChange={setF('type')}>
              <option value="Fixed">Fixed</option>
              <option value="Variable">Variable</option>
            </select>
          </div>
          <div>
            <label className={lbl}>Evaluation Method <span className="text-red-400">*</span></label>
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
                className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
              <label htmlFor={key} className="text-sm text-slate-300">{label}</label>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.name || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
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
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this allowance?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Allowances</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={items} columns={columns} searchKeys={['name', 'basis', 'type']} />
      </div>
    </div>
  );
}
