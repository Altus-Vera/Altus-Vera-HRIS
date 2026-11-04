import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getPerformanceScales, createPerformanceScale, updatePerformanceScale, deletePerformanceScale, PerformanceScaleDto, PerformanceScaleValueDto } from '../../api/performanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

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
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Performance Scale</button>
        <span>/</span><span className="text-white">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div>
          <label className={lbl}>Name <span className="text-red-400">*</span></label>
          <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Scale name" />
        </div>
        <div>
          <div className="text-sm font-medium text-slate-300 mb-2">Performance Scale Value</div>
          <div className="border border-navy-600 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-navy-800">
                <tr>
                  <th className="px-4 py-2 text-left text-slate-400 font-medium">Value</th>
                  <th className="px-4 py-2 text-left text-slate-400 font-medium">Label</th>
                </tr>
              </thead>
              <tbody>
                {values.map((row, i) => (
                  <tr key={i} className="border-t border-navy-700">
                    <td className="px-4 py-2">
                      <input className="w-full bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        type="number" value={row.value} onChange={e => setVal(i, 'value', e.target.value)} />
                    </td>
                    <td className="px-4 py-2">
                      <input className="w-full bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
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
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!name || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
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
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this scale?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Performance Scale</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={items} columns={columns} searchKeys={['name']} />
      </div>
    </div>
  );
}
