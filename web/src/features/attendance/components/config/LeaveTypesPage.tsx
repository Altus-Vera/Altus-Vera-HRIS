import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getLeaveTypes, createLeaveType, updateLeaveType, deleteLeaveType, LeaveTypeDto } from '../../api/attendanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input className={inp} value={form.name} onChange={set('name')} placeholder="e.g. Annual Leave" />
          </div>
          <div>
            <label className={lbl}>Code <span className="text-red-400">*</span></label>
            <input className={inp} value={form.code} onChange={set('code')} placeholder="e.g. AL" maxLength={5} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="shortLeave" checked={form.isShortLeave}
            onChange={e => setForm(f => ({ ...f, isShortLeave: e.target.checked }))}
            className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
          <label htmlFor="shortLeave" className="text-sm text-slate-300">Is Short Leave</label>
        </div>
        {form.isShortLeave && (
          <div>
            <label className={lbl}>Short Leave Minutes <span className="text-red-400">*</span></label>
            <input className={inp} type="number" value={form.shortLeaveMinutes} onChange={set('shortLeaveMinutes')} placeholder="e.g. 60" />
          </div>
        )}
        {editing && (
          <div className="flex items-center gap-2">
            <input type="checkbox" id="isActive" checked={form.isActive}
              onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
              className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
            <label htmlFor="isActive" className="text-sm text-slate-300">Active</label>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.name || !form.code || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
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
    { key: 'isShortLeave' as const, label: 'Short Leave', render: (v: boolean) => v ? <span className="text-xs text-blue-400">Yes</span> : '—' },
    { key: 'shortLeaveMinutes' as const, label: 'Short Leave Minutes', render: (v: number | null) => v ? `${v} min` : '—' },
    { key: 'isActive' as const, label: 'Status', render: (v: boolean) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${v ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-500/20 text-slate-400'}`}>{v ? 'Active' : 'Inactive'}</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LeaveTypeDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, editing: row })}
            className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this leave type?')) del.mutate(row.id); }}
            className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='bg-navy-900 rounded-xl border border-navy-700 p-5'>
        <div className='flex items-center justify-between mb-5'>
          <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Leave Types</h2>
          <button onClick={() => setModal({ open: true })}
            className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={types} columns={columns} searchKeys={['name', 'code']} />
      </div>
      {modal.open && <LeaveTypeModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </>
  );
}
