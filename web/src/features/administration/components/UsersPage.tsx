import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getUsers, createUser, updateUser, deleteUser, UserDto, getUserRoles, getLoginTimePolicies } from '../api/administrationApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const chk = 'w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-500 focus:ring-blue-500';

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
    { key: 'roleName' as const, label: 'Role', render: (v: string | null) => v ?? '—' },
    { key: 'isActive' as const, label: 'Active', render: (v: boolean) => v ? <span className="text-green-400">Yes</span> : <span className="text-slate-500">No</span> },
    { key: 'isLocked' as const, label: 'Locked', render: (v: boolean) => v ? <span className="text-red-400">Yes</span> : <span className="text-slate-500">No</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: UserDto) => (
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
          <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Users</h2>
          <button onClick={openNew} className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['username', 'roleName']} />
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit User' : 'New User'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Username <span className="text-red-400">*</span></label>
              <input className={inp} value={form.username} onChange={e => set({ username: e.target.value })} placeholder="Username" />
            </div>
            <div>
              <label className={lbl}>Name <span className="text-red-400">*</span></label>
              <input className={inp} value={form.name} onChange={e => set({ name: e.target.value })} placeholder="Full name" />
            </div>
            <div>
              <label className={lbl}>Mobile No <span className="text-red-400">*</span></label>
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
            </div>
            <div>
              <label className={lbl}>Machine Token <span className="text-red-400">*</span></label>
              <input className={inp} value={form.machineToken} onChange={e => set({ machineToken: e.target.value })} placeholder="Machine token" />
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" className={chk} checked={form.isActive} onChange={e => set({ isActive: e.target.checked })} />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" className={chk} checked={form.isLocked} onChange={e => set({ isLocked: e.target.checked })} />
              Locked
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" className={chk} checked={form.restrictLoginTimes} onChange={e => set({ restrictLoginTimes: e.target.checked })} />
              Restrict Login Times
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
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
              <label className={lbl}>Assigned Employee</label>
              <select className={inp} value={form.assignedEmployeeId} onChange={e => set({ assignedEmployeeId: e.target.value })}>
                <option value="">Select employee</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.nameWithInitials}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Allowed Pay Groups</label>
              <input className={inp} value={form.allowedPayGroups} onChange={e => set({ allowedPayGroups: e.target.value })} placeholder="Pay groups" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" className={chk} checked={form.setPassword} onChange={e => set({ setPassword: e.target.checked })} />
            Set Password
          </label>

          {form.setPassword && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={lbl}>New Password <span className="text-red-400">*</span></label>
                <input className={inp} type="password" value={form.newPassword} onChange={e => set({ newPassword: e.target.value })} />
              </div>
              <div>
                <label className={lbl}>Confirm New Password <span className="text-red-400">*</span></label>
                <input className={inp} type="password" value={form.confirmPassword} onChange={e => set({ confirmPassword: e.target.value })} />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.username.trim() || !form.name.trim() || save.isPending}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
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
