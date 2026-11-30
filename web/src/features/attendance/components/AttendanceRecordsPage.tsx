import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getAttendanceRecords, markAttendance, updateAttendance, deleteAttendance,
  getShifts, ATTENDANCE_STATUSES, AttendanceRecordDto,
} from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

const statusColor: Record<string, string> = {
  Present:  'bg-success-soft text-success',
  Absent:   'bg-danger-soft text-danger',
  HalfDay:  'bg-warning-soft text-warning',
  OnLeave:  'bg-primary-soft text-primary',
  Holiday:  'bg-accent-soft text-accent',
  Weekend:  'bg-subtle text-muted',
};

function RecordFormModal({ open, onClose, existing }: {
  open: boolean; onClose: () => void; existing?: AttendanceRecordDto;
}) {
  const qc = useQueryClient();
  const { data: shifts = [] } = useQuery({ queryKey: ['shifts'], queryFn: getShifts });
  const { data: employees = [] } = useQuery({ queryKey: ['employees-simple'], queryFn: () => employeeApi.getAll() });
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
              <label className={lbl}>Employee <span className="text-danger">*</span></label>
              <select className={inp} value={form.employeeId} onChange={set('employeeId')}>
                <option value="">Select Employee</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className={lbl}>Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.date} onChange={set('date')} disabled={!!existing} />
          </div>
          <div>
            <label className={lbl}>Status <span className="text-danger">*</span></label>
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
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.date || save.isPending}
            className="btn btn-primary">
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
          <button onClick={() => setModal({ open: true, row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this record?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">Attendance Records</h1>
        <button onClick={() => setModal({ open: true })}
          className="btn btn-primary">
          <Plus size={15} /> Mark Attendance
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">From</label>
          <input type="date" value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
            className="form-control !h-8 !px-2.5 text-xs" />
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">To</label>
          <input type="date" value={filters.dateTo} onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))}
            className="form-control !h-8 !px-2.5 text-xs" />
        </div>
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          className="form-control !h-8 !px-2.5 text-xs">
          <option value="">All Statuses</option>
          {ATTENDANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={() => setFilters({ dateFrom: '', dateTo: '', status: '' })}
          className="btn btn-secondary btn-sm">Clear</button>
      </div>

      <div className="card p-5">
        <DataTable data={records} columns={columns} searchKeys={['employeeName', 'date']} />
      </div>

      {modal.open && <RecordFormModal open onClose={() => setModal({ open: false })} existing={modal.row} />}
    </div>
  );
}
