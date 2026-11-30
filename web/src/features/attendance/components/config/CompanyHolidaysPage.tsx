import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getCompanyHolidays, createCompanyHoliday, updateCompanyHoliday, deleteCompanyHoliday, CompanyHolidayDto } from '../../api/attendanceApi';

const inp = 'form-control';
const lbl = 'form-label';

// â"€â"€ Full-page create/edit form â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

function HolidayForm({ editing, onDone }: { editing?: CompanyHolidayDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    date: editing?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    description: editing?.description ?? '',
    isStatutory: editing?.isStatutory ?? false,
    isPoyaDay: editing?.isPoyaDay ?? false,
  });

  const save = useMutation({
    mutationFn: () => {
      const payload = { ...form, description: form.description || null };
      return editing
        ? updateCompanyHoliday(editing.id, payload).then(() => {})
        : createCompanyHoliday(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['company-holidays'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Company Holidays</button>
        <span>/</span>
        <span className="text-heading">{editing ? 'Edit' : 'Create'}</span>
      </div>

      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-3 gap-6 items-end">
          <div>
            <label className={lbl}>Date <span className="text-danger">*</span></label>
            <input className={inp} type="date" value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <input type="checkbox" id="statutory" checked={form.isStatutory}
                onChange={e => setForm(f => ({ ...f, isStatutory: e.target.checked }))}
                className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
              <label htmlFor="statutory" className="form-label">Statutory</label>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="poya" checked={form.isPoyaDay}
                onChange={e => setForm(f => ({ ...f, isPoyaDay: e.target.checked }))}
                className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
              <label htmlFor="poya" className="form-label">Poya Day</label>
            </div>
          </div>
        </div>
        <div>
          <label className={lbl}>Description</label>
          <textarea className={inp} rows={3} value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="e.g. National Day" />
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone}
          className="btn btn-danger">
          Cancel
        </button>
        <button onClick={() => save.mutate()} disabled={!form.date || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

// â"€â"€ List page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: CompanyHolidayDto };

export function CompanyHolidaysPage() {
  const qc = useQueryClient();
  const year = new Date().getFullYear();
  const { data: holidays = [] } = useQuery({ queryKey: ['company-holidays', year], queryFn: () => getCompanyHolidays(year) });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const del = useMutation({
    mutationFn: (id: number) => deleteCompanyHoliday(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['company-holidays'] }),
  });

  if (view.mode === 'form') {
    return <HolidayForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;
  }

  const columns = [
    { key: 'date' as const, label: 'Date', render: (v: string) => v ? v.slice(0, 10) : '—' },
    { key: 'description' as const, label: 'Description', render: (v: string | null) => v ?? '—' },
    { key: 'isStatutory' as const, label: 'Statutory', render: (v: boolean) => v ? <span className="text-xs bg-accent-soft text-accent px-1.5 py-0.5 rounded">Yes</span> : '—' },
    { key: 'isPoyaDay' as const, label: 'Poya Day', render: (v: boolean) => v ? <span className="badge bg-warning-soft text-warning">Yes</span> : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: CompanyHolidayDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })}
            className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this holiday?')) del.mutate(row.id); }}
            className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <h1 className='text-2xl font-bold text-heading'>Company Holidays</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className='btn btn-primary btn-sm'>
          <Plus size={15} /> New
        </button>
      </div>
      <div className='card p-6'>
        <DataTable data={holidays} columns={columns} searchKeys={['date', 'description']} />
      </div>
    </div>
  );
}
