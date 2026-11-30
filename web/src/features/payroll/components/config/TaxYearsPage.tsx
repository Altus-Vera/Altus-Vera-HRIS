import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getTaxYears, createTaxYear, updateTaxYear, deleteTaxYear, TaxYearDto } from '../../api/payrollApi';

const inp = 'form-control';
const lbl = 'form-label';

type FormState = Omit<TaxYearDto, 'id'>;

function TaxYearForm({ editing, onDone }: { editing?: TaxYearDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>({
    name: editing?.name ?? '',
    startDate: editing?.startDate ?? '',
    endDate: editing?.endDate ?? '',
  });
  const setF = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => editing
      ? updateTaxYear(editing.id, form).then(() => {})
      : createTaxYear(form).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-tax-years'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Tax Years</button>
        <span>/</span>
        <span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={form.name} onChange={setF('name')} placeholder="e.g. Tax Year 2025/2026" />
          </div>
          <div>
            <label className={lbl}>Start Date</label>
            <input className={inp} type="date" value={form.startDate} onChange={setF('startDate')} />
          </div>
          <div>
            <label className={lbl}>End Date</label>
            <input className={inp} type="date" value={form.endDate} onChange={setF('endDate')} />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.name || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: TaxYearDto };

export function TaxYearsPage() {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({ queryKey: ['payroll-tax-years'], queryFn: getTaxYears });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const del = useMutation({
    mutationFn: (id: number) => deleteTaxYear(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-tax-years'] }),
  });

  if (view.mode === 'form') return <TaxYearForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'startDate' as const, label: 'Start Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'endDate' as const, label: 'End Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: TaxYearDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this tax year?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <h1 className='text-2xl font-bold text-heading'>Tax Years</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className='btn btn-primary btn-sm'>
          <Plus size={15} /> New
        </button>
      </div>
      <div className='card p-6'>
        <DataTable data={items} columns={columns} searchKeys={['name']} />
      </div>
    </div>
  );
}
