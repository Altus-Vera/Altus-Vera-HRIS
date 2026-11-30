import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getExpenseItems, createExpenseItem, updateExpenseItem, deleteExpenseItem, ExpenseItemDto,
  getExpenseCategories,
} from '../../api/expensesApi';

const inp = 'form-control';
const lbl = 'form-label';

export function ExpenseItemsPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['expense-items'], queryFn: getExpenseItems });
  const { data: categories = [] } = useQuery({ queryKey: ['expense-categories'], queryFn: getExpenseCategories });
  const [modal, setModal] = useState<{ open: boolean; row?: ExpenseItemDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<ExpenseItemDto | null>(null);
  const [form, setForm] = useState({ name: '', categoryId: '' });

  const save = useMutation({
    mutationFn: () => {
      const payload = { name: form.name, categoryId: form.categoryId ? Number(form.categoryId) : null };
      return modal.row ? updateExpenseItem(modal.row.id, payload).then(() => {}) : createExpenseItem(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expense-items'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteExpenseItem(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expense-items'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setForm({ name: '', categoryId: '' }); setModal({ open: true }); };
  const openEdit = (row: ExpenseItemDto) => {
    setForm({ name: row.name, categoryId: row.categoryId ? String(row.categoryId) : '' });
    setModal({ open: true, row });
  };

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'categoryName' as const, label: 'Category Name', render: (v: string | null) => v ?? '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: ExpenseItemDto) => (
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
          <h1 className='text-2xl font-bold text-heading'>Expense Items</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name', 'categoryName']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Expense Item' : 'New Expense Item'}>
        <div className="space-y-4">
          <div>
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Item name" />
          </div>
          <div>
            <label className={lbl}>Category <span className="text-danger">*</span></label>
            <select className={inp} value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}>
              <option value="">Select category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.name.trim() || !form.categoryId || save.isPending}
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
