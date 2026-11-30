import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import {
  getRosters, getRosterById, createRoster, setRosterEntry, deleteRoster,
  getRosterShifts, RosterListDto, RosterDto, RosterShiftDto,
} from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

// â"€â"€ Roster Form (Create / Edit) â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

function RosterForm({ editing, onDone }: { editing?: RosterDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: rosterShifts = [] } = useQuery({ queryKey: ['roster-shifts'], queryFn: getRosterShifts });

  const todayMonth = new Date().toISOString().slice(0, 7);
  const [name, setName] = useState(editing?.name ?? 'New Roster');
  const [month, setMonth] = useState(editing ? editing.month.slice(0, 7) : todayMonth);
  const [rosterShiftId, setRosterShiftId] = useState(editing?.rosterShiftId?.toString() ?? '');
  const [search, setSearch] = useState('');

  // local entry state: key = `empId-day` â†' rosterShiftId | null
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

  // shift cycle: null â†' shift[0] â†' shift[1] â†' … â†' null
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

  const colors = ['bg-primary-soft text-primary', 'bg-success-soft text-success', 'bg-accent-soft text-accent', 'bg-warning-soft text-warning', 'bg-warning-soft text-warning'];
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

  const inp = 'form-control';

  return (
    <div className="p-6 space-y-5">
      {/* Breadcrumb */}
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Roster</button>
        <span>/</span>
        <span className="text-heading">{editing ? 'Edit' : 'Create'}</span>
      </div>

      {/* Header fields */}
      <div className="card p-5 space-y-4">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="form-label">Name</label>
            <input className={inp + ' w-full'} value={name} onChange={e => setName(e.target.value)} placeholder="New Roster" />
          </div>
          <div>
            <label className="form-label">Month</label>
            <input className={inp + ' w-full'} type="month" value={month} onChange={e => setMonth(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="form-label">Shift</label>
          <select className={inp + ' w-full max-w-xs'} value={rosterShiftId} onChange={e => setRosterShiftId(e.target.value)}>
            <option value="">Select Shift</option>
            {rosterShifts.map((s: RosterShiftDto) => <option key={s.id} value={s.id}>{s.name} ({s.shortCode})</option>)}
          </select>
        </div>
      </div>

      {/* Grid */}
      <div className="card p-5">
        {/* Search bar */}
        <div className="flex justify-end px-4 py-2 border-b border-line">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted">Search:</span>
            <input className="form-control !h-8 !px-2.5 text-xs w-48"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="text-xs border-collapse w-max min-w-full">
            <thead>
              <tr className="bg-subtle border-b border-line">
                <th className="sticky left-0 z-10 bg-subtle px-3 py-2 text-left text-body font-semibold min-w-[160px] border-r border-line">Employee</th>
                {days.map(d => {
                  const dow = new Date(year, monthIdx, d).getDay();
                  const isWe = dow === 0 || dow === 6;
                  return (
                    <th key={d} className={`px-1 py-2 text-center font-semibold min-w-[28px] border-r border-line ${isWe ? 'text-warning bg-warning-soft' : 'text-body'}`}>{d}</th>
                  );
                })}
                <th className="px-2 py-2 text-center text-primary font-semibold min-w-[36px] border-r border-line">Day</th>
                <th className="px-2 py-2 text-center text-muted font-semibold min-w-[36px]">Off</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp: any) => {
                let dayCount = 0;
                days.forEach(d => { if ((entries.get(`${emp.id}-${d}`) ?? null) !== null) dayCount++; });
                const offCount = daysInMonth - dayCount;
                return (
                  <tr key={emp.id} className="border-t border-line hover:bg-surface-hover">
                    <td className="sticky left-0 z-10 bg-surface px-3 py-1.5 text-primary border-r border-line whitespace-nowrap">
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
                          className={`px-0.5 py-1 text-center cursor-pointer border-r border-line hover:bg-primary-soft select-none ${isWe ? 'bg-warning-soft' : ''}`}
                          onClick={() => cycleCell(emp.id, d)}>
                          {shift ? (
                            <span className={`inline-block w-6 rounded text-[9px] font-bold py-0.5 ${shiftColorMap[shift.id] ?? ''}`}>
                              {shift.shortCode}
                            </span>
                          ) : (
                            <span className="inline-block w-6 text-muted">Â·</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-2 py-1.5 text-center text-primary font-medium border-r border-line">{dayCount}</td>
                    <td className="px-2 py-1.5 text-center text-muted font-medium">{offCount}</td>
                  </tr>
                );
              })}
              {filteredEmployees.length === 0 && (
                <tr><td colSpan={daysInMonth + 3} className="px-4 py-8 text-center text-muted">No employees found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Shift legend */}
        {rosterShifts.length > 0 && (
          <div className="flex flex-wrap gap-2 px-4 py-2 border-t border-line">
            {rosterShifts.map((s: RosterShiftDto) => (
              <span key={s.id} className={`text-xs px-2 py-0.5 rounded font-medium ${shiftColorMap[s.id]}`}>
                {s.shortCode} = {s.name}
              </span>
            ))}
            <span className="text-xs text-muted italic ml-2">Click cell to cycle shifts</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-center gap-3 py-2">
        <button onClick={onDone}
          className="btn btn-danger">
          Cancel
        </button>
        <button onClick={() => saving.mutate()}
          disabled={!name || !month || !rosterShiftId || saving.isPending}
          className="btn btn-primary">
          {saving.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// â"€â"€ Roster Edit wrapper (loads roster then renders form) â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

function RosterEditPage({ rosterId, onDone }: { rosterId: number; onDone: () => void }) {
  const { data: detail, isLoading } = useQuery({
    queryKey: ['roster', rosterId],
    queryFn: () => getRosterById(rosterId),
  });

  if (isLoading || !detail) {
    return <div className="flex items-center justify-center h-64 text-muted text-sm">Loading…</div>;
  }
  return <RosterForm editing={detail} onDone={onDone} />;
}

// â"€â"€ Rosters list page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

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
            className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this roster?')) del.mutate(row.id); }}
            className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">Rosters</h1>
        <button onClick={() => setView({ mode: 'create' })}
          className="btn btn-primary">
          <Plus size={15} /> New Roster
        </button>
      </div>
      <div className="card p-5">
        <DataTable data={rosters} columns={columns} searchKeys={['name', 'month']} />
      </div>
    </div>
  );
}
