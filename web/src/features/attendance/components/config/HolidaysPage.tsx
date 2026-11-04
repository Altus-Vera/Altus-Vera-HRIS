import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { getHolidays, createHoliday, updateHoliday, deleteHoliday, HolidayDto } from '../../api/attendanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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
          <label className={lbl}>Name <span className="text-red-400">*</span></label>
          <input className={inp} value={form.name} onChange={set('name')} placeholder="e.g. Christmas Day" />
        </div>
        <div>
          <label className={lbl}>Date <span className="text-red-400">*</span></label>
          <input className={inp} type="date" value={form.date} onChange={set('date')} />
        </div>
        <div>
          <label className={lbl}>Description</label>
          <textarea className={inp} rows={2} value={form.description} onChange={set('description')} placeholder="Optional description…" />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="recurring" checked={form.isRecurringAnnually}
            onChange={e => setForm(f => ({ ...f, isRecurringAnnually: e.target.checked }))}
            className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
          <label htmlFor="recurring" className="text-sm text-slate-300">Recurring annually</label>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!form.name || !form.date || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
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
    { key: 'isRecurringAnnually' as const, label: 'Recurring', render: (v: boolean) => v ? <span className="text-xs text-blue-400">Yes</span> : '—' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: HolidayDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this holiday?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='bg-navy-900 rounded-xl border border-navy-700 p-5'>
        <div className='flex items-center justify-between mb-5'>
          <div className='flex items-center gap-4'>
            <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Holidays</h2>
            <div className='flex items-center gap-2'>
              <button onClick={() => setYear(y => y - 1)} className='px-2 py-1 text-slate-400 hover:text-white border border-navy-600 rounded'>‹</button>
              <span className='text-white font-medium w-12 text-center'>{year}</span>
              <button onClick={() => setYear(y => y + 1)} className='px-2 py-1 text-slate-400 hover:text-white border border-navy-600 rounded'>›</button>
            </div>
          </div>
          <button onClick={() => setModal({ open: true })}
            className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
            <Plus size={15} /> Add Holiday
          </button>
        </div>
        <DataTable data={holidays} columns={columns} searchKeys={['name', 'date']} />
      </div>
      {modal.open && <HolidayFormModal open onClose={() => setModal({ open: false })} existing={modal.row} />}
    </>
  );
}
