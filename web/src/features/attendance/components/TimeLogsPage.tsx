import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getTimeLogs, createTimeLog, toggleTimeLogIgnored, TimeLogDto } from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const fInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';
const tdInp = 'bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 w-full';

// ── New / Edit full-page form ─────────────────────────────────────────────────

function TimeLogForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [form, setForm] = useState({
    employeeId: '',
    dutyMode: 'Auto',
    logDateTime: new Date().toISOString().slice(0, 16),
    remarks: '',
    isIgnored: false,
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => createTimeLog({
      employeeId: form.employeeId ? parseInt(form.employeeId) : null,
      direction: form.dutyMode,
      logDateTime: form.logDateTime,
      machineNumber: null,
      enrollNumber: null,
    }).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['time-logs'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Time Log</button>
        <span>/</span>
        <span className="text-white">Edit</span>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Employee <span className="text-red-400">*</span></label>
            <select className={inp} value={form.employeeId} onChange={set('employeeId')}>
              <option value="">Select Employee</option>
              {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>DutyMode <span className="text-red-400">*</span></label>
            <select className={inp} value={form.dutyMode} onChange={set('dutyMode')}>
              <option value="Auto">Auto</option>
              <option value="In">In</option>
              <option value="Out">Out</option>
            </select>
          </div>
        </div>
        <div>
          <label className={lbl}>DateTime <span className="text-red-400">*</span></label>
          <input className={inp} type="datetime-local" value={form.logDateTime} onChange={set('logDateTime')} />
        </div>
        <div>
          <label className={lbl}>Remarks</label>
          <textarea className={inp} rows={3} value={form.remarks} onChange={set('remarks')} placeholder="Optional" />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="ignored" checked={form.isIgnored}
            onChange={e => setForm(f => ({ ...f, isIgnored: e.target.checked }))}
            className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
          <label htmlFor="ignored" className="text-sm text-slate-300">Ignored <span className="text-red-400">*</span></label>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.logDateTime || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// ── Bulk Add page ─────────────────────────────────────────────────────────────

interface BulkRow { id: number; employeeId: string; date: string; startTime: string; endTime: string; remarks: string }
let _rid = 1;

function BulkAddPage({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const makeRow = (): BulkRow => ({ id: _rid++, employeeId: '', date, startTime: '', endTime: '', remarks: '' });
  const [rows, setRows] = useState<BulkRow[]>([makeRow()]);

  const update = (id: number, field: keyof BulkRow, value: string) =>
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  const addRow = () => setRows(prev => [...prev, { ...makeRow(), date }]);
  const removeRow = (id: number) => setRows(prev => prev.filter(r => r.id !== id));

  const save = useMutation({
    mutationFn: async () => {
      for (const row of rows) {
        if (!row.employeeId || !row.startTime) continue;
        await createTimeLog({
          employeeId: parseInt(row.employeeId),
          direction: 'In',
          logDateTime: `${row.date}T${row.startTime}`,
          machineNumber: null,
          enrollNumber: null,
        });
        if (row.endTime) {
          await createTimeLog({
            employeeId: parseInt(row.employeeId),
            direction: 'Out',
            logDateTime: `${row.date}T${row.endTime}`,
            machineNumber: null,
            enrollNumber: null,
          });
        }
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['time-logs'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-5">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Time Log</button>
        <span>/</span>
        <span className="text-white">Create</span>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm text-slate-300 font-medium">Date</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={fInp} />
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <div className="px-4 py-2 border-b border-navy-700 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-300">Time Logs</span>
          <button onClick={addRow}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded">
            Add
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-800 border-b border-navy-700">
              <tr>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-10">#</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium">Employee</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-36">Date</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-28">Start Time</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium w-28">End Time</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium">Remarks</th>
                <th className="px-3 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.id} className="border-t border-navy-700">
                  <td className="px-3 py-2 text-slate-400">{idx + 1}</td>
                  <td className="px-3 py-2">
                    <select className={tdInp} value={row.employeeId} onChange={e => update(row.id, 'employeeId', e.target.value)}>
                      <option value="">Select Employee</option>
                      {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input type="date" className={tdInp} value={row.date} onChange={e => update(row.id, 'date', e.target.value)} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="time" className={tdInp} value={row.startTime} onChange={e => update(row.id, 'startTime', e.target.value)} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="time" className={tdInp} value={row.endTime} onChange={e => update(row.id, 'endTime', e.target.value)} />
                  </td>
                  <td className="px-3 py-2">
                    <input className={tdInp} value={row.remarks} onChange={e => update(row.id, 'remarks', e.target.value)} placeholder="Optional" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    {rows.length > 1 && (
                      <button onClick={() => removeRow(row.id)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// ── Ignore page ───────────────────────────────────────────────────────────────

function IgnorePage({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [employeeId, setEmployeeId] = useState('');
  const [submitted, setSubmitted] = useState(true);
  const [ignoredMap, setIgnoredMap] = useState<Record<number, boolean>>({});

  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: logs = [] } = useQuery({
    queryKey: ['time-logs-ignore', from, to, employeeId],
    queryFn: () => getTimeLogs({ from, to, employeeId: employeeId ? parseInt(employeeId) : undefined }),
    enabled: submitted,
    select: (data: TimeLogDto[]) => {
      setIgnoredMap(Object.fromEntries(data.map(l => [l.id, l.isIgnored])));
      return data;
    },
  });

  const saveAll = useMutation({
    mutationFn: async () => {
      for (const log of logs) {
        const newVal = ignoredMap[log.id] ?? log.isIgnored;
        if (newVal !== log.isIgnored) {
          await toggleTimeLogIgnored(log.id, newVal);
        }
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['time-logs-ignore'] }); qc.invalidateQueries({ queryKey: ['time-logs'] }); },
  });

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Time Log / Ignore</h1>
        <button onClick={onDone}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          Back to List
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
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Employee</label>
          <select className={fInp} value={employeeId} onChange={e => { setEmployeeId(e.target.value); setSubmitted(false); }}>
            <option value="">Select Employee</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
        </div>
        <button onClick={() => setSubmitted(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          Search
        </button>
        <button onClick={() => saveAll.mutate()} disabled={saveAll.isPending}
          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {saveAll.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-800 border-b border-navy-700">
              <tr>
                <th className="px-3 py-2 text-left text-slate-400 font-medium">DateTime</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium">Direction</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium">MachineNumber</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium">EnrollNumber</th>
                <th className="px-3 py-2 text-left text-slate-400 font-medium">Employee</th>
                <th className="px-3 py-2 text-center text-slate-400 font-medium">Ignored</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">No data available in table</td></tr>
              ) : logs.map(row => (
                <tr key={row.id} className="border-t border-navy-700">
                  <td className="px-3 py-2 text-slate-300">{row.logDateTime}</td>
                  <td className="px-3 py-2 text-slate-300">{row.direction}</td>
                  <td className="px-3 py-2 text-slate-300">{row.machineNumber ?? '—'}</td>
                  <td className="px-3 py-2 text-slate-300">{row.enrollNumber ?? '—'}</td>
                  <td className="px-3 py-2 text-slate-300">{row.employeeName ?? '—'}</td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox"
                      checked={ignoredMap[row.id] ?? row.isIgnored}
                      onChange={e => setIgnoredMap(prev => ({ ...prev, [row.id]: e.target.checked }))}
                      className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Main list page ────────────────────────────────────────────────────────────

type ViewState = { mode: 'list' } | { mode: 'form' } | { mode: 'bulk' } | { mode: 'ignore' };

export function TimeLogsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [employeeId, setEmployeeId] = useState('');
  const [submitted, setSubmitted] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const { data: logs = [] } = useQuery({
    queryKey: ['time-logs', from, to, employeeId],
    queryFn: () => getTimeLogs({ from, to, employeeId: employeeId ? parseInt(employeeId) : undefined }),
    enabled: submitted,
  });

  if (view.mode === 'form') return <TimeLogForm onDone={() => setView({ mode: 'list' })} />;
  if (view.mode === 'bulk') return <BulkAddPage onDone={() => setView({ mode: 'list' })} />;
  if (view.mode === 'ignore') return <IgnorePage onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'logDateTime' as const, label: 'DateTime' },
    { key: 'direction' as const, label: 'Direction', render: (v: string) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${v === 'In' ? 'bg-emerald-500/20 text-emerald-400' : v === 'Out' ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-500/20 text-slate-400'}`}>{v}</span> },
    { key: 'machineNumber' as const, label: 'MachineNumber', render: (v: string | null) => v ?? '—' },
    { key: 'enrollNumber' as const, label: 'EnrollNumber', render: (v: string | null) => v ?? '—' },
    { key: 'employeeName' as const, label: 'Employee', render: (v: string | null) => v ?? '—' },
    { key: 'isIgnored' as const, label: 'Ignored', render: (v: boolean) => v ? <span className="text-xs text-slate-400">Yes</span> : '—' },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Time Log</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setView({ mode: 'form' })}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
            <Plus size={15} /> New
          </button>
          <button onClick={() => setView({ mode: 'bulk' })}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg">
            <Plus size={15} /> Add By List
          </button>
          <button onClick={() => setView({ mode: 'ignore' })}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg">
            Ignore
          </button>
        </div>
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
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Employee</label>
          <select className={fInp} value={employeeId} onChange={e => { setEmployeeId(e.target.value); setSubmitted(false); }}>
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
        <DataTable data={logs} columns={columns} searchKeys={['employeeName', 'machineNumber', 'enrollNumber']} />
      </div>
    </div>
  );
}
