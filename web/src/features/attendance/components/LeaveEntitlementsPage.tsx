import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getLeaveEntitlements, createLeaveEntitlement, updateLeaveEntitlement, deleteLeaveEntitlement,
  getLeaveTypes, LeaveEntitlementDto,
} from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const dateInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';
const tdInp = 'bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 w-full';

// ── Single entry modal ─────────────────────────────────────────────────────────

function EntitlementModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: LeaveEntitlementDto }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: leaveTypes = [] } = useQuery({ queryKey: ['leave-types', false], queryFn: () => getLeaveTypes(false) });

  const [form, setForm] = useState({
    employeeId: editing?.employeeId?.toString() ?? '',
    leaveTypeId: editing?.leaveTypeId?.toString() ?? '',
    startDate: editing?.startDate?.slice(0, 10) ?? '',
    endDate: editing?.endDate?.slice(0, 10) ?? '',
    daysEntitled: editing?.daysEntitled?.toString() ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId: parseInt(form.employeeId),
        leaveTypeId: parseInt(form.leaveTypeId),
        startDate: form.startDate,
        endDate: form.endDate,
        daysEntitled: parseFloat(form.daysEntitled),
      };
      return editing
        ? updateLeaveEntitlement(editing.id, { leaveTypeId: payload.leaveTypeId, startDate: payload.startDate, endDate: payload.endDate, daysEntitled: payload.daysEntitled }).then(() => {})
        : createLeaveEntitlement(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave-entitlements'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit Entitlement' : 'Add Entitlement'} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={lbl}>Employee <span className="text-red-400">*</span></label>
            <select className={inp} value={form.employeeId} onChange={set('employeeId')} disabled={!!editing}>
              <option value="">Select Employee</option>
              {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className={lbl}>Leave Type <span className="text-red-400">*</span></label>
            <select className={inp} value={form.leaveTypeId} onChange={set('leaveTypeId')}>
              <option value="">Select Type</option>
              {leaveTypes.map(t => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Start Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.startDate} onChange={set('startDate')} />
          </div>
          <div>
            <label className={lbl}>End Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={form.endDate} onChange={set('endDate')} />
          </div>
          <div className="col-span-2">
            <label className={lbl}>Days Entitled <span className="text-red-400">*</span></label>
            <input className={inp} type="number" step="0.5" min="0" value={form.daysEntitled} onChange={set('daysEntitled')} placeholder="e.g. 14" />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()}
            disabled={!form.employeeId || !form.leaveTypeId || !form.startDate || !form.endDate || !form.daysEntitled || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
            {save.isPending ? 'Saving…' : 'Submit'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Bulk Add page ─────────────────────────────────────────────────────────────

interface BulkEntRow { id: number; employeeId: string; daysEntitled: string }
let _eid = 1;

function BulkEntitlementPage({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = today.slice(0, 4) + '-01-01';
  const yearEnd = today.slice(0, 4) + '-12-31';

  const [startDate, setStartDate] = useState(yearStart);
  const [endDate, setEndDate] = useState(yearEnd);
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [defaultDays, setDefaultDays] = useState('');
  const [rows, setRows] = useState<BulkEntRow[]>([]);
  const [generated, setGenerated] = useState(false);

  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: leaveTypes = [] } = useQuery({ queryKey: ['leave-types', false], queryFn: () => getLeaveTypes(false) });

  const generate = () => {
    setRows(employees.map((e: any) => ({ id: _eid++, employeeId: e.id.toString(), daysEntitled: defaultDays })));
    setGenerated(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      for (const row of rows) {
        if (!row.employeeId || !row.daysEntitled || !leaveTypeId) continue;
        await createLeaveEntitlement({
          employeeId: parseInt(row.employeeId),
          leaveTypeId: parseInt(leaveTypeId),
          startDate, endDate,
          daysEntitled: parseFloat(row.daysEntitled),
        });
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave-entitlements'] }); onDone(); },
  });

  const empMap = new Map(employees.map((e: any) => [e.id.toString(), e]));

  return (
    <div className="p-6 space-y-5">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Leave Entitlements</button>
        <span>/</span>
        <span className="text-white">Bulk Add</span>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Start Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>End Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>Leave Type <span className="text-red-400">*</span></label>
            <select className={inp} value={leaveTypeId} onChange={e => setLeaveTypeId(e.target.value)}>
              <option value="">Select Leave Type</option>
              {leaveTypes.map(t => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Days Entitled <span className="text-red-400">*</span></label>
            <input className={inp} type="number" step="0.5" min="0" value={defaultDays}
              onChange={e => setDefaultDays(e.target.value)} placeholder="e.g. 14" />
          </div>
        </div>
        <button onClick={generate} disabled={!leaveTypeId || !startDate || !endDate}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          Generate Entries
        </button>
      </div>

      {generated && (
        <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy-800 border-b border-navy-700">
                <tr>
                  <th className="px-3 py-2 text-left text-slate-400 font-medium">Staff No</th>
                  <th className="px-3 py-2 text-left text-slate-400 font-medium">Employee Name</th>
                  <th className="px-3 py-2 text-left text-slate-400 font-medium w-32">Days Entitled</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => {
                  const emp: any = empMap.get(row.employeeId);
                  return (
                    <tr key={row.id} className="border-t border-navy-700">
                      <td className="px-3 py-2 text-slate-300">{emp?.employeeNo ?? '—'}</td>
                      <td className="px-3 py-2 text-slate-300">{emp?.fullName ?? '—'}</td>
                      <td className="px-3 py-2">
                        <input type="number" step="0.5" min="0" className={tdInp} value={row.daysEntitled}
                          onChange={e => setRows(prev => prev.map(r => r.id === row.id ? { ...r, daysEntitled: e.target.value } : r))} />
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr><td colSpan={3} className="px-4 py-6 text-center text-slate-500">No items to display</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!generated || rows.length === 0 || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// ── Main list page ─────────────────────────────────────────────────────────────

type ViewState = { mode: 'list' } | { mode: 'bulk' };

export function LeaveEntitlementsPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = today.slice(0, 4) + '-01-01';
  const yearEnd = today.slice(0, 4) + '-12-31';
  const [from, setFrom] = useState(yearStart);
  const [to, setTo] = useState(yearEnd);
  const [submitted, setSubmitted] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; editing?: LeaveEntitlementDto }>({ open: false });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: entitlements = [] } = useQuery({
    queryKey: ['leave-entitlements', from, to],
    queryFn: () => getLeaveEntitlements(),
    enabled: submitted,
  });

  const del = useMutation({
    mutationFn: (id: number) => deleteLeaveEntitlement(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leave-entitlements'] }),
  });

  if (view.mode === 'bulk') {
    return <BulkEntitlementPage onDone={() => setView({ mode: 'list' })} />;
  }

  const columns = [
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee Name' },
    { key: 'leaveTypeName' as const, label: 'Leave Type' },
    { key: 'startDate' as const, label: 'Start Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'endDate' as const, label: 'End Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'daysEntitled' as const, label: 'Days Entitled', render: (v: number) => `${v}` },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LeaveEntitlementDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, editing: row })}
            className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this entitlement?')) del.mutate(row.id); }}
            className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Leave Entitlements</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setModal({ open: true })}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
            <Plus size={15} /> New
          </button>
          <button onClick={() => setView({ mode: 'bulk' })}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg">
            <Plus size={15} /> Bulk Add
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Start Date</label>
          <input className={dateInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">End Date</label>
          <input className={dateInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <button onClick={() => setSubmitted(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          Submit
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={entitlements} columns={columns} searchKeys={['employeeName', 'employeeNo', 'leaveTypeName']} />
      </div>
      {modal.open && <EntitlementModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </div>
  );
}
