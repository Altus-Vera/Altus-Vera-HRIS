import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getPerformanceScales, createPerformanceScale, updatePerformanceScale, deletePerformanceScale, PerformanceScaleDto, PerformanceScaleValueDto } from '../../api/performanceApi';

const inp = 'form-control';
const lbl = 'form-label';

const DEFAULT_VALUES: PerformanceScaleValueDto[] = [
  { id: 0, value: 1, label: '' }, { id: 0, value: 2, label: '' }, { id: 0, value: 3, label: '' },
  { id: 0, value: 4, label: '' }, { id: 0, value: 5, label: '' },
];

function ScaleForm({ editing, onDone }: { editing?: PerformanceScaleDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(editing?.name ?? '');
  const [values, setValues] = useState<PerformanceScaleValueDto[]>(
    editing?.values?.length ? editing.values : DEFAULT_VALUES
  );

  const setVal = (i: number, field: 'value' | 'label', v: string) =>
    setValues(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: field === 'value' ? Number(v) : v } : r));

  const save = useMutation({
    mutationFn: () => {
      const payload = { name, values };
      return editing ? updatePerformanceScale(editing.id, payload) : createPerformanceScale(payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['perf-scales'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Performance Scale</button>
        <span>/</span><span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="card p-6 space-y-5">
        <div>
          <label className={lbl}>Name <span className="text-danger">*</span></label>
          <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Scale name" />
        </div>
        <div>
          <div className="text-sm font-medium text-body mb-2">Performance Scale Value</div>
          <div className="border border-line-strong rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-subtle border-b border-line">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Value</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Label</th>
                </tr>
              </thead>
              <tbody>
                {values.map((row, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="px-4 py-2">
                      <input className="form-control !h-8 !px-2.5 text-xs"
                        type="number" value={row.value} onChange={e => setVal(i, 'value', e.target.value)} />
                    </td>
                    <td className="px-4 py-2">
                      <input className="form-control !h-8 !px-2.5 text-xs"
                        value={row.label} onChange={e => setVal(i, 'label', e.target.value)} placeholder="Label" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!name || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: PerformanceScaleDto };

export function PerformanceScalesPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<ViewState>({ mode: 'list' });
  const { data: items = [] } = useQuery({ queryKey: ['perf-scales'], queryFn: getPerformanceScales });
  const del = useMutation({
    mutationFn: (id: number) => deletePerformanceScale(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['perf-scales'] }),
  });

  if (view.mode === 'form') return <ScaleForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: PerformanceScaleDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this scale?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <h1 className='text-2xl font-bold text-heading'>Performance Scale</h1>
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
