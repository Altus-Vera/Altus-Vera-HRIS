import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getLeaveEntitlements, createLeaveEntitlement, updateLeaveEntitlement, deleteLeaveEntitlement,
  getLeaveTypes, LeaveEntitlementDto,
  generateLeaveEntitlements,
} from '../api/attendanceApi';
import { employeeApi } from '@/features/employees/api/employeeApi';

const inp = 'form-control';
const lbl = 'form-label';
const dateInp = 'form-control';
const tdInp = 'form-control !h-8 !px-2.5 text-xs';

// â"€â"€ Single entry modal â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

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
            <label className={lbl}>Employee <span className="text-danger">*</span></label>
            <select className={inp} value={form.employeeId} onChange={set('employeeId')} disabled={!!editing}>
              <option value="">Select Employee</option>
              {employees.map((e: any) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className={lbl}>Leave Type <span className="text-danger">*</span></label>
            <select className={inp} value={form.leaveTypeId} onChange={set('leaveTypeId')}>
              <option value="">Select Type</option>
              {leaveTypes.map(t => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Start Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.startDate} onChange={set('startDate')} />
          </div>
          <div>
            <label className={lbl}>End Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.endDate} onChange={set('endDate')} />
          </div>
          <div className="col-span-2">
            <label className={lbl}>Days Entitled <span className="text-danger">*</span></label>
            <input className={inp} type="number" step="0.5" min="0" value={form.daysEntitled} onChange={set('daysEntitled')} placeholder="e.g. 14" />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()}
            disabled={!form.employeeId || !form.leaveTypeId || !form.startDate || !form.endDate || !form.daysEntitled || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Submit'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// â"€â"€ Bulk Add page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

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
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Leave Entitlements</button>
        <span>/</span>
        <span className="text-heading">Bulk Add</span>
      </div>

      <div className="card p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Start Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>End Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>Leave Type <span className="text-danger">*</span></label>
            <select className={inp} value={leaveTypeId} onChange={e => setLeaveTypeId(e.target.value)}>
              <option value="">Select Leave Type</option>
              {leaveTypes.map(t => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Days Entitled <span className="text-danger">*</span></label>
            <input className={inp} type="number" step="0.5" min="0" value={defaultDays}
              onChange={e => setDefaultDays(e.target.value)} placeholder="e.g. 14" />
          </div>
        </div>
        <button onClick={generate} disabled={!leaveTypeId || !startDate || !endDate}
          className="btn btn-primary">
          Generate Entries
        </button>
      </div>

      {generated && (
        <div className="card p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-subtle border-b border-line">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Staff No</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Employee Name</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-32">Days Entitled</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => {
                  const emp: any = empMap.get(row.employeeId);
                  return (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-3 py-2 text-body">{emp?.employeeNo ?? '—'}</td>
                      <td className="px-3 py-2 text-body">{emp?.fullName ?? '—'}</td>
                      <td className="px-3 py-2">
                        <input type="number" step="0.5" min="0" className={tdInp} value={row.daysEntitled}
                          onChange={e => setRows(prev => prev.map(r => r.id === row.id ? { ...r, daysEntitled: e.target.value } : r))} />
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr><td colSpan={3} className="px-4 py-6 text-center text-muted">No items to display</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!generated || rows.length === 0 || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// â"€â"€ Main list page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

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

  const [genResult, setGenResult] = useState('');
  const generate = useMutation({
    mutationFn: () => generateLeaveEntitlements({ year: Number(from.slice(0, 4)) }),
    onSuccess: (r) => {
      setGenResult(`Labour Act entitlements for ${from.slice(0, 4)}: ${r.created} created, ${r.updated} updated, ${r.skipped} employees skipped.`);
      qc.invalidateQueries({ queryKey: ['leave-entitlements'] });
    },
    onError: () => setGenResult('Could not generate entitlements.'),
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
            className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this entitlement?')) del.mutate(row.id); }}
            className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Leave Entitlements</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setModal({ open: true })}
            className="btn btn-primary">
            <Plus size={15} /> New
          </button>
          <button onClick={() => setView({ mode: 'bulk' })}
            className="btn btn-green">
            <Plus size={15} /> Bulk Add
          </button>
          <button onClick={() => { if (confirm(`Create or update annual, casual and sick leave for ${from.slice(0, 4)} from each employee's Labour Act rules?`)) generate.mutate(); }}
            disabled={generate.isPending} className="btn btn-secondary">
            {generate.isPending ? 'Generating...' : 'Generate from Labour Act'}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Start Date</label>
          <input className={dateInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">End Date</label>
          <input className={dateInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <button onClick={() => setSubmitted(true)}
          className="btn btn-primary">
          Submit
        </button>
      </div>
      {genResult && <p className="text-sm text-muted">{genResult}</p>}
      <div className="card p-5">
        <DataTable data={entitlements} columns={columns} searchKeys={['employeeName', 'employeeNo', 'leaveTypeName']} />
      </div>
      {modal.open && <EntitlementModal open editing={modal.editing} onClose={() => setModal({ open: false })} />}
    </div>
  );
}
