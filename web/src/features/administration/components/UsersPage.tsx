import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getUsers, createUser, updateUser, deleteUser, UserDto, getUserRoles, getLoginTimePolicies } from '../api/administrationApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'form-control';
const lbl = 'form-label';
const chk = 'w-4 h-4 rounded border-line-strong bg-input text-primary focus:ring-primary';

type Form = {
  username: string; name: string; mobileNo: string; email: string;
  roleId: string; isActive: boolean; isLocked: boolean;
  restrictLoginTimes: boolean; loginTimePolicyId: string; machineToken: string;
  setPassword: boolean; newPassword: string; confirmPassword: string;
  assignedEmployeeId: string; allowedPayGroups: string; showAllAttendanceData: boolean;
};

const emptyForm = (): Form => ({
  username: '', name: '', mobileNo: '', email: '', roleId: '', isActive: true, isLocked: false,
  restrictLoginTimes: false, loginTimePolicyId: '', machineToken: '', setPassword: false,
  newPassword: '', confirmPassword: '', assignedEmployeeId: '', allowedPayGroups: '', showAllAttendanceData: false,
});

const SCOPE_HINT: Record<number, string> = {
  1: 'Reaches all employees.', 2: 'Reaches employees of their own company.', 3: 'Reaches their own department and the units below it.',
  4: 'Reaches their direct and indirect reports.', 5: 'Reaches only their own record (self-service).',
};

export function UsersPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['admin-users'], queryFn: getUsers });
  const { data: roles = [] } = useQuery({ queryKey: ['user-roles'], queryFn: getUserRoles });
  const { data: policies = [] } = useQuery({ queryKey: ['login-time-policies'], queryFn: getLoginTimePolicies });
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [modal, setModal] = useState<{ open: boolean; row?: UserDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<UserDto | null>(null);
  const [form, setForm] = useState<Form>(emptyForm());

  const set = (patch: Partial<Form>) => setForm(f => ({ ...f, ...patch }));
  const selectedRole = roles.find(r => String(r.id) === form.roleId);
  const needsEmployee = !!selectedRole && !selectedRole.isSuperUser && selectedRole.dataScope >= 3;

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        username: form.username, name: form.name, mobileNo: form.mobileNo || null,
        email: form.email || null, roleId: form.roleId ? Number(form.roleId) : null,
        isActive: form.isActive, isLocked: form.isLocked,
        restrictLoginTimes: form.restrictLoginTimes,
        loginTimePolicyId: form.loginTimePolicyId ? Number(form.loginTimePolicyId) : null,
        machineToken: form.machineToken || null, setPassword: form.setPassword,
        newPassword: form.setPassword ? form.newPassword : null,
        assignedEmployeeId: form.assignedEmployeeId ? Number(form.assignedEmployeeId) : null,
        allowedPayGroups: form.allowedPayGroups || null, showAllAttendanceData: form.showAllAttendanceData,
      };
      return modal.row ? updateUser(modal.row.id, payload).then(() => {}) : createUser(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setForm(emptyForm()); setModal({ open: true }); };
  const openEdit = (row: UserDto) => {
    setForm({
      username: row.username, name: row.name, mobileNo: row.mobileNo ?? '',
      email: row.email ?? '', roleId: row.roleId ? String(row.roleId) : '',
      isActive: row.isActive, isLocked: row.isLocked,
      restrictLoginTimes: row.restrictLoginTimes,
      loginTimePolicyId: row.loginTimePolicyId ? String(row.loginTimePolicyId) : '',
      machineToken: row.machineToken ?? '', setPassword: false,
      newPassword: '', confirmPassword: '',
      assignedEmployeeId: row.assignedEmployeeId ? String(row.assignedEmployeeId) : '',
      allowedPayGroups: row.allowedPayGroups ?? '', showAllAttendanceData: row.showAllAttendanceData,
    });
    setModal({ open: true, row });
  };

  const columns = [
    { key: 'username' as const, label: 'Username' },
    { key: 'roleName' as const, label: 'Role', render: (v: string | null) => v ?? <span className="text-danger">No role</span> },
    { key: 'assignedEmployeeName' as const, label: 'Employee', render: (v: string | null) => v ?? <span className="text-muted">—</span> },
    { key: 'isActive' as const, label: 'Active', render: (v: boolean) => v ? <span className="text-success">Yes</span> : <span className="text-muted">No</span> },
    { key: 'isLocked' as const, label: 'Locked', render: (v: boolean) => v ? <span className="text-danger">Yes</span> : <span className="text-muted">No</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: UserDto) => (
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
          <h1 className='text-2xl font-bold text-heading'>Users</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['username', 'roleName']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit User' : 'New User'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Username <span className="text-danger">*</span></label>
              <input className={inp} value={form.username} onChange={e => set({ username: e.target.value })} placeholder="Username" />
            </div>
            <div>
              <label className={lbl}>Name <span className="text-danger">*</span></label>
              <input className={inp} value={form.name} onChange={e => set({ name: e.target.value })} placeholder="Full name" />
            </div>
            <div>
              <label className={lbl}>Mobile No <span className="text-danger">*</span></label>
              <input className={inp} value={form.mobileNo} onChange={e => set({ mobileNo: e.target.value })} placeholder="Mobile number" />
            </div>
            <div>
              <label className={lbl}>Email</label>
              <input className={inp} type="email" value={form.email} onChange={e => set({ email: e.target.value })} placeholder="Email address" />
            </div>
            <div>
              <label className={lbl}>Role</label>
              <select className={inp} value={form.roleId} onChange={e => set({ roleId: e.target.value })}>
                <option value="">Select role</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              {selectedRole && <p className="text-xs text-muted mt-1">{selectedRole.description ?? ''} {SCOPE_HINT[selectedRole.isSuperUser ? 1 : selectedRole.dataScope]}</p>}
            </div>
            <div>
              <label className={lbl}>Machine Token <span className="text-danger">*</span></label>
              <input className={inp} value={form.machineToken} onChange={e => set({ machineToken: e.target.value })} placeholder="Machine token" />
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
              <input type="checkbox" className={chk} checked={form.isActive} onChange={e => set({ isActive: e.target.checked })} />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
              <input type="checkbox" className={chk} checked={form.isLocked} onChange={e => set({ isLocked: e.target.checked })} />
              Locked
            </label>
            <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
              <input type="checkbox" className={chk} checked={form.restrictLoginTimes} onChange={e => set({ restrictLoginTimes: e.target.checked })} />
              Restrict Login Times
            </label>
            <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
              <input type="checkbox" className={chk} checked={form.showAllAttendanceData} onChange={e => set({ showAllAttendanceData: e.target.checked })} />
              Show All Attendance Data
            </label>
          </div>

          {form.restrictLoginTimes && (
            <div>
              <label className={lbl}>Login Time Policy</label>
              <select className={inp} value={form.loginTimePolicyId} onChange={e => set({ loginTimePolicyId: e.target.value })}>
                <option value="">Select policy</option>
                {policies.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Assigned Employee{needsEmployee && <span className="text-danger"> *</span>}</label>
              <select className={inp} value={form.assignedEmployeeId} onChange={e => set({ assignedEmployeeId: e.target.value })}>
                <option value="">Select employee</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.staffNo} · {e.nameWithInitials}</option>)}
              </select>
              {needsEmployee && <p className="text-xs text-muted mt-1">Required: this role's access is worked out from the linked employee.</p>}
            </div>
            <div>
              <label className={lbl}>Allowed Pay Groups</label>
              <input className={inp} value={form.allowedPayGroups} onChange={e => set({ allowedPayGroups: e.target.value })} placeholder="Pay groups" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
            <input type="checkbox" className={chk} checked={form.setPassword} onChange={e => set({ setPassword: e.target.checked })} />
            Set Password
          </label>

          {form.setPassword && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={lbl}>New Password <span className="text-danger">*</span></label>
                <input className={inp} type="password" value={form.newPassword} onChange={e => set({ newPassword: e.target.value })} />
              </div>
              <div>
                <label className={lbl}>Confirm New Password <span className="text-danger">*</span></label>
                <input className={inp} type="password" value={form.confirmPassword} onChange={e => set({ confirmPassword: e.target.value })} />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.username.trim() || !form.name.trim() || save.isPending}
              className="btn btn-primary">
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete user "${deleteTarget?.username}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  );
}
