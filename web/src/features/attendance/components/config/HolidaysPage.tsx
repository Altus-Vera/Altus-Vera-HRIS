import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getHolidays, createHoliday, updateHoliday, deleteHoliday, HolidayDto } from '../../api/attendanceApi';

const inp = 'form-control';
const lbl = 'form-label';

function HolidayFormModal({ open, onClose, existing }: { open: boolean; onClose: () => void; existing?: HolidayDto }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: existing?.name ?? '',
    date: existing?.date ?? '',
    description: existing?.description ?? '',
    isRecurringAnnually: existing?.isRecurringAnnually ?? false,
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => existing
      ? updateHoliday(existing.id, form).then(() => {})
      : createHoliday(form).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['holidays'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit Holiday' : 'Add Holiday'}>
      <div className="space-y-4">
        <div>
          <label className={lbl}>Name <span className="text-danger">*</span></label>
          <input className={inp} value={form.name} onChange={set('name')} placeholder="e.g. Christmas Day" />
        </div>
        <div>
          <label className={lbl}>Date <span className="text-danger">*</span></label>
          <input className={inp} type="date" value={form.date} onChange={set('date')} />
        </div>
        <div>
          <label className={lbl}>Description</label>
          <textarea className={inp} rows={2} value={form.description} onChange={set('description')} placeholder="Optional description…" />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="recurring" checked={form.isRecurringAnnually}
            onChange={e => setForm(f => ({ ...f, isRecurringAnnually: e.target.checked }))}
            className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
          <label htmlFor="recurring" className="form-label">Recurring annually</label>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.name || !form.date || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function HolidaysPage() {
  const qc = useQueryClient();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const { data: holidays = [] } = useQuery({ queryKey: ['holidays', year], queryFn: () => getHolidays(year) });
  const [modal, setModal] = useState<{ open: boolean; row?: HolidayDto }>({ open: false });

  const del = useMutation({
    mutationFn: (id: number) => deleteHoliday(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['holidays'] }),
  });

  const columns = [
    { key: 'date' as const, label: 'Date' },
    { key: 'name' as const, label: 'Holiday' },
    { key: 'description' as const, label: 'Description', render: (v: string | null) => v ?? '—' },
    { key: 'isRecurringAnnually' as const, label: 'Recurring', render: (v: boolean) => v ? <span className="text-xs text-primary">Yes</span> : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: HolidayDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this holiday?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-4'>
            <h1 className='text-2xl font-bold text-heading'>Holidays</h1>
            <div className='flex items-center gap-2'>
              <button onClick={() => setYear(y => y - 1)} className='btn btn-secondary btn-sm'>â€¹</button>
              <span className='text-heading font-medium w-12 text-center'>{year}</span>
              <button onClick={() => setYear(y => y + 1)} className='btn btn-secondary btn-sm'>â€º</button>
            </div>
          </div>
          <button onClick={() => setModal({ open: true })}
            className='btn btn-primary btn-sm'>
            <Plus size={15} /> Add Holiday
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={holidays} columns={columns} searchKeys={['name', 'date']} />
        </div>
      </div>
      {modal.open && <HolidayFormModal open onClose={() => setModal({ open: false })} existing={modal.row} />}
    </>
  );
}
