import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getTimeLogs, createTimeLog, updateTimeLog, deleteTimeLog, toggleTimeLogIgnored, TimeLogDto } from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'form-control';
const lbl = 'form-label';
const fInp = 'form-control';
const tdInp = 'form-control !h-8 !px-2.5 text-xs';

// â"€â"€ New / Edit full-page form â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

function TimeLogForm({ onDone, existing }: { onDone: () => void; existing?: TimeLogDto }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [form, setForm] = useState({
    employeeId: existing?.employeeId?.toString() ?? '',
    dutyMode: existing?.direction ?? 'Auto',
    logDateTime: existing?.logDateTime?.slice(0, 16) ?? new Date().toISOString().slice(0, 16),
    remarks: '',
    isIgnored: existing?.isIgnored ?? false,
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId: form.employeeId ? parseInt(form.employeeId) : null,
        direction: form.dutyMode,
        logDateTime: form.logDateTime,
        machineNumber: existing?.machineNumber ?? null,
        enrollNumber: existing?.enrollNumber ?? null,
      };
      return existing ? updateTimeLog(existing.id, payload).then(() => {}) : createTimeLog(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['time-logs'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Time Log</button>
        <span>/</span>
        <span className="text-heading">{existing ? 'Edit' : 'New'}</span>
      </div>

      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Employee <span className="text-danger">*</span></label>
            <select className={inp} value={form.employeeId} onChange={set('employeeId')}>
              <option value="">Select Employee</option>
              {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>DutyMode <span className="text-danger">*</span></label>
            <select className={inp} value={form.dutyMode} onChange={set('dutyMode')}>
              <option value="Auto">Auto</option>
              <option value="In">In</option>
              <option value="Out">Out</option>
            </select>
          </div>
        </div>
        <div>
          <label className={lbl}>DateTime <span className="text-danger">*</span></label>
          <input className={inp} type="datetime-local" value={form.logDateTime} onChange={set('logDateTime')} />
        </div>
        <div>
          <label className={lbl}>Remarks</label>
          <textarea className={inp} rows={3} value={form.remarks} onChange={set('remarks')} placeholder="Optional" />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="ignored" checked={form.isIgnored}
            onChange={e => setForm(f => ({ ...f, isIgnored: e.target.checked }))}
            className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
          <label htmlFor="ignored" className="form-label">Ignored <span className="text-danger">*</span></label>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.logDateTime || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// â"€â"€ Bulk Add page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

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
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Time Log</button>
        <span>/</span>
        <span className="text-heading">Create</span>
      </div>

      <div className="flex items-center gap-3">
        <label className="form-label !mb-0 whitespace-nowrap">Date</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={fInp} />
      </div>

      <div className="card p-5">
        <div className="px-4 py-2 border-b border-line flex items-center justify-between">
          <span className="text-sm font-medium text-body">Time Logs</span>
          <button onClick={addRow}
            className="btn btn-primary btn-sm">
            Add
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-subtle border-b border-line">
              <tr>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-10">#</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Employee</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-36">Date</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-28">Start Time</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-28">End Time</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Remarks</th>
                <th className="px-3 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.id} className="border-t border-line">
                  <td className="px-3 py-2 text-muted">{idx + 1}</td>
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
                      <button onClick={() => removeRow(row.id)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

// â"€â"€ Ignore page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Time Log / Ignore</h1>
        <button onClick={onDone}
          className="btn btn-primary">
          Back to List
        </button>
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
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Employee</label>
          <select className={fInp} value={employeeId} onChange={e => { setEmployeeId(e.target.value); setSubmitted(false); }}>
            <option value="">Select Employee</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
        </div>
        <button onClick={() => setSubmitted(true)}
          className="btn btn-primary">
          Search
        </button>
        <button onClick={() => saveAll.mutate()} disabled={saveAll.isPending}
          className="btn bg-warning text-white hover:brightness-95">
          {saveAll.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>

      <div className="card p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-subtle border-b border-line">
              <tr>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">DateTime</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Direction</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">MachineNumber</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">EnrollNumber</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Employee</th>
                <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Ignored</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-muted">No data available in table</td></tr>
              ) : logs.map(row => (
                <tr key={row.id} className="border-t border-line">
                  <td className="px-3 py-2 text-body">{row.logDateTime}</td>
                  <td className="px-3 py-2 text-body">{row.direction}</td>
                  <td className="px-3 py-2 text-body">{row.machineNumber ?? '—'}</td>
                  <td className="px-3 py-2 text-body">{row.enrollNumber ?? '—'}</td>
                  <td className="px-3 py-2 text-body">{row.employeeName ?? '—'}</td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox"
                      checked={ignoredMap[row.id] ?? row.isIgnored}
                      onChange={e => setIgnoredMap(prev => ({ ...prev, [row.id]: e.target.checked }))}
                      className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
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

// â"€â"€ Main list page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

type ViewState = { mode: 'list' } | { mode: 'form'; row?: TimeLogDto } | { mode: 'bulk' } | { mode: 'ignore' };

export function TimeLogsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [employeeId, setEmployeeId] = useState('');
  const [submitted, setSubmitted] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const { data: logs = [] } = useQuery({
    queryKey: ['time-logs', from, to, employeeId],
    queryFn: () => getTimeLogs({ from, to, employeeId: employeeId ? parseInt(employeeId) : undefined }),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteTimeLog(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['time-logs'] }),
  });

  if (view.mode === 'form') return <TimeLogForm onDone={() => setView({ mode: 'list' })} existing={(view as any).row} />;
  if (view.mode === 'bulk') return <BulkAddPage onDone={() => setView({ mode: 'list' })} />;
  if (view.mode === 'ignore') return <IgnorePage onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'logDateTime' as const, label: 'DateTime' },
    { key: 'direction' as const, label: 'Direction', render: (v: string) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${v === 'In' ? 'bg-success-soft text-success' : v === 'Out' ? 'bg-warning-soft text-warning' : 'bg-subtle text-muted'}`}>{v}</span> },
    { key: 'machineNumber' as const, label: 'MachineNumber', render: (v: string | null) => v ?? '—' },
    { key: 'enrollNumber' as const, label: 'EnrollNumber', render: (v: string | null) => v ?? '—' },
    { key: 'employeeName' as const, label: 'Employee', render: (v: string | null) => v ?? '—' },
    { key: 'isIgnored' as const, label: 'Ignored', render: (v: boolean) => v ? <span className="text-xs text-muted">Yes</span> : '—' },
    { key: 'id' as const, label: 'Actions', render: (_: number, row: TimeLogDto) => (
      <div className="flex items-center gap-1">
        <button onClick={() => setView({ mode: 'form', row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
        <button onClick={() => { if (confirm('Delete this time log?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
      </div>
    )},
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Time Log</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setView({ mode: 'form' })}
            className="btn btn-primary">
            <Plus size={15} /> New
          </button>
          <button onClick={() => setView({ mode: 'bulk' })}
            className="btn btn-green">
            <Plus size={15} /> Add By List
          </button>
          <button onClick={() => setView({ mode: 'ignore' })}
            className="btn bg-warning text-white hover:brightness-95">
            Ignore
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
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Employee</label>
          <select className={fInp} value={employeeId} onChange={e => { setEmployeeId(e.target.value); setSubmitted(false); }}>
            <option value="">Select Employee</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
        </div>
        <button onClick={() => setSubmitted(true)}
          className="btn btn-primary">
          Submit
        </button>
      </div>
      <div className="card p-5">
        <DataTable data={logs} columns={columns} searchKeys={['employeeName', 'machineNumber', 'enrollNumber']} />
      </div>
    </div>
  );
}
