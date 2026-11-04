import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getRosterShifts, createRosterShift, updateRosterShift, deleteRosterShift, RosterShiftDto } from '../../api/attendanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

function calcEndTime(startTime: string, durationHours: string): string {
  if (!startTime || !durationHours) return '';
  const [h, m] = startTime.split(':').map(Number);
  const totalMins = h * 60 + m + Math.round(parseFloat(durationHours) * 60);
  const eh = Math.floor(totalMins / 60) % 24;
  const em = totalMins % 60;
  return `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}`;
}

function calcDuration(startTime: string, endTime: string): string {
  if (!startTime || !endTime) return '';
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const diff = (eh * 60 + em) - (sh * 60 + sm);
  return diff > 0 ? (diff / 60).toString() : '';
}

function RosterShiftForm({ editing, onDone }: { editing?: RosterShiftDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: editing?.name ?? '',
    code: editing?.shortCode ?? '',
    description: editing?.description ?? '',
    startTime: editing?.startTime ?? '',
    durationHours: editing?.startTime && editing?.endTime ? calcDuration(editing.startTime, editing.endTime) : '',
    endTime: editing?.endTime ?? '',
    colorCode: editing?.colorCode ?? '#000000',
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const val = e.target.value;
    setForm(f => {
      const next = { ...f, [k]: val };
      if (k === 'startTime' || k === 'durationHours') {
        next.endTime = calcEndTime(k === 'startTime' ? val : f.startTime, k === 'durationHours' ? val : f.durationHours);
      }
      return next;
    });
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name,
        code: form.code,
        description: form.description || null,
        startTime: form.startTime || null,
        endTime: form.endTime || null,
        colorCode: form.colorCode || null,
      };
      return editing
        ? updateRosterShift(editing.id, payload).then(() => {})
        : createRosterShift(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['roster-shifts'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Roster Shifts</button>
        <span>/</span>
        <span className="text-white">{editing ? 'Edit' : 'Create'}</span>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input className={inp} value={form.name} onChange={set('name')} placeholder="New" />
          </div>
          <div>
            <label className={lbl}>Short Code <span className="text-red-400">*</span></label>
            <input className={inp} value={form.code} onChange={set('code')} placeholder="e.g. D" maxLength={5} />
          </div>
        </div>
        <div>
          <label className={lbl}>Description</label>
          <textarea className={inp} rows={3} value={form.description} onChange={set('description')} />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Start Time</label>
            <input className={inp} type="time" value={form.startTime} onChange={set('startTime')} />
          </div>
          <div>
            <label className={lbl}>Duration (hours)</label>
            <input className={inp} type="number" step="0.5" min="0" value={form.durationHours} onChange={set('durationHours')} placeholder="0" />
          </div>
          <div>
            <label className={lbl}>End Time</label>
            <input className={inp} type="time" value={form.endTime} readOnly
              style={{ opacity: 0.6, cursor: 'not-allowed' }} />
          </div>
        </div>
        <div>
          <label className={lbl}>Color Code</label>
          <div className="flex items-center gap-3">
            <input type="color" value={form.colorCode}
              onChange={e => setForm(f => ({ ...f, colorCode: e.target.value }))}
              className="w-10 h-9 rounded cursor-pointer border border-navy-600 bg-navy-800 p-0.5" />
            <input className="w-32 bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={form.colorCode} onChange={e => setForm(f => ({ ...f, colorCode: e.target.value }))} placeholder="#000000" />
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">
          Cancel
        </button>
        <button onClick={() => save.mutate()}
          disabled={!form.name || !form.code || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

export function RosterShiftsPage() {
  const qc = useQueryClient();
  const { data: rosterShifts = [] } = useQuery({ queryKey: ['roster-shifts'], queryFn: getRosterShifts });
  const [view, setView] = useState<{ mode: 'list' } | { mode: 'form'; editing?: RosterShiftDto }>({ mode: 'list' });

  const del = useMutation({
    mutationFn: (id: number) => deleteRosterShift(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roster-shifts'] }),
  });

  if (view.mode === 'form') {
    return <RosterShiftForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;
  }

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'shortCode' as const, label: 'Short Code' },
    { key: 'startTime' as const, label: 'Start Time', render: (v: string | null) => v ?? '—' },
    { key: 'endTime' as const, label: 'End Time', render: (v: string | null) => v ?? '—' },
    {
      key: 'colorCode' as const, label: 'Color',
      render: (v: string | null) => v
        ? <span className="inline-flex items-center gap-2"><span className="w-4 h-4 rounded border border-navy-600 inline-block" style={{ background: v }} />{v}</span>
        : '—',
    },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: RosterShiftDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })}
            className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this roster shift?')) del.mutate(row.id); }}
            className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Roster Shifts</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> Add New
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={rosterShifts} columns={columns} searchKeys={['name', 'shortCode']} />
      </div>
    </div>
  );
}
