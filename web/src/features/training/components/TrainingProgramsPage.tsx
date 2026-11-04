import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Users, Calendar } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getTrainingCourses, getTrainingPrograms, createTrainingProgram, updateTrainingProgram, deleteTrainingProgram,
  TrainingProgramDto,
} from '../api/trainingApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

interface SessionRow { date: string; venue: string; startTime: string; endTime: string }
const emptySession = (): SessionRow => ({ date: '', venue: '', startTime: '', endTime: '' });

const DEFAULT_FORM = { name: '', courseId: '', registrationCutOffDate: '', startDate: '', endDate: '' };

export function TrainingProgramsPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['training-programs'], queryFn: getTrainingPrograms });
  const { data: courses = [] } = useQuery({ queryKey: ['training-courses'], queryFn: getTrainingCourses });
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const [modal, setModal] = useState<{ open: boolean; row?: TrainingProgramDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<TrainingProgramDto | null>(null);
  const [tab, setTab] = useState<'details' | 'participants' | 'sessions'>('details');
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [participantIds, setParticipantIds] = useState<number[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([emptySession()]);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name,
        courseId: form.courseId ? Number(form.courseId) : null,
        registrationCutOffDate: form.registrationCutOffDate || null,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        participantEmployeeIds: participantIds,
        sessions: sessions
          .filter(s => s.date)
          .map(s => ({ date: s.date, venue: s.venue || null, startTime: s.startTime || null, endTime: s.endTime || null })),
      };
      return modal.row
        ? updateTrainingProgram(modal.row.id, payload).then(() => {})
        : createTrainingProgram(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-programs'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteTrainingProgram(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-programs'] }); setDeleteTarget(null); },
  });

  const openNew = () => {
    setForm({ ...DEFAULT_FORM });
    setParticipantIds([]);
    setSessions([emptySession()]);
    setTab('details');
    setModal({ open: true });
  };
  const openEdit = (row: TrainingProgramDto) => {
    setForm({
      name: row.name,
      courseId: row.courseId ? String(row.courseId) : '',
      registrationCutOffDate: row.registrationCutOffDate ?? '',
      startDate: row.startDate ?? '',
      endDate: row.endDate ?? '',
    });
    setParticipantIds(row.participants.map(p => p.employeeId));
    setSessions(
      row.sessions.length
        ? row.sessions.map(s => ({ date: s.date, venue: s.venue ?? '', startTime: s.startTime ?? '', endTime: s.endTime ?? '' }))
        : [emptySession()],
    );
    setTab('details');
    setModal({ open: true, row });
  };

  const toggleParticipant = (empId: number) =>
    setParticipantIds(prev => prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId]);
  const addSession = () => setSessions(prev => [...prev, emptySession()]);
  const removeSession = (i: number) => setSessions(prev => prev.filter((_, idx) => idx !== i));
  const updateSession = (i: number, field: keyof SessionRow, value: string) =>
    setSessions(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));

  const columns = [
    { key: 'courseName' as const, label: 'Course', render: (v: string | null) => v ?? '—' },
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: TrainingProgramDto) => (
        <div className="flex gap-1">
          <button onClick={() => openEdit(row)} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  const tabBtn = (t: typeof tab, label: string, Icon: React.ElementType) => (
    <button onClick={() => setTab(t)}
      className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-300'}`}>
      <Icon size={14} /> {label}
    </button>
  );

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Training Programs</h1>
        <button onClick={openNew} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name', 'courseName']} />
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Training Program' : 'New Training Program'} size="lg">
        <div className="space-y-0">
          <div className="flex border-b border-navy-700 mb-4">
            {tabBtn('details', 'Details', Calendar)}
            {tabBtn('participants', `Participants (${participantIds.length})`, Users)}
            {tabBtn('sessions', `Sessions (${sessions.filter(s => s.date).length})`, Calendar)}
          </div>

          {tab === 'details' && (
            <div className="space-y-4">
              <div>
                <label className={lbl}>Name <span className="text-red-400">*</span></label>
                <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Program name" />
              </div>
              <div>
                <label className={lbl}>Course <span className="text-red-400">*</span></label>
                <select className={inp} value={form.courseId} onChange={e => setForm(f => ({ ...f, courseId: e.target.value }))}>
                  <option value="">Select course</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className={lbl}>Registration Cut-Off</label>
                  <input type="date" className={inp} value={form.registrationCutOffDate} onChange={e => setForm(f => ({ ...f, registrationCutOffDate: e.target.value }))} />
                </div>
                <div>
                  <label className={lbl}>Start Date</label>
                  <input type="date" className={inp} value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
                </div>
                <div>
                  <label className={lbl}>End Date</label>
                  <input type="date" className={inp} value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} />
                </div>
              </div>
            </div>
          )}

          {tab === 'participants' && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {employees.map(emp => (
                <label key={emp.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-navy-800 cursor-pointer">
                  <input type="checkbox" checked={participantIds.includes(emp.id)} onChange={() => toggleParticipant(emp.id)} className="accent-blue-500" />
                  <span className="text-sm text-slate-300">{emp.nameWithInitials}</span>
                </label>
              ))}
            </div>
          )}

          {tab === 'sessions' && (
            <div className="space-y-3">
              {sessions.map((s, i) => (
                <div key={i} className="grid grid-cols-4 gap-2 items-center">
                  <input type="date" className={inp} value={s.date} onChange={e => updateSession(i, 'date', e.target.value)} />
                  <input className={inp} placeholder="Venue" value={s.venue} onChange={e => updateSession(i, 'venue', e.target.value)} />
                  <input type="time" className={inp} value={s.startTime} onChange={e => updateSession(i, 'startTime', e.target.value)} />
                  <div className="flex gap-2 items-center">
                    <input type="time" className={inp} value={s.endTime} onChange={e => updateSession(i, 'endTime', e.target.value)} />
                    {sessions.length > 1 && (
                      <button onClick={() => removeSession(i)} className="p-1 text-slate-500 hover:text-red-400 shrink-0"><Trash2 size={13} /></button>
                    )}
                  </div>
                </div>
              ))}
              <button onClick={addSession} className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 mt-1"><Plus size={12} /> Add Session</button>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4 border-t border-navy-700 mt-4">
            <button onClick={() => setModal({ open: false })} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.name.trim() || save.isPending}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </div>
  );
}
