import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getEmployeeShiftEntries, createEmployeeShiftEntry, updateEmployeeShiftEntry, deleteEmployeeShiftEntry,
  EmployeeShiftEntryDto,
} from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const dateInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';
const tdInp = 'bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 w-full';

// ── Single entry modal (New / Edit) ───────────────────────────────────────────

function ShiftEntryModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: EmployeeShiftEntryDto }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const [form, setForm] = useState({
    employeeId: editing?.employeeId?.toString() ?? '',
    workingDate: editing?.workingDate?.slice(0, 10) ?? '',
    onTime: editing?.onTime ?? '',
    offTime: editing?.offTime ?? '',
    durationHours: editing?.durationHours?.toString() ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        workingDate: form.workingDate,
        onTime: form.onTime,
        offTime: form.offTime,
        durationHours: parseFloat(form.durationHours) || 0,
      };
      return editing
        ? updateEmployeeShiftEntry(editing.id, payload).then(() => {})
        : createEmployeeShiftEntry({ employeeId: parseInt(form.employeeId), ...payload }).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shift-entries'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit Shift Entry' : 'New Shift Entry'} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={lbl}>Employee <span className="text-red-400">*</span></label>
            <select className={inp} value={form.employeeId} onChange={set('employeeId')} disabled={!!editing}>
              <option value="">Select Employee</option>
              {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className={lbl}>Working Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.workingDate} onChange={set('workingDate')} />
          </div>
          <div>
            <label className={lbl}>Start Time <span className="text-red-400">*</span></label>
            <input className={inp} type="time" value={form.onTime} onChange={set('onTime')} />
          </div>
          <div>
            <label className={lbl}>Duration (hrs) <span className="text-red-400">*</span></label>
            <input className={inp} type="number" step="0.5" min="0" value={form.durationHours} onChange={set('durationHours')} placeholder="e.g. 8" />
          </div>
          <div className="col-span-2">
            <label className={lbl}>Off Time <span className="text-red-400">*</span></label>
            <input className={inp} type="time" value={form.offTime} onChange={set('offTime')} />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()}
            disabled={(!editing && !form.employeeId) || !form.workingDate || !form.onTime || !form.offTime || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
            {save.isPending ? 'Saving…' : 'Submit'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Bulk Add (Add By List) page ───────────────────────────────────────────────

interface BulkRow {
  id: number;
  employeeId: string;
  workingDate: string;
  startTime: string;
  durationHours: string;
  offTime: string;
}

function calcOffTime(startTime: string, durationHours: string): string {
  if (!startTime || !durationHours) return '';
  const [h, m] = startTime.split(':').map(Number);
  const totalMins = h * 60 + m + Math.round(parseFloat(durationHours) * 60);
  const eh = Math.floor(totalMins / 60) % 24;
  const em = totalMins % 60;
  return `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}`;
}

let _rowId = 1;

function BulkAddPage({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const makeRow = (): BulkRow => ({
    id: _rowId++,
    employeeId: '',
    workingDate: date,
    startTime: '',
    durationHours: '',
    offTime: '',
  });

  const [rows, setRows] = useState<BulkRow[]>([makeRow()]);

  const updateRow = (id: number, field: keyof BulkRow, value: string) => {
    setRows(prev => prev.map(r => {
      if (r.id !== id) return r;
      const next = { ...r, [field]: value };
      if (field === 'startTime' || field === 'durationHours') {
        const st = field === 'startTime' ? value : r.startTime;
        const dur = field === 'durationHours' ? value : r.durationHours;
        next.offTime = calcOffTime(st, dur);
      }
      return next;
    }));
  };

  const addRow = () => setRows(prev => [...prev, { ...makeRow(), workingDate: date }]);
  const removeRow = (id: number) => setRows(prev => prev.filter(r => r.id !== id));

  const save = useMutation({
    mutationFn: async () => {
      for (const row of rows) {
        if (!row.employeeId || !row.workingDate || !row.startTime) continue;
        await createEmployeeShiftEntry({
          employeeId: parseInt(row.employeeId),
          workingDate: row.workingDate,
          onTime: row.startTime,
          offTime: row.offTime,
          durationHours: parseFloat(row.durationHours) || 0,
        });
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shift-entries'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-5">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Employee Shift Entries</button>
        <span>/</span>
        <span className="text-white">Create</span>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm text-slate-300 font-medium">Date</label>
        <input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          className={dateInp}
        />
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <div className="px-4 py-2 border-b border-navy-700">
          <span className="text-sm font-medium text-slate-300">Shift Entries</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-800 border-b border-navy-700">
              <tr>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-10">#</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium">Employee</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-36">Working Date</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-32">Start Time</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-32">Duration (hrs)</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-32">Off Time</th>
                <th className="px-3 py-2 w-16"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.id} className="border-t border-navy-700">
                  <td className="px-3 py-2 text-slate-400">{idx + 1}</td>
                  <td className="px-3 py-2">
                    <select
                      className={tdInp}
                      value={row.employeeId}
                      onChange={e => updateRow(row.id, 'employeeId', e.target.value)}>
                      <option value="">Select Employee</option>
                      {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input type="date" className={tdInp} value={row.workingDate}
                      onChange={e => updateRow(row.id, 'workingDate', e.target.value)} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="time" className={tdInp} value={row.startTime}
                      onChange={e => updateRow(row.id, 'startTime', e.target.value)} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" step="0.5" min="0" className={tdInp} value={row.durationHours}
                      placeholder="0" onChange={e => updateRow(row.id, 'durationHours', e.target.value)} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="time" className={tdInp} value={row.offTime} readOnly
                      style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    {rows.length > 1 ? (
                      <button onClick={() => removeRow(row.id)}
                        className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-3 py-2 border-t border-navy-700">
          <button onClick={addRow}
            className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300">
            <Plus size={14} /> Add
          </button>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">
          Cancel
        </button>
        <button onClick={() => save.mutate()} disabled={save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// ── Main list page ────────────────────────────────────────────────────────────

type ViewState = { mode: 'list' } | { mode: 'bulk' };

export function EmployeeShiftEntriesPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [employeeId, setEmployeeId] = useState('');
  const [submitted, setSubmitted] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; editing?: EmployeeShiftEntryDto }>({ open: false });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const { data: entries = [] } = useQuery({
    queryKey: ['shift-entries', from, to, employeeId],
    queryFn: () => getEmployeeShiftEntries({ from, to, employeeId: employeeId ? parseInt(employeeId) : undefined }),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteEmployeeShiftEntry(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shift-entries'] }),
  });

  if (view.mode === 'bulk') {
    return <BulkAddPage onDone={() => setView({ mode: 'list' })} />;
  }

  const columns = [
    { key: 'employeeNo' as const, label: 'Staff #' },
    { key: 'employeeName' as const, label: 'Name' },
    { key: 'workingDate' as const, label: 'Working Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'onTime' as const, label: 'On Time' },
    { key: 'offTime' as const, label: 'Off Time' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: EmployeeShiftEntryDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this entry?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Employee Shift Entries</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setModal({ open: true })}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
            <Plus size={15} /> New
          </button>
          <button onClick={() => setView({ mode: 'bulk' })}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg">
            <Plus size={15} /> Add By List
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Start Date</label>
          <input className={dateInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">End Date</label>
          <input className={dateInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Employee</label>
          <select className={dateInp} value={employeeId} onChange={e => { setEmployeeId(e.target.value); setSubmitted(false); }}>
            <option value="">Select Employee</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
        </div>
        <button onClick={() => setSubmitted(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          Submit
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={entries} columns={columns} searchKeys={['employeeName', 'employeeNo', 'workingDate']} />
      </div>
      {modal.open && <ShiftEntryModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </div>
  );
}
