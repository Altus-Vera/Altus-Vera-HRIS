import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getTrainingCourses, createTrainingCourse, updateTrainingCourse, deleteTrainingCourse,
  getTrainingTypes, getTrainingResourcePersons, getTrainingNeeds,
  TrainingCourseDto, TrainingCourseExpenseItemDto,
} from '../api/trainingApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

interface ExpenseRow { expense: string; amount: string; perHead: boolean }
const emptyExpense = (): ExpenseRow => ({ expense: '', amount: '', perHead: false });

const DEFAULT_FORM = {
  name: '', description: '', typeId: '', dressCode: '',
  resourcePersonId: '', trainingNeedId: '',
};

export function TrainingCoursesPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['training-courses'], queryFn: getTrainingCourses });
  const { data: types = [] } = useQuery({ queryKey: ['training-types'], queryFn: getTrainingTypes });
  const { data: resourcePersons = [] } = useQuery({ queryKey: ['training-resource-persons'], queryFn: getTrainingResourcePersons });
  const { data: needs = [] } = useQuery({ queryKey: ['training-needs'], queryFn: getTrainingNeeds });

  const [modal, setModal] = useState<{ open: boolean; row?: TrainingCourseDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<TrainingCourseDto | null>(null);
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [expenses, setExpenses] = useState<ExpenseRow[]>([emptyExpense()]);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name,
        description: form.description || null,
        typeId: form.typeId ? Number(form.typeId) : null,
        dressCode: form.dressCode || null,
        resourcePersonId: form.resourcePersonId ? Number(form.resourcePersonId) : null,
        trainingNeedId: form.trainingNeedId ? Number(form.trainingNeedId) : null,
        expenseItems: expenses
          .filter(e => e.expense.trim())
          .map(e => ({ expense: e.expense, amount: parseFloat(e.amount) || 0, perHead: e.perHead })),
      };
      return modal.row
        ? updateTrainingCourse(modal.row.id, payload).then(() => {})
        : createTrainingCourse(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-courses'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteTrainingCourse(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['training-courses'] }); setDeleteTarget(null); },
  });

  const openNew = () => {
    setForm({ ...DEFAULT_FORM });
    setExpenses([emptyExpense()]);
    setModal({ open: true });
  };
  const openEdit = (row: TrainingCourseDto) => {
    setForm({
      name: row.name,
      description: row.description ?? '',
      typeId: row.typeId ? String(row.typeId) : '',
      dressCode: row.dressCode ?? '',
      resourcePersonId: row.resourcePersonId ? String(row.resourcePersonId) : '',
      trainingNeedId: row.trainingNeedId ? String(row.trainingNeedId) : '',
    });
    setExpenses(
      row.expenseItems.length
        ? row.expenseItems.map((e: TrainingCourseExpenseItemDto) => ({ expense: e.expense, amount: String(e.amount), perHead: e.perHead }))
        : [emptyExpense()],
    );
    setModal({ open: true, row });
  };

  const addExpense = () => setExpenses(prev => [...prev, emptyExpense()]);
  const removeExpense = (i: number) => setExpenses(prev => prev.filter((_, idx) => idx !== i));
  const updateExpense = (i: number, field: keyof ExpenseRow, value: string | boolean) =>
    setExpenses(prev => prev.map((e, idx) => idx === i ? { ...e, [field]: value } : e));

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'description' as const, label: 'Description', render: (v: string | null) => v ? <span className="truncate max-w-xs block">{v}</span> : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: TrainingCourseDto) => (
        <div className="flex gap-1">
          <button onClick={() => openEdit(row)} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">Training Courses</h1>
        <button onClick={openNew} className="btn btn-primary">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="card p-5">
        <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name']} />
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Training Course' : 'New Training Course'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className={lbl}>Name <span className="text-danger">*</span></label>
              <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Course name" />
            </div>
            <div className="col-span-2">
              <label className={lbl}>Description</label>
              <textarea className={inp} rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Description" />
            </div>
            <div>
              <label className={lbl}>Type <span className="text-danger">*</span></label>
              <select className={inp} value={form.typeId} onChange={e => setForm(f => ({ ...f, typeId: e.target.value }))}>
                <option value="">Select type</option>
                {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Dress Code <span className="text-danger">*</span></label>
              <input className={inp} value={form.dressCode} onChange={e => setForm(f => ({ ...f, dressCode: e.target.value }))} placeholder="e.g. Smart Casual" />
            </div>
            <div>
              <label className={lbl}>Resource Person <span className="text-danger">*</span></label>
              <select className={inp} value={form.resourcePersonId} onChange={e => setForm(f => ({ ...f, resourcePersonId: e.target.value }))}>
                <option value="">Select person</option>
                {resourcePersons.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Training Need <span className="text-danger">*</span></label>
              <select className={inp} value={form.trainingNeedId} onChange={e => setForm(f => ({ ...f, trainingNeedId: e.target.value }))}>
                <option value="">Select need</option>
                {needs.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="form-label !mb-0 whitespace-nowrap">Expense Items</label>
              <button onClick={addExpense} className="text-xs text-primary hover:text-primary-hover flex items-center gap-1"><Plus size={12} /> Add</button>
            </div>
            <div className="space-y-2">
              {expenses.map((e, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input className={inp} placeholder="Expense" value={e.expense} onChange={v => updateExpense(i, 'expense', v.target.value)} />
                  <input className={`${inp} w-28`} placeholder="Amount" type="number" value={e.amount} onChange={v => updateExpense(i, 'amount', v.target.value)} />
                  <label className="flex items-center gap-1 text-xs text-muted whitespace-nowrap">
                    <input type="checkbox" checked={e.perHead} onChange={v => updateExpense(i, 'perHead', v.target.checked)} className="accent-primary" />
                    Per Head
                  </label>
                  {expenses.length > 1 && (
                    <button onClick={() => removeExpense(i)} className="p-1 text-muted hover:text-danger"><Trash2 size={13} /></button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
    </div>
  );
}
