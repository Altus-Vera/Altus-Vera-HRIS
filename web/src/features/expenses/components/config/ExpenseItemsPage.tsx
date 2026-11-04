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

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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
          <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Expense Items</h2>
          <button onClick={openNew} className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name', 'categoryName']} />
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Expense Item' : 'New Expense Item'}>
        <div className="space-y-4">
          <div>
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Item name" />
          </div>
          <div>
            <label className={lbl}>Category <span className="text-red-400">*</span></label>
            <select className={inp} value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}>
              <option value="">Select category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.name.trim() || !form.categoryId || save.isPending}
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
