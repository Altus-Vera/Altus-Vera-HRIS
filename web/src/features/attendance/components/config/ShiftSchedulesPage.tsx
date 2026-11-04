import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { getShifts, createShift, deleteShift, ShiftScheduleDto } from '../../api/attendanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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

function ShiftForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: '', description: '',
    startDate: '', endDate: '',
    startTime: '08:00', endTime: '17:00',
    includeSaturdays: false, includeSundays: false,
  });
  const [entries, setEntries] = useState<LocalEntry[]>([]);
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
    mutationFn: () => createShift({
      name: form.name,
      description: form.description || null,
      startDate: form.startDate,
      endDate: form.endDate,
      startTime: form.startTime,
      endTime: form.endTime,
      includeSaturdays: form.includeSaturdays,
      includeSundays: form.includeSundays,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Shift Schedules</button>
        <span>/</span>
        <span className="text-white">Create</span>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div>
          <label className={lbl}>Name <span className="text-red-400">*</span></label>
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
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" checked={form.includeSaturdays}
              onChange={e => setForm(f => ({ ...f, includeSaturdays: e.target.checked }))}
              className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
            Saturdays
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" checked={form.includeSundays}
              onChange={e => setForm(f => ({ ...f, includeSundays: e.target.checked }))}
              className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
            Sundays
          </label>
        </div>

        {/* Entry buttons */}
        <div className="flex gap-2">
          <button onClick={handleGenerate}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
            Generate Entries
          </button>
          <button onClick={addNewEntry}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg">
            New Entry
          </button>
        </div>

        {/* Entry table */}
        <div className="border border-navy-700 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-navy-800">
              <tr>
                {['Working Date', 'On Time', 'Duration (hrs)', 'Off Time', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-2 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={i} className="border-t border-navy-700 hover:bg-navy-800/30">
                  <td className="px-4 py-2 text-slate-300">{e.workingDate}</td>
                  <td className="px-4 py-2 text-slate-300">{e.onTime}</td>
                  <td className="px-4 py-2 text-slate-300">{e.duration}</td>
                  <td className="px-4 py-2 text-slate-300">{e.offTime}</td>
                  <td className="px-4 py-2">
                    <button onClick={() => removeEntry(i)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
              {newEntry && (
                <tr className="border-t border-navy-700 bg-navy-800/40">
                  <td className="px-2 py-1">
                    <input className="bg-navy-700 border border-navy-600 rounded px-2 py-1 text-xs text-white w-32"
                      type="date" value={newEntry.workingDate}
                      onChange={e => setNewEntry(n => n ? { ...n, workingDate: e.target.value } : n)} />
                  </td>
                  <td className="px-2 py-1">
                    <input className="bg-navy-700 border border-navy-600 rounded px-2 py-1 text-xs text-white w-24"
                      type="time" value={newEntry.onTime}
                      onChange={e => setNewEntry(n => n ? { ...n, onTime: e.target.value } : n)} />
                  </td>
                  <td className="px-2 py-1 text-slate-400 text-xs pl-4">
                    {calcDuration(newEntry.onTime, newEntry.offTime)}
                  </td>
                  <td className="px-2 py-1">
                    <input className="bg-navy-700 border border-navy-600 rounded px-2 py-1 text-xs text-white w-24"
                      type="time" value={newEntry.offTime}
                      onChange={e => setNewEntry(n => n ? { ...n, offTime: e.target.value } : n)} />
                  </td>
                  <td className="px-2 py-1 flex gap-1">
                    <button onClick={confirmNewEntry} className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded">Add</button>
                    <button onClick={() => setNewEntry(null)} className="px-2 py-0.5 text-slate-400 hover:text-white text-xs">✕</button>
                  </td>
                </tr>
              )}
              {entries.length === 0 && !newEntry && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500 text-sm">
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
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">
          Cancel
        </button>
        <button onClick={() => save.mutate()}
          disabled={!form.name || !form.startDate || !form.endDate || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

function EntriesRow({ shift, onDelete }: { shift: ShiftScheduleDto; onDelete: (id: number) => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <tr className="border-t border-navy-700 hover:bg-navy-800/40">
        <td className="px-4 py-3 text-sm text-white">{shift.name}</td>
        <td className="px-4 py-3 text-sm text-slate-300">{shift.description ?? '—'}</td>
        <td className="px-4 py-3 text-sm text-slate-300">{shift.startDate} → {shift.endDate}</td>
        <td className="px-4 py-3 text-sm text-slate-300">{shift.startTime} – {shift.endTime}</td>
        <td className="px-4 py-3 text-sm text-slate-400">
          {shift.includeSaturdays && <span className="mr-1 text-xs bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">Sat</span>}
          {shift.includeSundays && <span className="text-xs bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">Sun</span>}
          {!shift.includeSaturdays && !shift.includeSundays && '—'}
        </td>
        <td className="px-4 py-3 text-sm text-slate-400">{shift.entries.length} days</td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-1">
            <button onClick={() => setExpanded(e => !e)} className="p-1 text-slate-400 hover:text-white">
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            <button onClick={() => { if (confirm('Delete this shift schedule?')) onDelete(shift.id); }}
              className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={7} className="px-4 pb-3">
            <div className="mt-1 rounded-lg border border-navy-700 overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-navy-800">
                  <tr>
                    {['Working Date', 'On Time', 'Duration (hrs)', 'Off Time'].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-slate-400 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shift.entries.map(e => (
                    <tr key={e.id} className="border-t border-navy-700">
                      <td className="px-3 py-1.5 text-slate-300">{e.workingDate}</td>
                      <td className="px-3 py-1.5 text-slate-300">{e.onTime}</td>
                      <td className="px-3 py-1.5 text-slate-300">{e.duration}</td>
                      <td className="px-3 py-1.5 text-slate-300">{e.offTime}</td>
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
  const [creating, setCreating] = useState(false);

  const del = useMutation({
    mutationFn: (id: number) => deleteShift(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shifts'] }),
  });

  if (creating) return <ShiftForm onDone={() => setCreating(false)} />;

  return (
    <div className='bg-navy-900 rounded-xl border border-navy-700 p-5'>
      <div className='flex items-center justify-between mb-5'>
        <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Shift Schedules</h2>
        <button onClick={() => setCreating(true)}
          className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
          <Plus size={15} /> Add New
        </button>
      </div>
      <div className='border border-navy-700 rounded-lg overflow-hidden'>
        <table className="w-full">
          <thead className="bg-navy-800 border-b border-navy-700">
            <tr>
              {['Name', 'Description', 'Date Range', 'Time', 'Includes', 'Entries', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shifts.map(s => (
              <EntriesRow key={s.id} shift={s} onDelete={id => del.mutate(id)} />
            ))}
            {shifts.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500 text-sm">No shift schedules found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
