import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import {
  getCompetencyAreas, createCompetencyArea, updateCompetencyArea, deleteCompetencyArea,
  getCompetencyGroups, CompetencyAreaDto, CompetencyGroupDto,
} from '../../api/performanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

function AreaForm({ editing, onDone }: { editing?: CompetencyAreaDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: groups = [] } = useQuery({ queryKey: ['comp-groups'], queryFn: getCompetencyGroups });
  const [name, setName] = useState(editing?.name ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [competencyGroupId, setCompetencyGroupId] = useState(editing?.competencyGroupId?.toString() ?? '');

  const save = useMutation({
    mutationFn: () => {
      const payload = { name, description, competencyGroupId: parseInt(competencyGroupId) };
      return editing ? updateCompetencyArea(editing.id, payload) : createCompetencyArea(payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['comp-areas'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Competency Area</button>
        <span>/</span><span className="text-white">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div>
          <label className={lbl}>Name <span className="text-red-400">*</span></label>
          <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Area name" />
        </div>
        <div>
          <label className={lbl}>Description</label>
          <textarea className={inp} rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Description" />
        </div>
        <div>
          <label className={lbl}>Competency Group <span className="text-red-400">*</span></label>
          <select className={inp} value={competencyGroupId} onChange={e => setCompetencyGroupId(e.target.value)}>
            <option value="">Select</option>
            {groups.map((g: CompetencyGroupDto) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!name || !competencyGroupId || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: CompetencyAreaDto };

export function CompetencyAreasPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<ViewState>({ mode: 'list' });
  const { data: items = [] } = useQuery({ queryKey: ['comp-areas'], queryFn: getCompetencyAreas });
  const del = useMutation({
    mutationFn: (id: number) => deleteCompetencyArea(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comp-areas'] }),
  });

  if (view.mode === 'form') return <AreaForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'competencyGroupName' as const, label: 'Group' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: CompetencyAreaDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this area?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Competency Area</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={items} columns={columns} searchKeys={['name', 'competencyGroupName']} />
      </div>
    </div>
  );
}
