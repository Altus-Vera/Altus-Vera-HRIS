import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getAttendanceRecords, markAttendance, updateAttendance, deleteAttendance,
  getShifts, ATTENDANCE_STATUSES, AttendanceRecordDto,
} from '../api/attendanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

const statusColor: Record<string, string> = {
  Present:  'bg-emerald-500/20 text-emerald-400',
  Absent:   'bg-red-500/20 text-red-400',
  HalfDay:  'bg-yellow-500/20 text-yellow-400',
  OnLeave:  'bg-blue-500/20 text-blue-400',
  Holiday:  'bg-purple-500/20 text-purple-400',
  Weekend:  'bg-slate-500/20 text-slate-400',
};

function RecordFormModal({ open, onClose, existing }: {
  open: boolean; onClose: () => void; existing?: AttendanceRecordDto;
}) {
  const qc = useQueryClient();
  const { data: shifts = [] } = useQuery({ queryKey: ['shifts'], queryFn: getShifts });
  const [form, setForm] = useState({
    employeeId: existing?.employeeId?.toString() ?? '',
    date: existing?.date ?? '',
    status: existing?.status ?? 'Present',
    checkIn: existing?.checkIn ?? '',
    checkOut: existing?.checkOut ?? '',
    notes: existing?.notes ?? '',
    shiftScheduleId: existing?.shiftScheduleId?.toString() ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId: Number(form.employeeId), date: form.date, status: form.status,
        checkIn: form.checkIn || null, checkOut: form.checkOut || null,
        notes: form.notes || null, shiftScheduleId: form.shiftScheduleId ? Number(form.shiftScheduleId) : null,
      };
      return existing
        ? updateAttendance(existing.id, { status: form.status, checkIn: form.checkIn || null, checkOut: form.checkOut || null, notes: form.notes || null }).then(() => {})
        : markAttendance(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance-records'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit Attendance' : 'Mark Attendance'} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {!existing && (
            <div>
              <label className={lbl}>Employee ID <span className="text-red-400">*</span></label>
              <input className={inp} type="number" value={form.employeeId} onChange={set('employeeId')} placeholder="Employee ID" />
            </div>
          )}
          <div>
            <label className={lbl}>Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.date} onChange={set('date')} disabled={!!existing} />
          </div>
          <div>
            <label className={lbl}>Status <span className="text-red-400">*</span></label>
            <select className={inp} value={form.status} onChange={set('status')}>
              {ATTENDANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Check In</label>
            <input className={inp} type="time" value={form.checkIn} onChange={set('checkIn')} />
          </div>
          <div>
            <label className={lbl}>Check Out</label>
            <input className={inp} type="time" value={form.checkOut} onChange={set('checkOut')} />
          </div>
          {!existing && (
            <div>
              <label className={lbl}>Shift Schedule</label>
              <select className={inp} value={form.shiftScheduleId} onChange={set('shiftScheduleId')}>
                <option value="">No shift</option>
                {shifts.filter(s => s.isActive).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
        </div>
        <div>
          <label className={lbl}>Notes</label>
          <textarea className={inp} rows={2} value={form.notes} onChange={set('notes')} placeholder="Optional notes…" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.date || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function AttendanceRecordsPage() {
  const qc = useQueryClient();
  const [filters, setFilters] = useState({ dateFrom: '', dateTo: '', status: '' });
  const { data: records = [] } = useQuery({
    queryKey: ['attendance-records', filters],
    queryFn: () => getAttendanceRecords({
      dateFrom: filters.dateFrom || undefined,
      dateTo: filters.dateTo || undefined,
      status: filters.status || undefined,
    }),
  });
  const [modal, setModal] = useState<{ open: boolean; row?: AttendanceRecordDto }>({ open: false });
  const del = useMutation({
    mutationFn: (id: number) => deleteAttendance(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance-records'] }),
  });

  const columns = [
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'date' as const, label: 'Date' },
    { key: 'shiftName' as const, label: 'Shift', render: (v: string | null) => v ?? '—' },
    { key: 'checkIn' as const, label: 'Check In', render: (v: string | null) => v ?? '—' },
    { key: 'checkOut' as const, label: 'Check Out', render: (v: string | null) => v ?? '—' },
    { key: 'workedHours' as const, label: 'Hours', render: (v: number | null) => v != null ? `${v.toFixed(1)}h` : '—' },
    { key: 'status' as const, label: 'Status', render: (v: string) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${statusColor[v] ?? ''}`}>{v}</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: AttendanceRecordDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this record?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Attendance Records</h1>
        <button onClick={() => setModal({ open: true })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> Mark Attendance
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">From</label>
          <input type="date" value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
            className="bg-navy-800 border border-navy-600 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">To</label>
          <input type="date" value={filters.dateTo} onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))}
            className="bg-navy-800 border border-navy-600 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          className="bg-navy-800 border border-navy-600 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All Statuses</option>
          {ATTENDANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={() => setFilters({ dateFrom: '', dateTo: '', status: '' })}
          className="px-3 py-1.5 text-xs text-slate-400 border border-navy-600 rounded-lg hover:bg-navy-800">Clear</button>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={records} columns={columns} searchKeys={['employeeName', 'date']} />
      </div>

      {modal.open && <RecordFormModal open onClose={() => setModal({ open: false })} existing={modal.row} />}
    </div>
  );
}
