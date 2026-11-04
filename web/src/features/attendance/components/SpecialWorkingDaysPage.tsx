import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getSpecialWorkingDays, createSpecialWorkingDay, updateSpecialWorkingDay, deleteSpecialWorkingDay, SpecialWorkingDayDto } from '../api/attendanceApi';
import { locationApi } from '@/services/api/organizationApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const dateInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

// ── Full-page create/edit form ─────────────────────────────────────────────────

function SpecialWorkingDayForm({ editing, onDone }: { editing?: SpecialWorkingDayDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: locations = [] } = useQuery({ queryKey: ['locations'], queryFn: locationApi.getAll });
  const [form, setForm] = useState({
    locationId: editing?.locationId?.toString() ?? '',
    date: editing?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    description: editing?.description ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = { date: form.date, description: form.description || null, locationId: form.locationId ? parseInt(form.locationId) : null };
      return editing
        ? updateSpecialWorkingDay(editing.id, payload).then(() => {})
        : createSpecialWorkingDay(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['special-working-days'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Special Working Days</button>
        <span>/</span>
        <span className="text-white">{editing ? 'Edit' : 'Create'}</span>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Site <span className="text-red-400">*</span></label>
            <select className={inp} value={form.locationId} onChange={set('locationId')}>
              <option value="">Select Site</option>
              {locations.map((l: any) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.date} onChange={set('date')} />
          </div>
        </div>
        <div>
          <label className={lbl}>Description</label>
          <textarea className={inp} rows={3} value={form.description} onChange={set('description')} placeholder="Optional" />
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">
          Cancel
        </button>
        <button onClick={() => save.mutate()} disabled={!form.date || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// ── List page ─────────────────────────────────────────────────────────────────

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: SpecialWorkingDayDto };

export function SpecialWorkingDaysPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = today.slice(0, 4) + '-01-01';
  const yearEnd = today.slice(0, 4) + '-12-31';
  const [from, setFrom] = useState(yearStart);
  const [to, setTo] = useState(yearEnd);
  const [submitted, setSubmitted] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: days = [] } = useQuery({
    queryKey: ['special-working-days', from, to],
    queryFn: () => getSpecialWorkingDays({ from, to }),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteSpecialWorkingDay(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['special-working-days'] }),
  });

  if (view.mode === 'form') {
    return <SpecialWorkingDayForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;
  }

  const columns = [
    { key: 'locationName' as const, label: 'Site', render: (v: string | null) => v ?? '—' },
    { key: 'date' as const, label: 'Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: SpecialWorkingDayDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Special Working Days</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Start Date</label>
          <input className={dateInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">End Date</label>
          <input className={dateInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <button onClick={() => setSubmitted(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          Submit
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={days} columns={columns} searchKeys={['locationName', 'date']} />
      </div>
    </div>
  );
}
