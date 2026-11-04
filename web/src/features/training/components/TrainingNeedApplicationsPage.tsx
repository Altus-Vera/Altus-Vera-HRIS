import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getTrainingNeeds, getTrainingNeedApplications, createTrainingNeedApplication,
  updateTrainingNeedApplication, deleteTrainingNeedApplication,
  TrainingNeedApplicationDto,
} from '../api/trainingApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

const DEFAULT_FORM = {
  employeeId: '', trainingNeedId: '', objective: '', approvedByName: '', approvedDate: '',
};

export function TrainingNeedApplicationsPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['training-need-applications'], queryFn: getTrainingNeedApplications });
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: needs = [] } = useQuery({ queryKey: ['training-needs'], queryFn: getTrainingNeeds });

  const [modal, setModal] = useState<{ open: boolean; row?: TrainingNeedApplicationDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<TrainingNeedApplicationDto | null>(null);
  const [form, setForm] = useState({ ...DEFAULT_FORM });

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId: Number(form.employeeId),
        trainingNeedId: form.trainingNeedId ? Number(form.trainingNeedId) : null,
        objective: form.objective || null,
        approvedByName: form.approvedByName || null,
        approvedDate: form.approvedDate || null,
      };
      return modal.row
        ? updateTrainingNeedApplication(modal.row.id, payload).then(() => {})
        : createTrainingNeedApplication(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-need-applications'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteTrainingNeedApplication(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-need-applications'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setForm({ ...DEFAULT_FORM }); setModal({ open: true }); };
  const openEdit = (row: TrainingNeedApplicationDto) => {
    setForm({
      employeeId: String(row.employeeId),
      trainingNeedId: row.trainingNeedId ? String(row.trainingNeedId) : '',
      objective: row.objective ?? '',
      approvedByName: row.approvedByName ?? '',
      approvedDate: row.approvedDate ?? '',
    });
    setModal({ open: true, row });
  };

  const columns = [
    { key: 'employeeName' as const, label: 'Employee Name' },
    { key: 'fullName' as const, label: 'Full Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: TrainingNeedApplicationDto) => (
        <div className="flex gap-1">
          <button onClick={() => openEdit(row)} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Training Need Applications</h1>
        <button onClick={openNew} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['employeeName', 'fullName']} />
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Application' : 'New Application'}>
        <div className="space-y-4">
          <div>
            <label className={lbl}>Employee <span className="text-red-400">*</span></label>
            <select className={inp} value={form.employeeId} onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}>
              <option value="">Select employee</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.nameWithInitials}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Training Need <span className="text-red-400">*</span></label>
            <select className={inp} value={form.trainingNeedId} onChange={e => setForm(f => ({ ...f, trainingNeedId: e.target.value }))}>
              <option value="">Select need</option>
              {needs.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Objective</label>
            <textarea className={inp} rows={2} value={form.objective} onChange={e => setForm(f => ({ ...f, objective: e.target.value }))} placeholder="Objective" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Approved By</label>
              <input className={inp} value={form.approvedByName} onChange={e => setForm(f => ({ ...f, approvedByName: e.target.value }))} placeholder="Approver name" />
            </div>
            <div>
              <label className={lbl}>Approved Date</label>
              <input type="date" className={inp} value={form.approvedDate} onChange={e => setForm(f => ({ ...f, approvedDate: e.target.value }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.employeeId || save.isPending}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete this application?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </div>
  );
}
