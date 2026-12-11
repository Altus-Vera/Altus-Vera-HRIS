import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, Check, Lock } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { orgUnitApi } from '@/services/api/organizationApi';
import {
  getSalaryBatches, approveSalaryBatch, freezeSalaryBatch, processSalaryBatch,
  getPayGroups, SalaryBatchDto, MONTHS, YEARS, getBatchAnomalies,
} from '../api/payrollApi';
import { Modal } from '@/components/ui/Modal';

const inp = 'form-control';
const lbl = 'form-label';
const fInp = 'form-control';

const STATUS_COLORS: Record<string, string> = {
  Processed: 'bg-primary-soft text-primary',
  Approved: 'bg-success-soft text-success',
  Frozen: 'bg-accent-soft text-accent',
};

function ProcessModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: allOrgUnits = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() });
  const { data: payGroups = [] } = useQuery({ queryKey: ['payroll-pay-groups'], queryFn: getPayGroups });
  const companies = (allOrgUnits as any[]).filter(o => o.isCompany);
  const now = new Date();
  const [form, setForm] = useState({ year: now.getFullYear().toString(), month: (now.getMonth() + 1).toString(), companyId: '', payGroupId: '' });
  const setF = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value, ...(k === 'companyId' ? { payGroupId: '' } : {}) }));
  const qc = useQueryClient();
  const [error, setError] = useState('');
  // Pay groups belong to a company; only that company's groups can be picked.
  const groups = form.companyId ? payGroups.filter(g => g.companyId === Number(form.companyId)) : payGroups;
  const process = useMutation({
    mutationFn: () => processSalaryBatch({
      year: Number(form.year), month: Number(form.month),
      companyId: form.companyId ? Number(form.companyId) : undefined,
      payGroupId: form.payGroupId ? Number(form.payGroupId) : undefined,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-salary-batches'] }); setError(''); onClose(); },
    onError: (e: { response?: { data?: { errors?: string[]; detail?: string } } }) =>
      setError(e.response?.data?.errors?.join(' ') ?? e.response?.data?.detail ?? 'Payroll could not be processed.'),
  });

  return (
    <Modal open={open} onClose={onClose} title="Process Payroll">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Year <span className="text-danger">*</span></label>
            <select className={inp} value={form.year} onChange={setF('year')}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Month <span className="text-danger">*</span></label>
            <select className={inp} value={form.month} onChange={setF('month')}>
              {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Company</label>
            <select className={inp} value={form.companyId} onChange={setF('companyId')}>
              <option value="">All</option>
              {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Pay Group</label>
            <select className={inp} value={form.payGroupId} onChange={setF('payGroupId')}>
              <option value="">All</option>
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
        </div>
        <p className="text-xs text-muted">
          Each company can be processed separately. An employee is paid only once a month, so a scope that overlaps an existing batch is refused.
        </p>
        {error && <p className="text-danger text-sm">{error}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => process.mutate()} disabled={process.isPending} className="btn btn-primary">
            {process.isPending ? 'Processing...' : 'Process'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

const SEVERITY_STYLE = { critical: 'bg-danger-soft text-danger', warning: 'bg-warning-soft text-warning', info: 'bg-primary-soft text-primary' };

/** Payroll checks shown before a batch is approved; critical issues need an explicit acknowledgement. */
function ReviewModal({ batch, onClose }: { batch: SalaryBatchDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [ack, setAck] = useState(false);
  const [error, setError] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['payroll-anomalies', batch.id], queryFn: () => getBatchAnomalies(batch.id) });
  const approve = useMutation({
    mutationFn: () => approveSalaryBatch(batch.id, ack).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-salary-batches'] }); onClose(); },
    onError: (e: { response?: { data?: { errors?: string[]; detail?: string } } }) => setError(e.response?.data?.errors?.join(' ') ?? e.response?.data?.detail ?? 'Approval failed.'),
  });
  const critical = data?.counts.critical ?? 0;
  return (
    <Modal open onClose={onClose} title={`Review ${batch.batchNo} before approval`}>
      <div className="space-y-4">
        {isLoading ? <p className="text-sm text-muted">Checking payroll…</p> : (
          <>
            <div className="flex gap-2 text-xs">
              {(['critical', 'warning', 'info'] as const).map(s => (
                <span key={s} className={`px-2 py-1 rounded-full ${SEVERITY_STYLE[s]}`}>{data?.counts[s] ?? 0} {s}</span>
              ))}
            </div>
            {!data?.anomalies.length ? <p className="text-sm text-success">No issues found. This payroll is ready to approve.</p> : (
              <div className="max-h-80 overflow-y-auto space-y-2">
                {data.anomalies.map((a, i) => (
                  <div key={i} className="rounded-lg border border-line px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] px-1.5 py-0.5 rounded ${SEVERITY_STYLE[a.severity]}`}>{a.severity}</span>
                      <span className="text-sm font-medium text-heading">{a.staffNo} · {a.name}</span>
                    </div>
                    <p className="text-sm text-muted mt-1">{a.message}</p>
                  </div>
                ))}
              </div>
            )}
            {critical > 0 && (
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} className="mt-1" />
                I have reviewed the {critical} critical issue(s) and approve this payroll anyway.
              </label>
            )}
          </>
        )}
        {error && <p className="text-danger text-sm">{error}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => approve.mutate()} disabled={isLoading || (critical > 0 && !ack) || approve.isPending} className="btn btn-primary">
            {approve.isPending ? 'Approving...' : 'Approve'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function SalariesPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  const { data: allOrgUnits = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() });
  const { data: payGroups = [] } = useQuery({ queryKey: ['payroll-pay-groups'], queryFn: getPayGroups });
  const companies = (allOrgUnits as any[]).filter(o => o.isCompany);

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [companyId, setCompanyId] = useState('');
  const [payGroupId, setPayGroupId] = useState('');
  const [submitted, setSubmitted] = useState(true);
  const [processOpen, setProcessOpen] = useState(false);
  const [selected] = useState<number[]>([]);
  const [reviewing, setReviewing] = useState<SalaryBatchDto | null>(null);

  const { data: batches = [] } = useQuery({
    queryKey: ['payroll-salary-batches', from, to, companyId, payGroupId],
    queryFn: () => getSalaryBatches({ from, to, companyId: companyId ? parseInt(companyId) : undefined, payGroupId: payGroupId ? parseInt(payGroupId) : undefined }),
    enabled: submitted,
  });

  const approve = useMutation({
    mutationFn: (id: number) => approveSalaryBatch(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-salary-batches'] }),
  });
  const freeze = useMutation({
    mutationFn: (id: number) => freezeSalaryBatch(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-salary-batches'] }),
  });

  const monthName = (m: number) => MONTHS.find(x => x.v === m)?.l?.slice(0, 3) ?? m;

  const columns = [
    { key: 'batchNo' as const, label: 'Batch No' },
    { key: 'processedDate' as const, label: 'Processed Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'processedBy' as const, label: 'Processed By' },
    { key: 'year' as const, label: 'Year' },
    { key: 'month' as const, label: 'Month', render: (v: number) => monthName(v) },
    { key: 'company' as const, label: 'Company' },
    { key: 'department' as const, label: 'Department', render: (v: string | null) => v ?? '—' },
    { key: 'subDepartment' as const, label: 'Sub Department', render: (v: string | null) => v ?? '—' },
    { key: 'payGroup' as const, label: 'Pay Group', render: (v: string | null) => v ?? '—' },
    { key: 'employee' as const, label: 'Employee', render: (v: string | null) => v ?? '—' },
    { key: 'status' as const, label: 'Status', render: (v: string) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[v] ?? ''}`}>{v}</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: SalaryBatchDto) => (
        <div className="flex items-center gap-1">
          {row.status === 'Processed' && (
            <button onClick={() => setReviewing(row)} title="Review and approve" className="p-1 text-muted hover:text-success"><Check size={14} /></button>
          )}
          {row.status === 'Approved' && (
            <button onClick={() => { if (confirm('Freeze this batch?')) freeze.mutate(row.id); }} title="Freeze" className="p-1 text-muted hover:text-accent"><Lock size={14} /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Salaries</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setProcessOpen(true)}
            className="btn btn-primary">
            <Play size={15} /> Process
          </button>
          <button onClick={() => { if (selected.length) selected.forEach(id => approve.mutate(id)); }}
            className="btn btn-green">
            <Check size={15} /> Approve
          </button>
          <button onClick={() => { if (selected.length) selected.forEach(id => freeze.mutate(id)); }}
            className="btn bg-accent text-white hover:brightness-95">
            <Lock size={15} /> Freeze
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Start Date</label>
          <input className={fInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">End Date</label>
          <input className={fInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Company</label>
          <select className={fInp} value={companyId} onChange={e => { setCompanyId(e.target.value); setSubmitted(false); }}>
            <option value="">All</option>
            {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="form-label !mb-0 whitespace-nowrap">Pay Group</label>
          <select className={fInp} value={payGroupId} onChange={e => { setPayGroupId(e.target.value); setSubmitted(false); }}>
            <option value="">All</option>
            {payGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <button onClick={() => setSubmitted(true)} className="btn btn-primary">Search</button>
      </div>
      <div className="card p-5">
        <DataTable data={batches} columns={columns} searchKeys={['batchNo', 'processedBy', 'company']} />
      </div>
      {processOpen && <ProcessModal open onClose={() => setProcessOpen(false)} />}
      {reviewing && <ReviewModal batch={reviewing} onClose={() => setReviewing(null)} />}
    </div>
  );
}
