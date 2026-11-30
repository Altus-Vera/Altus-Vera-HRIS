import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { employeeApi } from '@/features/employees/api/employeeApi';
import { getApprovedOTHours, createApprovedOTHour, updateApprovedOTHour, deleteApprovedOTHour, ApprovedOTHourDto } from '../api/payrollApi';

const inp = 'form-control';
const lbl = 'form-label';
const fInp = 'form-control';

function OTHourForm({ onDone, existing }: { onDone: () => void; existing?: ApprovedOTHourDto }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [form, setForm] = useState({
    employeeId: existing?.employeeId?.toString() ?? '',
    date: existing?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    maxOTHours: existing?.maxOTHours?.toString() ?? '',
  });
  const setF = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = { employeeId: parseInt(form.employeeId), date: form.date, maxOTHours: parseFloat(form.maxOTHours) };
      return existing ? updateApprovedOTHour(existing.id, payload).then(() => {}) : createApprovedOTHour(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-approved-ot'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Approved OT Hours</button>
        <span>/</span><span className="text-heading">{existing ? 'Edit' : 'New'}</span>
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
            <label className={lbl}>Max Over Time Hours <span className="text-danger">*</span></label>
            <input className={inp} type="number" step="0.5" value={form.maxOTHours} onChange={setF('maxOTHours')} placeholder="e.g. 4" />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.date || !form.maxOTHours || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

interface BulkOTRow { id: number; employeeId: string; date: string; maxOTHours: string }

function BulkAddOTForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [rows, setRows] = useState<BulkOTRow[]>([{ id: 1, employeeId: '', date: new Date().toISOString().slice(0, 10), maxOTHours: '' }]);
  const nextId = () => Math.max(...rows.map(r => r.id)) + 1;
  const addRow = () => setRows(r => [...r, { id: nextId(), employeeId: '', date: new Date().toISOString().slice(0, 10), maxOTHours: '' }]);
  const removeRow = (id: number) => setRows(r => r.filter(x => x.id !== id));
  const updateRow = (id: number, k: keyof BulkOTRow, v: string) => setRows(r => r.map(x => x.id === id ? { ...x, [k]: v } : x));

  const save = useMutation({
    mutationFn: async () => {
      for (const row of rows) {
        if (!row.employeeId || !row.date || !row.maxOTHours) continue;
        await createApprovedOTHour({ employeeId: parseInt(row.employeeId), date: row.date, maxOTHours: parseFloat(row.maxOTHours) });
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-approved-ot'] }); onDone(); },
  });

  const cellInp = 'w-full bg-transparent text-sm text-heading focus:outline-none focus:ring-1 focus:ring-primary rounded px-1 py-0.5';

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Approved OT Hours</button>
        <span>/</span><span className="text-heading">Add By List</span>
      </div>
      <div className="card p-5">
        <table className="w-full text-sm">
          <thead className="bg-subtle border-b border-line">
            <tr>
              <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-10">#</th>
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Employee</th>
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Date</th>
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Max OT Hours</th>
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
                <td className="px-2 py-1"><input className={cellInp} type="number" step="0.5" value={row.maxOTHours} onChange={e => updateRow(row.id, 'maxOTHours', e.target.value)} placeholder="0" /></td>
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

type ViewState = { mode: 'list' } | { mode: 'form'; row?: ApprovedOTHourDto } | { mode: 'bulk' };

export function ApprovedOTHoursPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [submitted, setSubmitted] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: items = [] } = useQuery({
    queryKey: ['payroll-approved-ot', from, to],
    queryFn: () => getApprovedOTHours({ from, to }),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteApprovedOTHour(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-approved-ot'] }),
  });

  if (view.mode === 'form') return <OTHourForm onDone={() => setView({ mode: 'list' })} existing={(view as any).row} />;
  if (view.mode === 'bulk') return <BulkAddOTForm onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'date' as const, label: 'Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee Name' },
    { key: 'maxOTHours' as const, label: 'Max Over Time Hours' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: ApprovedOTHourDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this record?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Approved OT Hours</h1>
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
        <button onClick={() => setSubmitted(true)} className="btn btn-primary">Search</button>
      </div>
      <div className="card p-5">
        <DataTable data={items} columns={columns} searchKeys={['employeeName', 'employeeNo']} />
      </div>
    </div>
  );
}
