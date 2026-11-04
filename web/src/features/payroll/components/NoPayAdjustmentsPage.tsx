import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getNoPayAdjustments, createNoPayAdjustment, updateNoPayAdjustment, deleteNoPayAdjustment,
  NoPayAdjustmentDto, MONTHS, YEARS,
} from '../api/payrollApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const fInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

type FormState = { employeeId: string; year: string; month: string; numberOfDays: string; remarks: string };

function NoPayAdjustmentForm({ editing, onDone }: { editing?: NoPayAdjustmentDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const now = new Date();
  const [form, setForm] = useState<FormState>({
    employeeId: editing?.employeeId?.toString() ?? '',
    year: editing?.year?.toString() ?? now.getFullYear().toString(),
    month: editing?.month?.toString() ?? (now.getMonth() + 1).toString(),
    numberOfDays: editing?.numberOfDays?.toString() ?? '',
    remarks: editing?.remarks ?? '',
  });
  const setF = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = { employeeId: parseInt(form.employeeId), year: parseInt(form.year), month: parseInt(form.month), numberOfDays: parseFloat(form.numberOfDays), remarks: form.remarks || null };
      return editing ? updateNoPayAdjustment(editing.id, payload).then(() => {}) : createNoPayAdjustment(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-no-pay-adj'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">No Pay Adjustments</button>
        <span>/</span><span className="text-white">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <label className={lbl}>Employee <span className="text-red-400">*</span></label>
            <select className={inp} value={form.employeeId} onChange={setF('employeeId')}>
              <option value="">Select Employee</option>
              {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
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
            <label className={lbl}>Number Of Days <span className="text-red-400">*</span></label>
            <input className={inp} type="number" step="0.5" value={form.numberOfDays} onChange={setF('numberOfDays')} placeholder="e.g. 1" />
          </div>
          <div>
            <label className={lbl}>Remarks</label>
            <input className={inp} value={form.remarks} onChange={setF('remarks')} placeholder="Optional" />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.year || !form.month || !form.numberOfDays || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: NoPayAdjustmentDto };

export function NoPayAdjustmentsPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [submitted, setSubmitted] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: items = [] } = useQuery({
    queryKey: ['payroll-no-pay-adj', from, to],
    queryFn: () => getNoPayAdjustments({ from, to }),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteNoPayAdjustment(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-no-pay-adj'] }),
  });

  if (view.mode === 'form') return <NoPayAdjustmentForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const monthName = (m: number) => MONTHS.find(x => x.v === m)?.l ?? m;

  const columns = [
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee Name' },
    { key: 'year' as const, label: 'Year' },
    { key: 'month' as const, label: 'Month', render: (v: number) => monthName(v) },
    { key: 'numberOfDays' as const, label: 'Number Of Days' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: NoPayAdjustmentDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this adjustment?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">No Pay Adjustments</h1>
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
        <button onClick={() => setSubmitted(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">Search</button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={items} columns={columns} searchKeys={['employeeName', 'employeeNo']} />
      </div>
    </div>
  );
}
