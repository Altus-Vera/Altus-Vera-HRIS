import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import {
  getRosters, getRosterById, createRoster, setRosterEntry, deleteRoster,
  getRosterShifts, RosterListDto, RosterDto, RosterShiftDto,
} from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

// ── Roster Form (Create / Edit) ───────────────────────────────────────────────

function RosterForm({ editing, onDone }: { editing?: RosterDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: rosterShifts = [] } = useQuery({ queryKey: ['roster-shifts'], queryFn: getRosterShifts });

  const todayMonth = new Date().toISOString().slice(0, 7);
  const [name, setName] = useState(editing?.name ?? 'New Roster');
  const [month, setMonth] = useState(editing ? editing.month.slice(0, 7) : todayMonth);
  const [rosterShiftId, setRosterShiftId] = useState(editing?.rosterShiftId?.toString() ?? '');
  const [search, setSearch] = useState('');

  // local entry state: key = `empId-day` → rosterShiftId | null
  const [entries, setEntries] = useState<Map<string, number | null>>(() => {
    const m = new Map<string, number | null>();
    editing?.entries.forEach(e => {
      if (e.rosterShiftId !== null) m.set(`${e.employeeId}-${e.day}`, e.rosterShiftId);
    });
    return m;
  });

  const monthDate = useMemo(() => new Date(month + '-01'), [month]);
  const year = monthDate.getFullYear();
  const monthIdx = monthDate.getMonth();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // shift cycle: null → shift[0] → shift[1] → … → null
  const shiftCycle = useMemo(() => [null, ...rosterShifts.map((s: RosterShiftDto) => s.id)], [rosterShifts]);

  const cycleCell = (empId: number, day: number) => {
    const key = `${empId}-${day}`;
    const current = entries.get(key) ?? null;
    const idx = shiftCycle.indexOf(current);
    const next = shiftCycle[(idx + 1) % shiftCycle.length];
    setEntries(prev => {
      const m = new Map(prev);
      if (next === null) m.delete(key);
      else m.set(key, next);
      return m;
    });
  };

  const shiftById = useMemo(() => {
    const m = new Map<number, RosterShiftDto>();
    rosterShifts.forEach((s: RosterShiftDto) => m.set(s.id, s));
    return m;
  }, [rosterShifts]);

  const colors = ['bg-blue-500/30 text-blue-300', 'bg-green-500/30 text-green-300', 'bg-purple-500/30 text-purple-300', 'bg-orange-500/30 text-orange-300', 'bg-yellow-500/30 text-yellow-300'];
  const shiftColorMap = useMemo(() => {
    const m: Record<number, string> = {};
    rosterShifts.forEach((s: RosterShiftDto, i: number) => { m[s.id] = colors[i % colors.length]; });
    return m;
  }, [rosterShifts]);

  const filteredEmployees = useMemo(() =>
    employees.filter((e: any) => !search || e.fullName.toLowerCase().includes(search.toLowerCase()) || (e.employeeNo ?? '').includes(search)),
    [employees, search]);

  const saving = useMutation({
    mutationFn: async () => {
      let rosterId = editing?.id;
      if (!rosterId) {
        rosterId = await createRoster({ name, month: month + '-01', rosterShiftId: parseInt(rosterShiftId) });
      }
      // set all entries that have a shift assigned
      const allKeys = new Set<string>();
      entries.forEach((_, k) => allKeys.add(k));
      // also unset entries that existed before but are now null
      editing?.entries.forEach(e => {
        if (e.rosterShiftId !== null) allKeys.add(`${e.employeeId}-${e.day}`);
      });
      const promises: Promise<any>[] = [];
      allKeys.forEach(key => {
        const [empId, day] = key.split('-').map(Number);
        promises.push(setRosterEntry(rosterId!, { employeeId: empId, day, rosterShiftId: entries.get(key) ?? null }).then(() => {}));
      });
      await Promise.all(promises);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['rosters'] }); onDone(); },
  });

  const inp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="p-6 space-y-5">
      {/* Breadcrumb */}
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Roster</button>
        <span>/</span>
        <span className="text-white">{editing ? 'Edit' : 'Create'}</span>
      </div>

      {/* Header fields */}
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Name</label>
            <input className={inp + ' w-full'} value={name} onChange={e => setName(e.target.value)} placeholder="New Roster" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Month</label>
            <input className={inp + ' w-full'} type="month" value={month} onChange={e => setMonth(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Shift</label>
          <select className={inp + ' w-full max-w-xs'} value={rosterShiftId} onChange={e => setRosterShiftId(e.target.value)}>
            <option value="">Select Shift</option>
            {rosterShifts.map((s: RosterShiftDto) => <option key={s.id} value={s.id}>{s.name} ({s.shortCode})</option>)}
          </select>
        </div>
      </div>

      {/* Grid */}
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        {/* Search bar */}
        <div className="flex justify-end px-4 py-2 border-b border-navy-700">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-400">Search:</span>
            <input className="bg-navy-800 border border-navy-600 rounded px-3 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 w-48"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="text-xs border-collapse w-max min-w-full">
            <thead>
              <tr className="bg-navy-800 border-b border-navy-700">
                <th className="sticky left-0 z-10 bg-navy-800 px-3 py-2 text-left text-slate-300 font-semibold min-w-[160px] border-r border-navy-700">Employee</th>
                {days.map(d => {
                  const dow = new Date(year, monthIdx, d).getDay();
                  const isWe = dow === 0 || dow === 6;
                  return (
                    <th key={d} className={`px-1 py-2 text-center font-semibold min-w-[28px] border-r border-navy-700 ${isWe ? 'text-orange-400 bg-orange-900/10' : 'text-slate-300'}`}>{d}</th>
                  );
                })}
                <th className="px-2 py-2 text-center text-blue-400 font-semibold min-w-[36px] border-r border-navy-700">Day</th>
                <th className="px-2 py-2 text-center text-slate-400 font-semibold min-w-[36px]">Off</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp: any) => {
                let dayCount = 0;
                days.forEach(d => { if ((entries.get(`${emp.id}-${d}`) ?? null) !== null) dayCount++; });
                const offCount = daysInMonth - dayCount;
                return (
                  <tr key={emp.id} className="border-t border-navy-700 hover:bg-navy-800/20">
                    <td className="sticky left-0 z-10 bg-navy-900 px-3 py-1.5 text-blue-400 border-r border-navy-700 whitespace-nowrap">
                      {emp.id} - {emp.fullName}
                    </td>
                    {days.map(d => {
                      const key = `${emp.id}-${d}`;
                      const shiftId = entries.get(key) ?? null;
                      const shift = shiftId ? shiftById.get(shiftId) : null;
                      const dow = new Date(year, monthIdx, d).getDay();
                      const isWe = dow === 0 || dow === 6;
                      return (
                        <td key={d}
                          className={`px-0.5 py-1 text-center cursor-pointer border-r border-navy-700 hover:bg-blue-800/30 select-none ${isWe ? 'bg-orange-900/10' : ''}`}
                          onClick={() => cycleCell(emp.id, d)}>
                          {shift ? (
                            <span className={`inline-block w-6 rounded text-[9px] font-bold py-0.5 ${shiftColorMap[shift.id] ?? ''}`}>
                              {shift.shortCode}
                            </span>
                          ) : (
                            <span className="inline-block w-6 text-navy-700">·</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-2 py-1.5 text-center text-blue-400 font-medium border-r border-navy-700">{dayCount}</td>
                    <td className="px-2 py-1.5 text-center text-slate-400 font-medium">{offCount}</td>
                  </tr>
                );
              })}
              {filteredEmployees.length === 0 && (
                <tr><td colSpan={daysInMonth + 3} className="px-4 py-8 text-center text-slate-500">No employees found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Shift legend */}
        {rosterShifts.length > 0 && (
          <div className="flex flex-wrap gap-2 px-4 py-2 border-t border-navy-700">
            {rosterShifts.map((s: RosterShiftDto) => (
              <span key={s.id} className={`text-xs px-2 py-0.5 rounded font-medium ${shiftColorMap[s.id]}`}>
                {s.shortCode} = {s.name}
              </span>
            ))}
            <span className="text-xs text-slate-500 italic ml-2">Click cell to cycle shifts</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-center gap-3 py-2">
        <button onClick={onDone}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">
          Cancel
        </button>
        <button onClick={() => saving.mutate()}
          disabled={!name || !month || !rosterShiftId || saving.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {saving.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// ── Roster Edit wrapper (loads roster then renders form) ──────────────────────

function RosterEditPage({ rosterId, onDone }: { rosterId: number; onDone: () => void }) {
  const { data: detail, isLoading } = useQuery({
    queryKey: ['roster', rosterId],
    queryFn: () => getRosterById(rosterId),
  });

  if (isLoading || !detail) {
    return <div className="flex items-center justify-center h-64 text-slate-500 text-sm">Loading…</div>;
  }
  return <RosterForm editing={detail} onDone={onDone} />;
}

// ── Rosters list page ─────────────────────────────────────────────────────────

type ViewState =
  | { mode: 'list' }
  | { mode: 'create' }
  | { mode: 'edit'; id: number };

export function RostersPage() {
  const qc = useQueryClient();
  const { data: rosters = [] } = useQuery({ queryKey: ['rosters'], queryFn: () => getRosters() });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const del = useMutation({
    mutationFn: (id: number) => deleteRoster(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rosters'] }),
  });

  if (view.mode === 'create') {
    return <RosterForm onDone={() => setView({ mode: 'list' })} />;
  }
  if (view.mode === 'edit') {
    return <RosterEditPage rosterId={view.id} onDone={() => setView({ mode: 'list' })} />;
  }

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'month' as const, label: 'Month', render: (v: string) => v.slice(0, 7) },
    { key: 'rosterShiftName' as const, label: 'Default Shift' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: RosterListDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'edit', id: row.id })}
            className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this roster?')) del.mutate(row.id); }}
            className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Rosters</h1>
        <button onClick={() => setView({ mode: 'create' })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New Roster
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={rosters} columns={columns} searchKeys={['name', 'month']} />
      </div>
    </div>
  );
}
