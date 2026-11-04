import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getTrainingCourseTypes, createTrainingCourseType, updateTrainingCourseType, deleteTrainingCourseType,
  TrainingCourseTypeDto,
} from '../../api/trainingApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';

export function CourseTypesPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['training-course-types'], queryFn: getTrainingCourseTypes });
  const [modal, setModal] = useState<{ open: boolean; row?: TrainingCourseTypeDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<TrainingCourseTypeDto | null>(null);
  const [name, setName] = useState('');

  const save = useMutation({
    mutationFn: () => modal.row ? updateTrainingCourseType(modal.row.id, { name }).then(() => {}) : createTrainingCourseType({ name }).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-course-types'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteTrainingCourseType(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-course-types'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setName(''); setModal({ open: true }); };
  const openEdit = (row: TrainingCourseTypeDto) => { setName(row.name); setModal({ open: true, row }); };

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: TrainingCourseTypeDto) => (
        <div className="flex gap-1">
          <button onClick={() => openEdit(row)} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='bg-navy-900 rounded-xl border border-navy-700 p-5'>
        <div className='flex items-center justify-between mb-5'>
          <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Training Course Types</h2>
          <button onClick={openNew} className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name']} />
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Course Type' : 'New Course Type'} size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Name <span className="text-red-400">*</span></label>
            <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Course type name" />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!name.trim() || save.isPending}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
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
