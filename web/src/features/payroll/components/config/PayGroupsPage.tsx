import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getPayGroups, createPayGroup, updatePayGroup, deletePayGroup, PayGroupDto } from '../../api/payrollApi';
import { orgUnitApi } from '@/services/api/organizationApi';

const inp = 'form-control';
const lbl = 'form-label';

function PayGroupModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: PayGroupDto }) {
  const qc = useQueryClient();
  const { data: allOrgUnits = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() });
  const companies = (allOrgUnits as any[]).filter(o => o.isCompany);

  const [form, setForm] = useState({ name: editing?.name ?? '', companyId: editing?.companyId?.toString() ?? '' });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = { name: form.name, companyId: parseInt(form.companyId) };
      return editing ? updatePayGroup(editing.id, payload).then(() => {}) : createPayGroup(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-pay-groups'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit Pay Group' : 'Add Pay Group'}>
      <div className="space-y-4">
        <div>
          <label className={lbl}>Name <span className="text-danger">*</span></label>
          <input className={inp} value={form.name} onChange={set('name')} placeholder="e.g. Monthly Staff" />
        </div>
        <div>
          <label className={lbl}>Company <span className="text-danger">*</span></label>
          <select className={inp} value={form.companyId} onChange={set('companyId')}>
            <option value="">Select Company</option>
            {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.name || !form.companyId || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function PayGroupsPage() {
  const qc = useQueryClient();
  const { data: groups = [] } = useQuery({ queryKey: ['payroll-pay-groups'], queryFn: getPayGroups });
  const [modal, setModal] = useState<{ open: boolean; editing?: PayGroupDto }>({ open: false });

  const del = useMutation({
    mutationFn: (id: number) => deletePayGroup(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-pay-groups'] }),
  });

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'companyName' as const, label: 'Company' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: PayGroupDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this pay group?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold text-heading'>Pay Groups</h1>
          <button onClick={() => setModal({ open: true })}
            className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={groups} columns={columns} searchKeys={['name', 'companyName']} />
        </div>
      </div>
      {modal.open && <PayGroupModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </>
  );
}
