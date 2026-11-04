import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getLoans, createLoan, updateLoan, deleteLoan,
  getLoanTypes, LoanDto, LoanInstallmentDto, MONTHS, YEARS,
} from '../api/payrollApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

type FormState = {
  employeeId: string; loanTypeId: string; issuedDate: string;
  amount: string; noOfInstallments: string; interestRate: string;
  interestType: string; firstInstallmentYear: string; firstInstallmentMonth: string; notes: string;
};

function LoanForm({ editing, onDone }: { editing?: LoanDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: loanTypes = [] } = useQuery({ queryKey: ['payroll-loan-types'], queryFn: getLoanTypes });
  const now = new Date();

  const [form, setForm] = useState<FormState>({
    employeeId: editing?.employeeId?.toString() ?? '',
    loanTypeId: editing?.loanTypeId?.toString() ?? '',
    issuedDate: editing?.issuedDate ?? now.toISOString().slice(0, 10),
    amount: editing?.amount?.toString() ?? '',
    noOfInstallments: editing?.noOfInstallments?.toString() ?? '',
    interestRate: editing?.interestRate?.toString() ?? '0',
    interestType: editing?.interestType ?? 'Flat',
    firstInstallmentYear: editing?.firstInstallmentYear?.toString() ?? now.getFullYear().toString(),
    firstInstallmentMonth: editing?.firstInstallmentMonth?.toString() ?? (now.getMonth() + 1).toString(),
    notes: editing?.notes ?? '',
  });
  const [installments, setInstallments] = useState<LoanInstallmentDto[]>([]);

  const setF = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const generateInstallments = () => {
    const count = parseInt(form.noOfInstallments);
    const principal = parseFloat(form.amount);
    const rate = parseFloat(form.interestRate) / 100;
    if (!count || !principal) return;

    const rows: LoanInstallmentDto[] = [];
    let year = parseInt(form.firstInstallmentYear);
    let month = parseInt(form.firstInstallmentMonth);
    const monthlyPrincipal = principal / count;

    for (let i = 0; i < count; i++) {
      let interest = 0;
      if (form.interestType === 'Flat') {
        interest = (principal * rate) / count;
      } else {
        interest = (principal - monthlyPrincipal * i) * (rate / 12);
      }
      rows.push({ year, month, amount: parseFloat(monthlyPrincipal.toFixed(2)), interest: parseFloat(interest.toFixed(2)), paid: false });
      month++;
      if (month > 12) { month = 1; year++; }
    }
    setInstallments(rows);
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        employeeId: parseInt(form.employeeId),
        loanTypeId: parseInt(form.loanTypeId),
        issuedDate: form.issuedDate || null,
        amount: parseFloat(form.amount),
        noOfInstallments: parseInt(form.noOfInstallments),
        interestRate: parseFloat(form.interestRate),
        interestType: form.interestType,
        firstInstallmentYear: parseInt(form.firstInstallmentYear),
        firstInstallmentMonth: parseInt(form.firstInstallmentMonth),
        notes: form.notes || null,
      };
      return editing ? updateLoan(editing.id, payload).then(() => {}) : createLoan(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-loans'] }); onDone(); },
  });

  const monthName = (m: number) => MONTHS.find(x => x.v === m)?.l?.slice(0, 3) ?? m;

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Loans</button>
        <span>/</span><span className="text-white">{editing ? 'Edit' : 'New'}</span>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Employee <span className="text-red-400">*</span></label>
            <select className={inp} value={form.employeeId} onChange={setF('employeeId')}>
              <option value="">Select Employee</option>
              {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Loan Type <span className="text-red-400">*</span></label>
            <select className={inp} value={form.loanTypeId} onChange={setF('loanTypeId')}>
              <option value="">Select Type</option>
              {loanTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Issued Date</label>
            <input className={inp} type="date" value={form.issuedDate} onChange={setF('issuedDate')} />
          </div>
          <div>
            <label className={lbl}>Amount <span className="text-red-400">*</span></label>
            <input className={inp} type="number" step="0.01" value={form.amount} onChange={setF('amount')} placeholder="0.00" />
          </div>
          <div>
            <label className={lbl}>No Of Installments <span className="text-red-400">*</span></label>
            <input className={inp} type="number" value={form.noOfInstallments} onChange={setF('noOfInstallments')} placeholder="e.g. 12" />
          </div>
          <div>
            <label className={lbl}>Interest Rate (%)</label>
            <input className={inp} type="number" step="0.01" value={form.interestRate} onChange={setF('interestRate')} placeholder="0" />
          </div>
          <div>
            <label className={lbl}>Interest Type <span className="text-red-400">*</span></label>
            <select className={inp} value={form.interestType} onChange={setF('interestType')}>
              <option value="Flat">Flat</option>
              <option value="Reducing">Reducing</option>
            </select>
          </div>
          <div />
          <div>
            <label className={lbl}>First Installment Year <span className="text-red-400">*</span></label>
            <select className={inp} value={form.firstInstallmentYear} onChange={setF('firstInstallmentYear')}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>First Installment Month <span className="text-red-400">*</span></label>
            <select className={inp} value={form.firstInstallmentMonth} onChange={setF('firstInstallmentMonth')}>
              {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
            </select>
          </div>
        </div>

        <div className="flex">
          <button onClick={generateInstallments}
            disabled={!form.amount || !form.noOfInstallments}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
            Apply (Generate Installments)
          </button>
        </div>

        <div>
          <label className={lbl}>Notes</label>
          <textarea className={inp} rows={2} value={form.notes} onChange={setF('notes')} placeholder="Optional" />
        </div>

        {installments.length > 0 && (
          <div>
            <p className="text-sm font-medium text-slate-300 mb-2">Installments</p>
            <div className="border border-navy-600 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-navy-800">
                  <tr>
                    <th className="text-left px-3 py-2 text-slate-400 font-medium">Year</th>
                    <th className="text-left px-3 py-2 text-slate-400 font-medium">Month</th>
                    <th className="text-left px-3 py-2 text-slate-400 font-medium">Amount</th>
                    <th className="text-left px-3 py-2 text-slate-400 font-medium">Interest</th>
                    <th className="text-left px-3 py-2 text-slate-400 font-medium">Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {installments.map((ins, i) => (
                    <tr key={i} className="border-t border-navy-700">
                      <td className="px-3 py-2 text-white">{ins.year}</td>
                      <td className="px-3 py-2 text-white">{monthName(ins.month)}</td>
                      <td className="px-3 py-2 text-white">{ins.amount.toFixed(2)}</td>
                      <td className="px-3 py-2 text-white">{ins.interest.toFixed(2)}</td>
                      <td className="px-3 py-2 text-slate-400">—</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.employeeId || !form.loanTypeId || !form.amount || !form.noOfInstallments || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: LoanDto };

export function LoanPage() {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({ queryKey: ['payroll-loans'], queryFn: getLoans });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const del = useMutation({
    mutationFn: (id: number) => deleteLoan(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-loans'] }),
  });

  if (view.mode === 'form') return <LoanForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'employeeNo' as const, label: 'Staff No' },
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'loanTypeName' as const, label: 'Loan Type' },
    { key: 'amount' as const, label: 'Amount', render: (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2 }) },
    { key: 'status' as const, label: 'Status', render: (v: string) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${v === 'Active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-500/20 text-slate-400'}`}>{v}</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LoanDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this loan?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Loans</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={items} columns={columns} searchKeys={['employeeName', 'employeeNo', 'loanTypeName']} />
      </div>
    </div>
  );
}
