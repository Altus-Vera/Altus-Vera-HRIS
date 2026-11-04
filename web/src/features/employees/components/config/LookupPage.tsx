import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, X, Check } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { DataTable } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';

interface NameOnly { id: number; name: string; }

interface LookupPageProps<T extends NameOnly> {
  title: string;
  queryKey: string;
  fetchFn: () => Promise<T[]>;
  createFn: (data: Partial<T>) => Promise<number>;
  updateFn: (id: number, data: Partial<T>) => Promise<unknown>;
  deleteFn: (id: number) => Promise<unknown>;
  columns: Column<T>[];
  renderForm: (value: Partial<T>, onChange: (v: Partial<T>) => void) => React.ReactNode;
  emptyForm: Partial<T>;
}

export default function LookupPage<T extends NameOnly>({
  title,
  queryKey,
  fetchFn,
  createFn,
  updateFn,
  deleteFn,
  columns,
  renderForm,
  emptyForm,
}: LookupPageProps<T>) {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [form, setForm] = useState<Partial<T>>(emptyForm);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const { data = [], isLoading } = useQuery({ queryKey: [queryKey], queryFn: fetchFn });

  const invalidate = () => qc.invalidateQueries({ queryKey: [queryKey] });

  const saveMut = useMutation({
    mutationFn: () => editing ? updateFn(editing.id, form) : createFn(form),
    onSuccess: () => { invalidate(); closeModal(); },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => deleteFn(id),
    onSuccess: () => { invalidate(); setDeleteConfirm(null); },
  });

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (row: T) => { setEditing(row); setForm(row as Partial<T>); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditing(null); setForm(emptyForm); };

  const actionColumn: Column<T> = {
    key: 'actions',
    header: '',
    render: (row) => (
      <div className="flex gap-1 justify-end">
        <button onClick={() => openEdit(row)} className="p-1 text-gray-400 hover:text-navy-700 rounded">
          <Pencil size={14} />
        </button>
        <button onClick={() => setDeleteConfirm(row.id)} className="p-1 text-gray-400 hover:text-red-600 rounded">
          <Trash2 size={14} />
        </button>
      </div>
    ),
  };

  const allColumns = [...columns, actionColumn];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-gray-800">{title}</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-navy-700 text-white text-sm rounded hover:bg-navy-800"
        >
          <Plus size={15} />
          Add New
        </button>
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <DataTable
          columns={allColumns}
          data={data}
          isLoading={isLoading}
          rowKey={(r) => r.id}
        />
      </div>

      {/* Create / Edit Modal */}
      <Modal title={editing ? `Edit ${title}` : `Add ${title}`} open={modalOpen} onClose={closeModal} size="sm">
        <div className="space-y-4">
          {renderForm(form, setForm)}
          {saveMut.isError && (
            <p className="text-sm text-red-600">An error occurred. Please try again.</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={closeModal} className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50">
              Cancel
            </button>
            <button
              onClick={() => saveMut.mutate()}
              disabled={saveMut.isPending}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-navy-700 text-white rounded hover:bg-navy-800 disabled:opacity-60"
            >
              <Check size={14} />
              {saveMut.isPending ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal title="Confirm Delete" open={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} size="sm">
        <p className="text-sm text-gray-600 mb-4">Are you sure you want to delete this record? This action cannot be undone.</p>
        <div className="flex justify-end gap-2">
          <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => deleteConfirm !== null && deleteMut.mutate(deleteConfirm)}
            disabled={deleteMut.isPending}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-60"
          >
            <Trash2 size={14} />
            {deleteMut.isPending ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
