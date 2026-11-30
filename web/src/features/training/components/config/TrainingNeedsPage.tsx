import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getTrainingNeeds, createTrainingNeed, updateTrainingNeed, deleteTrainingNeed,
  TrainingNeedDto,
} from '../../api/trainingApi';

const inp = 'form-control';

export function TrainingNeedsPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['training-needs'], queryFn: getTrainingNeeds });
  const [modal, setModal] = useState<{ open: boolean; row?: TrainingNeedDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<TrainingNeedDto | null>(null);
  const [name, setName] = useState('');

  const save = useMutation({
    mutationFn: () => modal.row ? updateTrainingNeed(modal.row.id, { name }).then(() => {}) : createTrainingNeed({ name }).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-needs'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteTrainingNeed(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-needs'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setName(''); setModal({ open: true }); };
  const openEdit = (row: TrainingNeedDto) => { setName(row.name); setModal({ open: true, row }); };

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: TrainingNeedDto) => (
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
          <h1 className='text-2xl font-bold text-heading'>Training Needs</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Training Need' : 'New Training Need'} size="sm">
        <div className="space-y-4">
          <div>
            <label className="form-label">Name <span className="text-danger">*</span></label>
            <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Training need name" />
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
