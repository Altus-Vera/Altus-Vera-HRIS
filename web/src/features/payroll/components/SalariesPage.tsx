import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, Check, Lock } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { orgUnitApi } from '@/services/api/organizationApi';
import {
  getSalaryBatches, approveSalaryBatch, freezeSalaryBatch,
  getPayGroups, SalaryBatchDto, MONTHS, YEARS,
} from '../api/payrollApi';
import { Modal } from '@/components/ui/Modal';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const fInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

const STATUS_COLORS: Record<string, string> = {
  Processed: 'bg-blue-500/20 text-blue-400',
  Approved: 'bg-emerald-500/20 text-emerald-400',
  Frozen: 'bg-purple-500/20 text-purple-400',
};

function ProcessModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: allOrgUnits = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() });
  const { data: payGroups = [] } = useQuery({ queryKey: ['payroll-pay-groups'], queryFn: getPayGroups });
  const companies = (allOrgUnits as any[]).filter(o => o.isCompany);
  const now = new Date();
  const [form, setForm] = useState({ year: now.getFullYear().toString(), month: (now.getMonth() + 1).toString(), companyId: '', payGroupId: '' });
  const setF = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <Modal open={open} onClose={onClose} title="Process Payroll">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Year <span className="text-red-400">*</span></label>
            <select className={inp} value={form.year} onChange={setF('year')}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Month <span className="text-red-400">*</span></label>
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
              {payGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg">Process</button>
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
            <button onClick={() => approve.mutate(row.id)} title="Approve" className="p-1 text-slate-400 hover:text-emerald-400"><Check size={14} /></button>
          )}
          {row.status === 'Approved' && (
            <button onClick={() => { if (confirm('Freeze this batch?')) freeze.mutate(row.id); }} title="Freeze" className="p-1 text-slate-400 hover:text-purple-400"><Lock size={14} /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Salaries</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setProcessOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
            <Play size={15} /> Process
          </button>
          <button onClick={() => { if (selected.length) selected.forEach(id => approve.mutate(id)); }}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg">
            <Check size={15} /> Approve
          </button>
          <button onClick={() => { if (selected.length) selected.forEach(id => freeze.mutate(id)); }}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-lg">
            <Lock size={15} /> Freeze
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Start Date</label>
          <input className={fInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">End Date</label>
          <input className={fInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Company</label>
          <select className={fInp} value={companyId} onChange={e => { setCompanyId(e.target.value); setSubmitted(false); }}>
            <option value="">All</option>
            {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Pay Group</label>
          <select className={fInp} value={payGroupId} onChange={e => { setPayGroupId(e.target.value); setSubmitted(false); }}>
            <option value="">All</option>
            {payGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <button onClick={() => setSubmitted(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">Search</button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={batches} columns={columns} searchKeys={['batchNo', 'processedBy', 'company']} />
      </div>
      {processOpen && <ProcessModal open onClose={() => setProcessOpen(false)} />}
    </div>
  );
}
