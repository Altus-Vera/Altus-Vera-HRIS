import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getAdvancePayments, createAdvancePayment, updateAdvancePayment, deleteAdvancePayment,
  AdvancePaymentDto,
} from '../api/payrollApi';

const inp = 'form-control';
const lbl = 'form-label';
const fInp = 'form-control';

type FormState = { employeeId: string; date: string; amount: string; remarks: string };

function AdvancePaymentForm({ editing, onDone }: { editing?: AdvancePaymentDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [form, setForm] = useState<FormState>({
    employeeId: editing?.employeeId?.toString() ?? '',
    date: editing?.date ?? new Date().toISOString().slice(0, 10),
    amount: editing?.amount?.toString() ?? '',
    remarks: editing?.remarks ?? '',
  });
  const setF = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      if (editing) {
        return updateAdvancePayment(editing.id, {
          employeeId: parseInt(form.employeeId), date: form.date,
          amount: parseFloat(form.amount), remarks: form.remarks || null,
        }).then(() => {});
      }
      return createAdvancePayment({
        employeeId: parseInt(form.employeeId), date: form.date,
        amount: parseFloat(form.amount), remarks: form.remarks || null,
      }).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-advance-payments'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Advance Payments</button>
        <span>/</span>
        <span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.date} onChange={setF('date')} />
          </div>
          <div>
            <label className={lbl}>Employee <span className="text-danger">*</span></label>
            <select className={inp} value={form.employeeId} onChange={setF('employeeId')}>
              <option value="">Select Employee</option>
              {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Amount <span className="text-danger">*</span></label>
            <input className={inp} type="number" step="0.01" value={form.amount} onChange={setF('amount')} placeholder="0.00" />
          </div>
          <div>
            <label className={lbl}>Remarks</label>
            <input className={inp} value={form.remarks} onChange={setF('remarks')} placeholder="Optional" />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.date || !form.amount || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

// â"€â"€ Bulk Add â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

interface BulkRow { id: number; employeeId: string; date: string; amount: string; remarks: string }

function BulkAddForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [rows, setRows] = useState<BulkRow[]>([{ id: 1, employeeId: '', date: new Date().toISOString().slice(0, 10), amount: '', remarks: '' }]);
  const nextId = () => Math.max(...rows.map(r => r.id)) + 1;

  const addRow = () => setRows(r => [...r, { id: nextId(), employeeId: '', date: new Date().toISOString().slice(0, 10), amount: '', remarks: '' }]);
  const removeRow = (id: number) => setRows(r => r.filter(x => x.id !== id));
  const updateRow = (id: number, k: keyof BulkRow, v: string) => setRows(r => r.map(x => x.id === id ? { ...x, [k]: v } : x));

  const save = useMutation({
    mutationFn: async () => {
      for (const row of rows) {
        if (!row.employeeId || !row.date || !row.amount) continue;
        await createAdvancePayment({ employeeId: parseInt(row.employeeId), date: row.date, amount: parseFloat(row.amount), remarks: row.remarks || null });
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-advance-payments'] }); onDone(); },
  });

  const cellInp = 'w-full bg-transparent border-0 text-sm text-heading focus:outline-none focus:ring-1 focus:ring-primary rounded px-1 py-0.5';

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Advance Payments</button>
        <span>/</span>
        <span className="text-heading">Add By List</span>
      </div>
      <div className="card p-5">
        <table className="w-full text-sm">
          <thead className="bg-subtle border-b border-line">
            <tr>
              <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-10">#</th>
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Employee</th>
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Date</th>
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Amount</th>
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Remarks</th>
              <th className="px-3 py-2 w-10">
                <button onClick={addRow} className="btn btn-primary btn-sm">+ Add</button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.id} className="border-t border-line">
                <td className="px-3 py-2 text-muted">{i + 1}</td>
                <td className="px-2 py-1">
                  <select className={cellInp + ' bg-input'} value={row.employeeId} onChange={e => updateRow(row.id, 'employeeId', e.target.value)}>
                    <option value="">Select…</option>
                    {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                  </select>
                </td>
                <td className="px-2 py-1"><input className={cellInp} type="date" value={row.date} onChange={e => updateRow(row.id, 'date', e.target.value)} /></td>
                <td className="px-2 py-1"><input className={cellInp} type="number" step="0.01" value={row.amount} onChange={e => updateRow(row.id, 'amount', e.target.value)} placeholder="0.00" /></td>
                <td className="px-2 py-1"><input className={cellInp} value={row.remarks} onChange={e => updateRow(row.id, 'remarks', e.target.value)} placeholder="Optional" /></td>
                <td className="px-3 py-2">
                  {rows.length > 1 && <button onClick={() => removeRow(row.id)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={save.isPending}
          className="btn btn-green">
          {save.isPending ? 'Saving…' : 'Save All'}
        </button>
      </div>
    </div>
  );
}

// â"€â"€ Main list â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: AdvancePaymentDto } | { mode: 'bulk' };

export function AdvancePaymentPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [submitted, setSubmitted] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: items = [] } = useQuery({
    queryKey: ['payroll-advance-payments', from, to],
    queryFn: () => getAdvancePayments({ from, to }),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteAdvancePayment(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-advance-payments'] }),
  });

  if (view.mode === 'form') return <AdvancePaymentForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;
  if (view.mode === 'bulk') return <BulkAddForm onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'date' as const, label: 'Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee Name' },
    { key: 'amount' as const, label: 'Amount', render: (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2 }) },
    { key: 'deducted' as const, label: 'Deducted', render: (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2 }) },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: AdvancePaymentDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this advance payment?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Advance Payments</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setView({ mode: 'bulk' })}
            className="btn btn-green">
            <Plus size={15} /> Add By List
          </button>
          <button onClick={() => setView({ mode: 'form' })}
            className="btn btn-primary">
            <Plus size={15} /> New
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Start Date</label>
          <input className={fInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">End Date</label>
          <input className={fInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <button onClick={() => setSubmitted(true)}
          className="btn btn-primary">
          Search
        </button>
      </div>
      <div className="card p-5">
        <DataTable data={items} columns={columns} searchKeys={['employeeName', 'employeeNo']} />
      </div>
    </div>
  );
}
