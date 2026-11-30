import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, ChevronRight, ChevronDown } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getUserRoles, createUserRole, updateUserRole, deleteUserRole, UserRoleDto, SystemPrivilegeDto, SYSTEM_MODULES } from '../api/administrationApi';

const inp = 'form-control';
const lbl = 'form-label';
const chk = 'w-4 h-4 rounded border-line-strong bg-input text-primary focus:ring-primary';

type PrivMap = Record<string, SystemPrivilegeDto>;

const defaultPriv = (module: string): SystemPrivilegeDto => ({ module, canView: false, canAdd: false, canEdit: false, canDelete: false });

function buildPrivMap(privs: SystemPrivilegeDto[]): PrivMap {
  const map: PrivMap = {};
  SYSTEM_MODULES.forEach(m => { map[m] = defaultPriv(m); });
  privs.forEach(p => { map[p.module] = { ...p }; });
  return map;
}

function PrivRow({ module, priv, onChange }: { module: string; priv: SystemPrivilegeDto; onChange: (p: SystemPrivilegeDto) => void }) {
  const [open, setOpen] = useState(false);
  const anyOn = priv.canView || priv.canAdd || priv.canEdit || priv.canDelete;

  return (
    <div className="border border-line rounded-lg overflow-hidden">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2 bg-subtle hover:bg-subtle text-sm text-heading">
        <span className="flex items-center gap-2">
          {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          {module}
        </span>
        {anyOn && <span className="text-xs text-primary">configured</span>}
      </button>
      {open && (
        <div className="px-4 py-3 bg-surface flex flex-wrap gap-6">
          {(['canView', 'canAdd', 'canEdit', 'canDelete'] as const).map(key => (
            <label key={key} className="flex items-center gap-2 text-sm text-body cursor-pointer">
              <input type="checkbox" className={chk} checked={priv[key]} onChange={e => onChange({ ...priv, [key]: e.target.checked })} />
              {key.replace('can', '')}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export function UserRolesPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['user-roles'], queryFn: getUserRoles });
  const [modal, setModal] = useState<{ open: boolean; row?: UserRoleDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<UserRoleDto | null>(null);
  const [name, setName] = useState('');
  const [isSuperUser, setIsSuperUser] = useState(false);
  const [privMap, setPrivMap] = useState<PrivMap>(() => buildPrivMap([]));

  const save = useMutation({
    mutationFn: () => {
      const payload = { name, isSuperUser, systemPrivileges: Object.values(privMap) };
      return modal.row ? updateUserRole(modal.row.id, payload).then(() => {}) : createUserRole(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['user-roles'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteUserRole(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['user-roles'] }); setDeleteTarget(null); },
  });

  const openNew = () => {
    setName(''); setIsSuperUser(false); setPrivMap(buildPrivMap([]));
    setModal({ open: true });
  };
  const openEdit = (row: UserRoleDto) => {
    setName(row.name); setIsSuperUser(row.isSuperUser); setPrivMap(buildPrivMap(row.systemPrivileges));
    setModal({ open: true, row });
  };

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'isSuperUser' as const, label: 'Is Superviser', render: (v: boolean) => v ? <span className="text-success">Yes</span> : <span className="text-muted">No</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: UserRoleDto) => (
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
          <h1 className='text-2xl font-bold text-heading'>User Roles</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit User Role' : 'New User Role'} size="lg">
        <div className="space-y-4">
          <div>
            <label className={lbl}>Name</label>
            <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Role name" />
          </div>
          <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
            <input type="checkbox" className={chk} checked={isSuperUser} onChange={e => setIsSuperUser(e.target.checked)} />
            Super User
          </label>

          <div>
            <p className="text-sm font-medium text-body mb-2">System Privileges</p>
            <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
              {SYSTEM_MODULES.map(m => (
                <PrivRow key={m} module={m} priv={privMap[m]} onChange={p => setPrivMap(prev => ({ ...prev, [m]: p }))} />
              ))}
            </div>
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

      <ConfirmDialog open={!!deleteTarget} message={`Delete role "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  );
}
