import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Pencil, ChevronDown, ChevronRight } from 'lucide-react';
import { getShifts, createShift, updateShift, deleteShift, ShiftScheduleDto } from '../../api/attendanceApi';

const inp = 'form-control';
const lbl = 'form-label';

interface LocalEntry {
  workingDate: string;
  onTime: string;
  offTime: string;
  duration: number;
}

function calcDuration(onTime: string, offTime: string): number {
  const [oh, om] = onTime.split(':').map(Number);
  const [fh, fm] = offTime.split(':').map(Number);
  return Math.round(((fh * 60 + fm) - (oh * 60 + om)) / 60 * 100) / 100;
}

function generateEntries(
  startDate: string, endDate: string,
  onTime: string, offTime: string,
  includeSaturdays: boolean, includeSundays: boolean,
): LocalEntry[] {
  if (!startDate || !endDate || !onTime || !offTime) return [];
  const entries: LocalEntry[] = [];
  const cur = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  while (cur <= end) {
    const dow = cur.getDay();
    if (dow === 6 && !includeSaturdays) { cur.setDate(cur.getDate() + 1); continue; }
    if (dow === 0 && !includeSundays) { cur.setDate(cur.getDate() + 1); continue; }
    entries.push({ workingDate: cur.toISOString().slice(0, 10), onTime, offTime, duration: calcDuration(onTime, offTime) });
    cur.setDate(cur.getDate() + 1);
  }
  return entries;
}

function ShiftForm({ onDone, existing }: { onDone: () => void; existing?: ShiftScheduleDto }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: existing?.name ?? '',
    description: existing?.description ?? '',
    startDate: existing?.startDate ?? '',
    endDate: existing?.endDate ?? '',
    startTime: existing?.startTime ?? '08:00',
    endTime: existing?.endTime ?? '17:00',
    includeSaturdays: existing?.includeSaturdays ?? false,
    includeSundays: existing?.includeSundays ?? false,
  });
  const [entries, setEntries] = useState<LocalEntry[]>(
    existing?.entries.map(e => ({ workingDate: e.workingDate, onTime: e.onTime, offTime: e.offTime, duration: e.duration })) ?? []
  );
  const [newEntry, setNewEntry] = useState<LocalEntry | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleGenerate = () => {
    setEntries(generateEntries(form.startDate, form.endDate, form.startTime, form.endTime, form.includeSaturdays, form.includeSundays));
  };

  const addNewEntry = () => {
    setNewEntry({ workingDate: '', onTime: form.startTime, offTime: form.endTime, duration: calcDuration(form.startTime, form.endTime) });
  };

  const confirmNewEntry = () => {
    if (!newEntry || !newEntry.workingDate) return;
    setEntries(e => [...e, { ...newEntry, duration: calcDuration(newEntry.onTime, newEntry.offTime) }]);
    setNewEntry(null);
  };

  const removeEntry = (i: number) => setEntries(e => e.filter((_, idx) => idx !== i));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name,
        description: form.description || null,
        startDate: form.startDate,
        endDate: form.endDate,
        startTime: form.startTime,
        endTime: form.endTime,
        includeSaturdays: form.includeSaturdays,
        includeSundays: form.includeSundays,
      };
      return (existing ? updateShift(existing.id, payload) : createShift(payload)).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Shift Schedules</button>
        <span>/</span>
        <span className="text-heading">{existing ? 'Edit' : 'Create'}</span>
      </div>

      <div className="card p-6 space-y-5">
        <div>
          <label className={lbl}>Name <span className="text-danger">*</span></label>
          <input className={inp} value={form.name} onChange={set('name')} placeholder="New" />
        </div>
        <div>
          <label className={lbl}>Description</label>
          <textarea className={inp} rows={3} value={form.description} onChange={set('description')} />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Start Date</label>
            <input className={inp} type="date" value={form.startDate} onChange={set('startDate')} />
          </div>
          <div>
            <label className={lbl}>End Date</label>
            <input className={inp} type="date" value={form.endDate} onChange={set('endDate')} />
          </div>
          <div>
            <label className={lbl}>Start Time</label>
            <input className={inp} type="time" value={form.startTime} onChange={set('startTime')} />
          </div>
          <div>
            <label className={lbl}>End Time</label>
            <input className={inp} type="time" value={form.endTime} onChange={set('endTime')} />
          </div>
        </div>
        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
            <input type="checkbox" checked={form.includeSaturdays}
              onChange={e => setForm(f => ({ ...f, includeSaturdays: e.target.checked }))}
              className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
            Saturdays
          </label>
          <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
            <input type="checkbox" checked={form.includeSundays}
              onChange={e => setForm(f => ({ ...f, includeSundays: e.target.checked }))}
              className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
            Sundays
          </label>
        </div>

        {/* Entry buttons */}
        <div className="flex gap-2">
          <button onClick={handleGenerate}
            className="btn btn-primary">
            Generate Entries
          </button>
          <button onClick={addNewEntry}
            className="btn btn-green">
            New Entry
          </button>
        </div>

        {/* Entry table */}
        <div className="border border-line rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-subtle border-b border-line">
              <tr>
                {['Working Date', 'On Time', 'Duration (hrs)', 'Off Time', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={i} className="border-t border-line hover:bg-surface-hover">
                  <td className="px-4 py-2 text-body">{e.workingDate}</td>
                  <td className="px-4 py-2 text-body">{e.onTime}</td>
                  <td className="px-4 py-2 text-body">{e.duration}</td>
                  <td className="px-4 py-2 text-body">{e.offTime}</td>
                  <td className="px-4 py-2">
                    <button onClick={() => removeEntry(i)} className="p-1 text-muted hover:text-danger"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
              {newEntry && (
                <tr className="border-t border-line bg-subtle">
                  <td className="px-2 py-1">
                    <input className="form-control !h-8 !px-2.5 text-xs w-32"
                      type="date" value={newEntry.workingDate}
                      onChange={e => setNewEntry(n => n ? { ...n, workingDate: e.target.value } : n)} />
                  </td>
                  <td className="px-2 py-1">
                    <input className="form-control !h-8 !px-2.5 text-xs w-24"
                      type="time" value={newEntry.onTime}
                      onChange={e => setNewEntry(n => n ? { ...n, onTime: e.target.value } : n)} />
                  </td>
                  <td className="px-2 py-1 text-muted text-xs pl-4">
                    {calcDuration(newEntry.onTime, newEntry.offTime)}
                  </td>
                  <td className="px-2 py-1">
                    <input className="form-control !h-8 !px-2.5 text-xs w-24"
                      type="time" value={newEntry.offTime}
                      onChange={e => setNewEntry(n => n ? { ...n, offTime: e.target.value } : n)} />
                  </td>
                  <td className="px-2 py-1 flex gap-1">
                    <button onClick={confirmNewEntry} className="btn btn-primary btn-sm">Add</button>
                    <button onClick={() => setNewEntry(null)} className="btn btn-ghost btn-sm">âœ•</button>
                  </td>
                </tr>
              )}
              {entries.length === 0 && !newEntry && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-muted text-sm">
                    No entries. Use Generate Entries or Add Entry.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone}
          className="btn btn-danger">
          Cancel
        </button>
        <button onClick={() => save.mutate()}
          disabled={!form.name || !form.startDate || !form.endDate || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

function EntriesRow({ shift, onEdit, onDelete }: { shift: ShiftScheduleDto; onEdit: (s: ShiftScheduleDto) => void; onDelete: (id: number) => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <tr className="border-t border-line hover:bg-surface-hover">
        <td className="px-4 py-3 text-sm text-heading">{shift.name}</td>
        <td className="px-4 py-3 text-sm text-body">{shift.description ?? '—'}</td>
        <td className="px-4 py-3 text-sm text-body">{shift.startDate} â†' {shift.endDate}</td>
        <td className="px-4 py-3 text-sm text-body">{shift.startTime} — {shift.endTime}</td>
        <td className="px-4 py-3 text-sm text-muted">
          {shift.includeSaturdays && <span className="badge mr-1 bg-primary-soft text-primary">Sat</span>}
          {shift.includeSundays && <span className="badge bg-primary-soft text-primary">Sun</span>}
          {!shift.includeSaturdays && !shift.includeSundays && '—'}
        </td>
        <td className="px-4 py-3 text-sm text-muted">{shift.entries.length} days</td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-1">
            <button onClick={() => setExpanded(e => !e)} className="p-1 text-muted hover:text-heading">
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            <button onClick={() => onEdit(shift)} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
            <button onClick={() => { if (confirm('Delete this shift schedule?')) onDelete(shift.id); }}
              className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={7} className="px-4 pb-3">
            <div className="mt-1 rounded-lg border border-line overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-subtle border-b border-line">
                  <tr>
                    {['Working Date', 'On Time', 'Duration (hrs)', 'Off Time'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shift.entries.map(e => (
                    <tr key={e.id} className="border-t border-line">
                      <td className="px-3 py-1.5 text-body">{e.workingDate}</td>
                      <td className="px-3 py-1.5 text-body">{e.onTime}</td>
                      <td className="px-3 py-1.5 text-body">{e.duration}</td>
                      <td className="px-3 py-1.5 text-body">{e.offTime}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function ShiftSchedulesPage() {
  const qc = useQueryClient();
  const { data: shifts = [] } = useQuery({ queryKey: ['shifts'], queryFn: getShifts });
  const [editing, setEditing] = useState<ShiftScheduleDto | null | 'new'>(null);

  const del = useMutation({
    mutationFn: (id: number) => deleteShift(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shifts'] }),
  });

  if (editing === 'new') return <ShiftForm onDone={() => setEditing(null)} />;
  if (editing) return <ShiftForm onDone={() => setEditing(null)} existing={editing} />;

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <h1 className='text-2xl font-bold text-heading'>Shift Schedules</h1>
        <button onClick={() => setEditing('new')}
          className='btn btn-primary btn-sm'>
          <Plus size={15} /> Add New
        </button>
      </div>
      <div className='card p-6'>
        <div className='border border-line rounded-lg overflow-hidden'>
          <table className="w-full">
            <thead className="bg-subtle border-b border-line">
              <tr>
                {['Name', 'Description', 'Date Range', 'Time', 'Includes', 'Entries', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shifts.map(s => (
                <EntriesRow key={s.id} shift={s} onEdit={s => setEditing(s)} onDelete={id => del.mutate(id)} />
              ))}
              {shifts.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-muted text-sm">No shift schedules found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
