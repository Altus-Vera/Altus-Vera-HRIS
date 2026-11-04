import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getVariableDeductionEntries, createVariableDeductionEntry, updateVariableDeductionEntry, deleteVariableDeductionEntry,
  getDeductions, VariableDeductionEntryDto, MONTHS, YEARS,
} from '../api/payrollApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const fInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

type FormState = { employeeId: string; deductionId: string; year: string; month: string; amount: string };

function VarDeductionForm({ editing, onDone }: { editing?: VariableDeductionEntryDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: deductions = [] } = useQuery({ queryKey: ['payroll-deductions'], queryFn: getDeductions });
  const now = new Date();
  const [form, setForm] = useState<FormState>({
    employeeId: editing?.employeeId?.toString() ?? '',
    deductionId: editing?.deductionId?.toString() ?? '',
    year: editing?.year?.toString() ?? now.getFullYear().toString(),
    month: editing?.month?.toString() ?? (now.getMonth() + 1).toString(),
    amount: editing?.amount?.toString() ?? '',
  });
  const setF = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = { deductionId: parseInt(form.deductionId), year: parseInt(form.year), month: parseInt(form.month), amount: parseFloat(form.amount) };
      return editing
        ? updateVariableDeductionEntry(editing.id, payload).then(() => {})
        : createVariableDeductionEntry({ employeeId: parseInt(form.employeeId), ...payload }).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-var-deductions'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Variable Deductions</button>
        <span>/</span><span className="text-white">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Employee <span className="text-red-400">*</span></label>
            <select className={inp} value={form.employeeId} onChange={setF('employeeId')} disabled={!!editing}>
              <option value="">Select Employee</option>
              {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Deduction <span className="text-red-400">*</span></label>
            <select className={inp} value={form.deductionId} onChange={setF('deductionId')}>
              <option value="">Select Deduction</option>
              {deductions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Year <span className="text-red-400">*</span></label>
            <select className={inp} value={form.year} onChange={setF('year')}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Month <span className="text-red-400">*</span></label>
            <select className={inp} value={form.month} onChange={setF('month')}>
              {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Amount <span className="text-red-400">*</span></label>
            <input className={inp} type="number" step="0.01" value={form.amount} onChange={setF('amount')} placeholder="0.00" />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.deductionId || !form.amount || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: VariableDeductionEntryDto };

export function VariableDeductionsPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [submitted, setSubmitted] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: items = [] } = useQuery({
    queryKey: ['payroll-var-deductions', from, to],
    queryFn: () => getVariableDeductionEntries({ from, to }),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteVariableDeductionEntry(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-var-deductions'] }),
  });

  if (view.mode === 'form') return <VarDeductionForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const monthName = (m: number) => MONTHS.find(x => x.v === m)?.l?.slice(0, 3) ?? m;

  const columns = [
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'deductionName' as const, label: 'Deduction' },
    { key: 'year' as const, label: 'Year' },
    { key: 'month' as const, label: 'Month', render: (v: number) => monthName(v) },
    { key: 'amount' as const, label: 'Amount', render: (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2 }) },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: VariableDeductionEntryDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this entry?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Variable Deductions</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Start Date</label>
          <input className={fInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">End Date</label>
          <input className={fInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <button onClick={() => setSubmitted(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">Submit</button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={items} columns={columns} searchKeys={['employeeName', 'employeeNo', 'deductionName']} />
      </div>
    </div>
  );
}
