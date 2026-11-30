import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import {
  getCompetencies, createCompetency, updateCompetency, deleteCompetency,
  getCompetencyAreas, getPerformanceScales, CompetencyDto, CompetencyAreaDto, PerformanceScaleDto, PerformanceScaleValueDto,
} from '../../api/performanceApi';

const inp = 'form-control';
const lbl = 'form-label';

interface ScaleValueRow { value: number; label: string; description: string }

function CompetencyForm({ editing, onDone }: { editing?: CompetencyDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: areas = [] } = useQuery({ queryKey: ['comp-areas'], queryFn: getCompetencyAreas });
  const { data: scales = [] } = useQuery({ queryKey: ['perf-scales'], queryFn: getPerformanceScales });
  const [name, setName] = useState(editing?.name ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [competencyAreaId, setCompetencyAreaId] = useState(editing?.competencyAreaId?.toString() ?? '');
  const [performanceScaleId, setPerformanceScaleId] = useState(editing?.performanceScaleId?.toString() ?? '');
  const [scaleValues, setScaleValues] = useState<ScaleValueRow[]>(
    editing?.scaleValues?.map(v => ({ value: v.value, label: v.label, description: v.description })) ?? []
  );

  const handleScaleChange = (val: string) => {
    setPerformanceScaleId(val);
    const scale = scales.find((s: PerformanceScaleDto) => s.id === parseInt(val));
    if (scale) {
      setScaleValues(scale.values.map((v: PerformanceScaleValueDto) => ({ value: v.value, label: v.label, description: '' })));
    } else {
      setScaleValues([]);
    }
  };

  const setScaleVal = (i: number, field: keyof ScaleValueRow, v: string) =>
    setScaleValues(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: v } : r));

  const save = useMutation({
    mutationFn: () => {
      const payload = { name, description, competencyAreaId: parseInt(competencyAreaId), performanceScaleId: parseInt(performanceScaleId), scaleValues };
      return editing ? updateCompetency(editing.id, payload) : createCompetency(payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['competencies'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Competency</button>
        <span>/</span><span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Competency name" />
          </div>
          <div className="col-span-2">
            <label className={lbl}>Description <span className="text-danger">*</span></label>
            <textarea className={inp} rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Description" />
          </div>
          <div>
            <label className={lbl}>Competency Area <span className="text-danger">*</span></label>
            <select className={inp} value={competencyAreaId} onChange={e => setCompetencyAreaId(e.target.value)}>
              <option value="">Select</option>
              {areas.map((a: CompetencyAreaDto) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Scale <span className="text-danger">*</span></label>
            <select className={inp} value={performanceScaleId} onChange={e => handleScaleChange(e.target.value)}>
              <option value="">Select</option>
              {scales.map((s: PerformanceScaleDto) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        {scaleValues.length > 0 && (
          <div>
            <div className="text-sm font-medium text-body mb-2">Performance Scale Value</div>
            <div className="border border-line-strong rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-subtle border-b border-line">
                  <tr>
                    <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Value</th>
                    <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Label</th>
                    <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {scaleValues.map((row, i) => (
                    <tr key={i} className="border-t border-line">
                      <td className="px-4 py-2 text-body">{row.value}</td>
                      <td className="px-4 py-2 text-body">{row.label}</td>
                      <td className="px-4 py-2">
                        <input className="form-control !h-8 !px-2.5 text-xs"
                          value={row.description} onChange={e => setScaleVal(i, 'description', e.target.value)} placeholder="Description" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!name || !description || !competencyAreaId || !performanceScaleId || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: CompetencyDto };

export function CompetenciesPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<ViewState>({ mode: 'list' });
  const { data: items = [] } = useQuery({ queryKey: ['competencies'], queryFn: getCompetencies });
  const del = useMutation({
    mutationFn: (id: number) => deleteCompetency(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['competencies'] }),
  });

  if (view.mode === 'form') return <CompetencyForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'performanceScaleName' as const, label: 'Scale' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: CompetencyDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this competency?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between gap-3'>
        <h1 className='text-2xl font-bold text-heading'>Competency</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className='btn btn-primary btn-sm'>
          <Plus size={15} /> New
        </button>
      </div>
      <div className='card p-6'>
        <DataTable data={items} columns={columns} searchKeys={['name', 'performanceScaleName']} />
      </div>
    </div>
  );
}
