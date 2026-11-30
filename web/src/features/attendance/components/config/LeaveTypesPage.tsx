import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getLeaveTypes, createLeaveType, updateLeaveType, deleteLeaveType, LeaveTypeDto } from '../../api/attendanceApi';

const inp = 'form-control';
const lbl = 'form-label';

type FormState = { name: string; code: string; isShortLeave: boolean; shortLeaveMinutes: string; isActive: boolean };

function LeaveTypeModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: LeaveTypeDto }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>({
    name: editing?.name ?? '',
    code: editing?.code ?? '',
    isShortLeave: editing?.isShortLeave ?? false,
    shortLeaveMinutes: editing?.shortLeaveMinutes?.toString() ?? '',
    isActive: editing?.isActive ?? true,
  });
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name, code: form.code,
        isShortLeave: form.isShortLeave,
        shortLeaveMinutes: form.isShortLeave && form.shortLeaveMinutes ? parseInt(form.shortLeaveMinutes) : null,
        ...(editing ? { isActive: form.isActive } : {}),
      };
      return editing
        ? updateLeaveType(editing.id, payload).then(() => {})
        : createLeaveType(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave-types'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit Leave Type' : 'Add Leave Type'}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={form.name} onChange={set('name')} placeholder="e.g. Annual Leave" />
          </div>
          <div>
            <label className={lbl}>Code <span className="text-danger">*</span></label>
            <input className={inp} value={form.code} onChange={set('code')} placeholder="e.g. AL" maxLength={5} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="shortLeave" checked={form.isShortLeave}
            onChange={e => setForm(f => ({ ...f, isShortLeave: e.target.checked }))}
            className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
          <label htmlFor="shortLeave" className="form-label">Is Short Leave</label>
        </div>
        {form.isShortLeave && (
          <div>
            <label className={lbl}>Short Leave Minutes <span className="text-danger">*</span></label>
            <input className={inp} type="number" value={form.shortLeaveMinutes} onChange={set('shortLeaveMinutes')} placeholder="e.g. 60" />
          </div>
        )}
        {editing && (
          <div className="flex items-center gap-2">
            <input type="checkbox" id="isActive" checked={form.isActive}
              onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
              className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
            <label htmlFor="isActive" className="form-label">Active</label>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.name || !form.code || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function LeaveTypesPage() {
  const qc = useQueryClient();
  const { data: types = [] } = useQuery({ queryKey: ['leave-types', false], queryFn: () => getLeaveTypes(false) });
  const [modal, setModal] = useState<{ open: boolean; editing?: LeaveTypeDto }>({ open: false });

  const del = useMutation({
    mutationFn: (id: number) => deleteLeaveType(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leave-types'] }),
  });

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'code' as const, label: 'Code' },
    { key: 'isShortLeave' as const, label: 'Short Leave', render: (v: boolean) => v ? <span className="text-xs text-primary">Yes</span> : '—' },
    { key: 'shortLeaveMinutes' as const, label: 'Short Leave Minutes', render: (v: number | null) => v ? `${v} min` : '—' },
    { key: 'isActive' as const, label: 'Status', render: (v: boolean) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${v ? 'bg-success-soft text-success' : 'bg-subtle text-muted'}`}>{v ? 'Active' : 'Inactive'}</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LeaveTypeDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, editing: row })}
            className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this leave type?')) del.mutate(row.id); }}
            className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold text-heading'>Leave Types</h1>
          <button onClick={() => setModal({ open: true })}
            className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={types} columns={columns} searchKeys={['name', 'code']} />
        </div>
      </div>
      {modal.open && <LeaveTypeModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </>
  );
}
