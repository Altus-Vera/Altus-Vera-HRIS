import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { countryApi } from '@/services/api/organizationApi';
import {
  getTrainingInstitutes, createTrainingInstitute, updateTrainingInstitute, deleteTrainingInstitute,
  TrainingInstituteDto,
} from '../../api/trainingApi';

const inp = 'form-control';
const lbl = 'form-label';

export function InstitutesPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['training-institutes'], queryFn: getTrainingInstitutes });
  const { data: countries = [] } = useQuery({ queryKey: ['countries'], queryFn: countryApi.getAll });
  const [modal, setModal] = useState<{ open: boolean; row?: TrainingInstituteDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<TrainingInstituteDto | null>(null);
  const [form, setForm] = useState({ name: '', countryId: '' });

  const save = useMutation({
    mutationFn: () => {
      const payload = { name: form.name, countryId: form.countryId ? Number(form.countryId) : null };
      return modal.row ? updateTrainingInstitute(modal.row.id, payload).then(() => {}) : createTrainingInstitute(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-institutes'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteTrainingInstitute(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-institutes'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setForm({ name: '', countryId: '' }); setModal({ open: true }); };
  const openEdit = (row: TrainingInstituteDto) => {
    setForm({ name: row.name, countryId: row.countryId ? String(row.countryId) : '' });
    setModal({ open: true, row });
  };

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'countryName' as const, label: 'Country', render: (v: string | null) => v ?? '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: TrainingInstituteDto) => (
        <div className="flex gap-1">
          <button onClick={() => openEdit(row)} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold text-heading'>Institutes</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name', 'countryName']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Institute' : 'New Institute'}>
        <div className="space-y-4">
          <div>
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Institute name" />
          </div>
          <div>
            <label className={lbl}>Country</label>
            <select className={inp} value={form.countryId} onChange={e => setForm(f => ({ ...f, countryId: e.target.value }))}>
              <option value="">Select country</option>
              {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.name.trim() || save.isPending}
              className="btn btn-primary">
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  );
}
