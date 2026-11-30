import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getEmployeeHolidays, createEmployeeHoliday, updateEmployeeHoliday, deleteEmployeeHoliday, EmployeeHolidayDto } from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'form-control';
const lbl = 'form-label';
const dateInp = 'form-control';
const tdInp = 'form-control !h-8 !px-2.5 text-xs';

// â"€â"€ Single entry modal â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

function EmployeeHolidayModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: EmployeeHolidayDto }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [form, setForm] = useState({
    employeeId: editing?.employeeId?.toString() ?? '',
    date: editing?.date?.slice(0, 10) ?? '',
    description: editing?.description ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = { date: form.date, description: form.description || null };
      return editing
        ? updateEmployeeHoliday(editing.id, payload).then(() => {})
        : createEmployeeHoliday({ employeeId: parseInt(form.employeeId), ...payload }).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employee-holidays'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit Employee Holiday' : 'Add Employee Holiday'}>
      <div className="space-y-4">
        <div>
          <label className={lbl}>Employee <span className="text-danger">*</span></label>
          <select className={inp} value={form.employeeId} onChange={set('employeeId')} disabled={!!editing}>
            <option value="">Select Employee</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Date <span className="text-danger">*</span></label>
          <input className={inp} type="date" value={form.date} onChange={set('date')} />
        </div>
        <div>
          <label className={lbl}>Description</label>
          <textarea className={inp} rows={2} value={form.description} onChange={set('description')} placeholder="Optional" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.date || (!editing && !form.employeeId) || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Submit'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// â"€â"€ Bulk Add page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

interface BulkHolRow { id: number; employeeId: string; date: string; description: string }
let _hid = 1;

function BulkHolidayPage({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const makeRow = (): BulkHolRow => ({ id: _hid++, employeeId: '', date, description: '' });
  const [rows, setRows] = useState<BulkHolRow[]>([makeRow()]);

  const updateRow = (id: number, field: keyof BulkHolRow, value: string) =>
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));

  const addRow = () => setRows(prev => [...prev, { ...makeRow(), date }]);
  const removeRow = (id: number) => setRows(prev => prev.filter(r => r.id !== id));

  const save = useMutation({
    mutationFn: async () => {
      for (const row of rows) {
        if (!row.employeeId || !row.date) continue;
        await createEmployeeHoliday({ employeeId: parseInt(row.employeeId), date: row.date, description: row.description || null });
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employee-holidays'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Employee Holidays</button>
        <span>/</span>
        <span className="text-heading">Create</span>
      </div>

      <div className="flex items-center gap-3">
        <label className="form-label !mb-0 whitespace-nowrap">Date</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={dateInp} />
      </div>

      <div className="card p-5">
        <div className="px-4 py-2 border-b border-line">
          <span className="text-sm font-medium text-body">Employee Holidays</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-subtle border-b border-line">
              <tr>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-10">#</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Employee</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-36">Date</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Description</th>
                <th className="px-3 py-2 w-16"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.id} className="border-t border-line">
                  <td className="px-3 py-2 text-muted">{idx + 1}</td>
                  <td className="px-3 py-2">
                    <select className={tdInp} value={row.employeeId} onChange={e => updateRow(row.id, 'employeeId', e.target.value)}>
                      <option value="">Select Employee</option>
                      {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input type="date" className={tdInp} value={row.date} onChange={e => updateRow(row.id, 'date', e.target.value)} />
                  </td>
                  <td className="px-3 py-2">
                    <input className={tdInp} value={row.description} onChange={e => updateRow(row.id, 'description', e.target.value)} placeholder="Optional" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    {rows.length > 1 && (
                      <button onClick={() => removeRow(row.id)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-3 py-2 border-t border-line">
          <button onClick={addRow} className="flex items-center gap-1 text-sm text-primary hover:text-primary-hover">
            <Plus size={14} /> Add
          </button>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// â"€â"€ Main list page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

type ViewState = { mode: 'list' } | { mode: 'bulk' };

export function EmployeeHolidaysPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = today.slice(0, 4) + '-01-01';
  const yearEnd = today.slice(0, 4) + '-12-31';
  const [from, setFrom] = useState(yearStart);
  const [to, setTo] = useState(yearEnd);
  const [modal, setModal] = useState<{ open: boolean; editing?: EmployeeHolidayDto }>({ open: false });
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [submitted, setSubmitted] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: 'list' });
  const { data: allEmployees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const { data: holidays = [] } = useQuery({
    queryKey: ['employee-holidays', from, to, employeeFilter],
    queryFn: () => getEmployeeHolidays({ from, to, employeeId: employeeFilter ? parseInt(employeeFilter) : undefined }),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteEmployeeHoliday(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employee-holidays'] }),
  });

  if (view.mode === 'bulk') {
    return <BulkHolidayPage onDone={() => setView({ mode: 'list' })} />;
  }

  const columns = [
    { key: 'employeeNo' as const, label: 'Staff #' },
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'date' as const, label: 'Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: EmployeeHolidayDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Employee Holidays</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setModal({ open: true })}
            className="btn btn-primary">
            <Plus size={15} /> New
          </button>
          <button onClick={() => setView({ mode: 'bulk' })}
            className="btn btn-green">
            <Plus size={15} /> Add By List
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Start Date</label>
          <input className={dateInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">End Date</label>
          <input className={dateInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Employee</label>
          <select className={dateInp} value={employeeFilter} onChange={e => { setEmployeeFilter(e.target.value); setSubmitted(false); }}>
            <option value="">Select Employee</option>
            {allEmployees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
        </div>
        <button onClick={() => setSubmitted(true)}
          className="btn btn-primary">
          Submit
        </button>
      </div>
      <div className="card p-5">
        <DataTable data={holidays} columns={columns} searchKeys={['employeeName', 'employeeNo', 'date']} />
      </div>
      {modal.open && <EmployeeHolidayModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </div>
  );
}
