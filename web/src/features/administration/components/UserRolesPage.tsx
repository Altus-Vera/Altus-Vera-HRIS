import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getUserRoles, createUserRole, updateUserRole, deleteUserRole, UserRoleDto, SystemPrivilegeDto, FieldGroup,
  SYSTEM_MODULES, DATA_SCOPES, FIELD_GROUPS,
} from '../api/administrationApi';

const chk = 'w-4 h-4 rounded border-line-strong bg-input text-primary focus:ring-primary';
const RIGHTS = ['canView', 'canAdd', 'canEdit', 'canDelete', 'canApprove'] as const;
type PrivMap = Record<string, SystemPrivilegeDto>;

const emptyPriv = (module: string): SystemPrivilegeDto =>
  ({ module, canView: false, canAdd: false, canEdit: false, canDelete: false, canApprove: false });

function buildPrivMap(privs: SystemPrivilegeDto[]): PrivMap {
  const map: PrivMap = {};
  SYSTEM_MODULES.forEach(m => { map[m.key] = emptyPriv(m.key); });
  privs.forEach(p => { map[p.module.toLowerCase()] = { ...emptyPriv(p.module.toLowerCase()), ...p, module: p.module.toLowerCase() }; });
  return map;
}

const scopeLabel = (v: number) => DATA_SCOPES.find(s => s.v === v)?.l ?? '—';

/**
 * Role-based access matrix: what each role can do per module, whose records it reaches
 * (data scope) and which sensitive parts of an employee record it can see.
 */
export function UserRolesPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['user-roles'], queryFn: getUserRoles });
  const [modal, setModal] = useState<{ open: boolean; row?: UserRoleDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<UserRoleDto | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSuperUser, setIsSuperUser] = useState(false);
  const [dataScope, setDataScope] = useState(5);
  const [fieldGroups, setFieldGroups] = useState<FieldGroup[]>([]);
  const [privMap, setPrivMap] = useState<PrivMap>(() => buildPrivMap([]));

  const save = useMutation({
    mutationFn: () => {
      const payload = { name, description: description || null, isSuperUser, dataScope, fieldGroups, systemPrivileges: Object.values(privMap) };
      return modal.row ? updateUserRole(modal.row.id, payload).then(() => {}) : createUserRole(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['user-roles'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteUserRole(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['user-roles'] }); setDeleteTarget(null); },
  });

  const open = (row?: UserRoleDto) => {
    setName(row?.name ?? ''); setDescription(row?.description ?? ''); setIsSuperUser(row?.isSuperUser ?? false);
    setDataScope(row?.dataScope ?? 5); setFieldGroups(row?.fieldGroups ?? []); setPrivMap(buildPrivMap(row?.systemPrivileges ?? []));
    setModal({ open: true, row });
  };
  const toggle = (module: string, key: (typeof RIGHTS)[number], on: boolean) =>
    setPrivMap(prev => {
      const p = { ...prev[module], [key]: on };
      // Any right implies view; removing view removes everything.
      if (on && key !== 'canView') p.canView = true;
      if (!on && key === 'canView') RIGHTS.forEach(r => { p[r] = false; });
      return { ...prev, [module]: p };
    });
  const toggleRow = (module: string, on: boolean) =>
    setPrivMap(prev => ({ ...prev, [module]: { ...prev[module], canView: on, canAdd: on, canEdit: on, canDelete: on, canApprove: on } }));

  const columns = [
    { key: 'name' as const, label: 'Role', render: (v: string, r: UserRoleDto) => (
      <div><div className="font-medium text-heading">{v}</div>{r.description && <div className="text-xs text-muted">{r.description}</div>}</div>
    ) },
    { key: 'dataScope' as const, label: 'Data scope', render: (v: number, r: UserRoleDto) => r.isSuperUser ? 'All (super user)' : scopeLabel(v) },
    { key: 'fieldGroups' as const, label: 'Sensitive fields', render: (v: FieldGroup[], r: UserRoleDto) => r.isSuperUser ? 'All' : (
      <div className="flex flex-wrap gap-1">{v.length ? v.map(g => <span key={g} className="px-1.5 py-0.5 rounded bg-subtle text-xs text-body">{g}</span>) : <span className="text-muted">None</span>}</div>
    ) },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: UserRoleDto) => (
        <div className="flex gap-1">
          <button onClick={() => open(row)} className="p-1 text-muted hover:text-primary" aria-label={`Edit ${row.name}`}><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-muted hover:text-danger" aria-label={`Delete ${row.name}`}><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-heading">Roles &amp; Access Matrix</h1>
            <p className="text-sm text-muted">What each role can do, whose records it reaches, and which sensitive fields it can see.</p>
          </div>
          <button onClick={() => open()} className="btn btn-primary btn-sm"><Plus size={15} /> New role</button>
        </div>
        <div className="card p-6">
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? `Edit role: ${modal.row.name}` : 'New role'} size="lg">
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Name</label>
              <input className="form-control" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Payroll Officer" />
            </div>
            <div>
              <label className="form-label">Description</label>
              <input className="form-control" value={description} onChange={e => setDescription(e.target.value)} maxLength={300} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
            <input type="checkbox" className={chk} checked={isSuperUser} onChange={e => setIsSuperUser(e.target.checked)} />
            Super user (full access to everything; use for system administrators only)
          </label>

          {!isSuperUser && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Data scope: whose records this role reaches</label>
                  <select className="form-control" value={dataScope} onChange={e => setDataScope(Number(e.target.value))}>
                    {DATA_SCOPES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
                  </select>
                  <p className="text-xs text-muted mt-1">Department and reports are worked out from the employee linked to the user account.</p>
                </div>
                <div>
                  <span className="form-label">Sensitive fields this role can see</span>
                  <div className="space-y-1">
                    {FIELD_GROUPS.map(g => (
                      <label key={g.key} className="flex items-start gap-2 text-sm text-body cursor-pointer">
                        <input type="checkbox" className={`${chk} mt-0.5`} checked={fieldGroups.includes(g.key)}
                          onChange={e => setFieldGroups(f => e.target.checked ? [...f, g.key] : f.filter(x => x !== g.key))} />
                        <span><span className="font-medium">{g.label}</span> <span className="text-xs text-muted">{g.hint}</span></span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-muted mt-1">Everyone always sees their own record in full.</p>
                </div>
              </div>

              <div className="overflow-x-auto border border-line rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-subtle text-heading">
                    <tr>
                      <th className="text-left px-3 py-2">Module</th>
                      {['View', 'Add', 'Edit', 'Delete', 'Approve', 'All'].map(h => <th key={h} className="px-3 py-2 text-center">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {SYSTEM_MODULES.map(m => {
                      const p = privMap[m.key];
                      const all = RIGHTS.every(r => p[r]);
                      return (
                        <tr key={m.key} className="border-t border-line">
                          <td className="px-3 py-1.5 text-body">{m.label}</td>
                          {RIGHTS.map(r => (
                            <td key={r} className="px-3 py-1.5 text-center">
                              <input type="checkbox" className={chk} checked={p[r]} aria-label={`${m.label} ${r.replace('can', '')}`}
                                onChange={e => toggle(m.key, r, e.target.checked)} />
                            </td>
                          ))}
                          <td className="px-3 py-1.5 text-center">
                            <input type="checkbox" className={chk} checked={all} aria-label={`${m.label} all rights`} onChange={e => toggleRow(m.key, e.target.checked)} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {save.isError && <p className="text-sm text-danger">Could not save the role.</p>}
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!name.trim() || save.isPending} className="btn btn-primary">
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
