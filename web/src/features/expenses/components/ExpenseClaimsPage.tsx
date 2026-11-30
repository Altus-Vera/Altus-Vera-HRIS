import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Send, CheckCircle, XCircle, Eye } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getExpenseClaims, createExpenseClaim, updateExpenseClaim,
  submitExpenseClaim, approveExpenseClaim, rejectExpenseClaim, deleteExpenseClaim,
  getExpenseTypes, getExpenseItems,
  ExpenseClaimDto,
} from '../api/expensesApi';

const inp = 'form-control';
const lbl = 'form-label';

interface LineRow { key: number; expenseItemId: string; description: string; quantity: string; unitRate: string; receiptNo: string }
let _lineKey = 1;

function ClaimForm({ editing, onClose }: { editing?: ExpenseClaimDto; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: expenseTypes = [] } = useQuery({ queryKey: ['expense-types'], queryFn: getExpenseTypes });
  const { data: expenseItems = [] } = useQuery({ queryKey: ['expense-items'], queryFn: getExpenseItems });

  const [form, setForm] = useState({
    employeeId: editing?.employeeId?.toString() ?? '',
    claimDate: editing?.claimDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    expenseTypeId: editing?.expenseTypeId?.toString() ?? '',
    description: editing?.description ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const [lines, setLines] = useState<LineRow[]>(
    editing?.lines?.map(l => ({
      key: _lineKey++,
      expenseItemId: l.expenseItemId?.toString() ?? '',
      description: l.description,
      quantity: l.quantity.toString(),
      unitRate: l.unitRate.toString(),
      receiptNo: l.receiptNo ?? '',
    })) ?? [{ key: _lineKey++, expenseItemId: '', description: '', quantity: '1', unitRate: '0', receiptNo: '' }]
  );

  const addLine = () => setLines(r => [...r, { key: _lineKey++, expenseItemId: '', description: '', quantity: '1', unitRate: '0', receiptNo: '' }]);
  const removeLine = (key: number) => setLines(r => r.filter(l => l.key !== key));
  const updateLine = (key: number, field: keyof Omit<LineRow, 'key'>, value: string) =>
    setLines(r => r.map(l => l.key === key ? { ...l, [field]: value } : l));

  const totalAmount = lines.reduce((s, l) => s + (parseFloat(l.quantity) || 0) * (parseFloat(l.unitRate) || 0), 0);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId: parseInt(form.employeeId),
        claimDate: form.claimDate,
        expenseTypeId: form.expenseTypeId ? parseInt(form.expenseTypeId) : null,
        description: form.description || null,
        lines: lines.map(l => ({
          expenseItemId: l.expenseItemId ? parseInt(l.expenseItemId) : null,
          description: l.description,
          quantity: parseFloat(l.quantity) || 1,
          unitRate: parseFloat(l.unitRate) || 0,
          receiptNo: l.receiptNo || null,
        })),
      };
      return editing ? updateExpenseClaim(editing.id, payload).then(() => {}) : createExpenseClaim(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expense-claims'] }); onClose(); },
  });

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Expense Claim' : 'New Expense Claim'} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Employee <span className="text-danger">*</span></label>
            <select className={inp} value={form.employeeId} onChange={set('employeeId')}>
              <option value="">Select Employee</option>
              {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.nameWithInitials} ({e.staffNo})</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Claim Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.claimDate} onChange={set('claimDate')} />
          </div>
          <div>
            <label className={lbl}>Expense Type</label>
            <select className={inp} value={form.expenseTypeId} onChange={set('expenseTypeId')}>
              <option value="">Select Type</option>
              {(expenseTypes as any[]).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Description</label>
            <input className={inp} value={form.description} onChange={set('description')} placeholder="Optional" />
          </div>
        </div>

        {/* Line items */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="form-label !mb-0 whitespace-nowrap">Expense Lines</label>
            <button onClick={addLine} className="btn btn-primary btn-sm">+ Add Line</button>
          </div>
          <div className="border border-line rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-subtle border-b border-line">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Item</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Description</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-20">Qty</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-24">Rate</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap w-24">Amount</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Receipt No</th>
                  <th className="px-3 py-2 w-8" />
                </tr>
              </thead>
              <tbody>
                {lines.map(line => {
                  const amt = (parseFloat(line.quantity) || 0) * (parseFloat(line.unitRate) || 0);
                  return (
                    <tr key={line.key} className="border-t border-line">
                      <td className="px-2 py-1">
                        <select className="form-control !h-8 !px-2.5 text-xs"
                          value={line.expenseItemId}
                          onChange={e => {
                            const item = (expenseItems as any[]).find(i => i.id.toString() === e.target.value);
                            updateLine(line.key, 'expenseItemId', e.target.value);
                            if (item) {
                              updateLine(line.key, 'description', item.name);
                              if (item.rate) updateLine(line.key, 'unitRate', item.rate.toString());
                            }
                          }}>
                          <option value="">— custom —</option>
                          {(expenseItems as any[]).map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                        </select>
                      </td>
                      <td className="px-2 py-1">
                        <input className="form-control !h-8 !px-2.5 text-xs"
                          value={line.description} onChange={e => updateLine(line.key, 'description', e.target.value)} />
                      </td>
                      <td className="px-2 py-1">
                        <input type="number" step="0.01" className="form-control !h-8 !px-2.5 text-xs"
                          value={line.quantity} onChange={e => updateLine(line.key, 'quantity', e.target.value)} />
                      </td>
                      <td className="px-2 py-1">
                        <input type="number" step="0.01" className="form-control !h-8 !px-2.5 text-xs"
                          value={line.unitRate} onChange={e => updateLine(line.key, 'unitRate', e.target.value)} />
                      </td>
                      <td className="px-3 py-1 text-body text-xs">{amt.toFixed(2)}</td>
                      <td className="px-2 py-1">
                        <input className="form-control !h-8 !px-2.5 text-xs"
                          value={line.receiptNo} onChange={e => updateLine(line.key, 'receiptNo', e.target.value)} placeholder="Optional" />
                      </td>
                      <td className="px-2 py-1">
                        {lines.length > 1 && (
                          <button onClick={() => removeLine(line.key)} className="p-0.5 text-muted hover:text-danger"><Trash2 size={12} /></button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-subtle border-t border-line">
                <tr>
                  <td colSpan={4} className="px-3 py-2 text-right text-xs font-medium text-body">Total</td>
                  <td className="px-3 py-2 text-sm font-bold text-heading">{totalAmount.toFixed(2)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()}
            disabled={!form.employeeId || !form.claimDate || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function RejectClaimModal({ claim, onClose }: { claim: ExpenseClaimDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const reject = useMutation({
    mutationFn: () => rejectExpenseClaim(claim.id, reason).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expense-claims'] }); onClose(); },
  });
  return (
    <Modal open onClose={onClose} title="Reject Expense Claim" size="sm">
      <div className="space-y-4">
        <p className="text-sm text-body">Rejecting claim for <strong>{claim.employeeName}</strong> — {claim.claimDate?.slice(0, 10)}</p>
        <div>
          <label className={lbl}>Rejection Reason</label>
          <textarea className={inp} rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Enter reason…" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => reject.mutate()} disabled={reject.isPending}
            className="btn btn-danger">
            {reject.isPending ? 'Rejecting…' : 'Reject'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function ViewClaimModal({ claim, onClose }: { claim: ExpenseClaimDto; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} title={`Expense Claim — ${claim.employeeName}`} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-muted">Date:</span> <span className="text-heading">{claim.claimDate?.slice(0, 10)}</span></div>
          <div><span className="text-muted">Type:</span> <span className="text-heading">{claim.expenseTypeName ?? '—'}</span></div>
          <div><span className="text-muted">Status:</span> <span className="text-heading">{claim.status}</span></div>
          <div><span className="text-muted">Total:</span> <span className="text-heading font-bold">{claim.totalAmount?.toFixed(2)}</span></div>
        </div>
        {claim.description && <p className="text-sm text-body">{claim.description}</p>}
        {claim.rejectionReason && (
          <div className="bg-danger-soft border border-danger/30 rounded-lg p-3">
            <p className="text-xs text-danger font-medium mb-0.5">Rejection Reason</p>
            <p className="text-sm text-danger">{claim.rejectionReason}</p>
          </div>
        )}
        <div className="border border-line rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-subtle border-b border-line">
              <tr>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Description</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Qty</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Rate</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Amount</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Receipt</th>
              </tr>
            </thead>
            <tbody>
              {(claim.lines ?? []).map(l => (
                <tr key={l.id} className="border-t border-line">
                  <td className="px-3 py-2 text-body">{l.description || l.expenseItemName || '—'}</td>
                  <td className="px-3 py-2 text-right text-body">{l.quantity}</td>
                  <td className="px-3 py-2 text-right text-body">{l.unitRate?.toFixed(2)}</td>
                  <td className="px-3 py-2 text-right text-heading font-medium">{l.amount?.toFixed(2)}</td>
                  <td className="px-3 py-2 text-muted">{l.receiptNo ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end">
          <button onClick={onClose} className="btn btn-secondary">Close</button>
        </div>
      </div>
    </Modal>
  );
}

export function ExpenseClaimsPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const { data: claims = [], isLoading } = useQuery({
    queryKey: ['expense-claims', statusFilter],
    queryFn: () => getExpenseClaims(statusFilter ? { status: statusFilter } : undefined),
  });
  const [modal, setModal] = useState<{ open: boolean; row?: ExpenseClaimDto }>({ open: false });
  const [viewTarget, setViewTarget] = useState<ExpenseClaimDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ExpenseClaimDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseClaimDto | null>(null);

  const submit = useMutation({
    mutationFn: (id: number) => submitExpenseClaim(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expense-claims'] }),
  });
  const approve = useMutation({
    mutationFn: (id: number) => approveExpenseClaim(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expense-claims'] }),
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteExpenseClaim(id).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expense-claims'] }); setDeleteTarget(null); },
  });

  const statusBadge = (s: string) => {
    const cls =
      s === 'Approved' ? 'bg-success-soft text-success' :
      s === 'Rejected' ? 'bg-danger-soft text-danger' :
      s === 'Submitted' ? 'bg-primary-soft text-primary' :
      'bg-subtle text-muted';
    return <span className={`text-xs px-2 py-0.5 rounded font-medium ${cls}`}>{s}</span>;
  };

  const columns = [
    { key: 'claimDate' as const, label: 'Date', render: (v: string) => v?.slice(0, 10) ?? '—' },
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'expenseTypeName' as const, label: 'Type', render: (v: string | null) => v ?? '—' },
    { key: 'totalAmount' as const, label: 'Amount', render: (v: number) => <span className="font-medium">{v?.toFixed(2)}</span> },
    { key: 'status' as const, label: 'Status', render: statusBadge },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: ExpenseClaimDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setViewTarget(row)} className="p-1 text-muted hover:text-primary-hover" title="View"><Eye size={14} /></button>
          {row.status === 'Draft' && (
            <>
              <button onClick={() => setModal({ open: true, row })} className="p-1 text-muted hover:text-primary" title="Edit"><Pencil size={14} /></button>
              <button onClick={() => submit.mutate(row.id)} className="p-1 text-muted hover:text-primary" title="Submit"><Send size={14} /></button>
            </>
          )}
          {row.status === 'Submitted' && (
            <>
              <button onClick={() => approve.mutate(row.id)} className="p-1 text-muted hover:text-success" title="Approve"><CheckCircle size={14} /></button>
              <button onClick={() => setRejectTarget(row)} className="p-1 text-muted hover:text-danger" title="Reject"><XCircle size={14} /></button>
            </>
          )}
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-muted hover:text-danger" title="Delete"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-heading">Expense Claims</h1>
          <button onClick={() => setModal({ open: true })}
            className="btn btn-primary">
            <Plus size={15} /> New Claim
          </button>
        </div>
        <div className="flex items-center gap-3">
          <label className="form-label !mb-0 whitespace-nowrap">Status</label>
          <select
            className="form-control"
            value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Submitted</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
        <div className="card p-5">
          <DataTable data={claims} columns={columns} isLoading={isLoading} searchKeys={['employeeName', 'employeeNo', 'expenseTypeName']} />
        </div>
      </div>

      {modal.open && <ClaimForm editing={modal.row} onClose={() => setModal({ open: false })} />}
      {viewTarget && <ViewClaimModal claim={viewTarget} onClose={() => setViewTarget(null)} />}
      {rejectTarget && <RejectClaimModal claim={rejectTarget} onClose={() => setRejectTarget(null)} />}
      <ConfirmDialog
        open={!!deleteTarget}
        message={`Delete expense claim for "${deleteTarget?.employeeName}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
        isLoading={del.isPending}
      />
    </>
  );
}
