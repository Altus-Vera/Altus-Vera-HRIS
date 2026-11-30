import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getTrainingResourcePersons, createTrainingResourcePerson, updateTrainingResourcePerson, deleteTrainingResourcePerson,
  TrainingResourcePersonDto,
} from '../../api/trainingApi';

const inp = 'form-control';

export function ResourcePersonsPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['training-resource-persons'], queryFn: getTrainingResourcePersons });
  const [modal, setModal] = useState<{ open: boolean; row?: TrainingResourcePersonDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<TrainingResourcePersonDto | null>(null);
  const [name, setName] = useState('');

  const save = useMutation({
    mutationFn: () => modal.row ? updateTrainingResourcePerson(modal.row.id, { name }).then(() => {}) : createTrainingResourcePerson({ name }).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-resource-persons'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteTrainingResourcePerson(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-resource-persons'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setName(''); setModal({ open: true }); };
  const openEdit = (row: TrainingResourcePersonDto) => { setName(row.name); setModal({ open: true, row }); };

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: TrainingResourcePersonDto) => (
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
          <h1 className='text-2xl font-bold text-heading'>Resource Persons</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Resource Person' : 'New Resource Person'} size="sm">
        <div className="space-y-4">
          <div>
            <label className="form-label">Name <span className="text-danger">*</span></label>
            <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Resource person name" />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!name.trim() || save.isPending}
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
