import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { getGoalGroups, createGoalGroup, updateGoalGroup, deleteGoalGroup, GoalGroupDto } from '../../api/performanceApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

function GoalGroupForm({ editing, onDone }: { editing?: GoalGroupDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(editing?.name ?? '');

  const save = useMutation({
    mutationFn: () => editing ? updateGoalGroup(editing.id, { name }) : createGoalGroup({ name }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['goal-groups'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Goal Group</button>
        <span>/</span><span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="card p-6 space-y-5">
        <div>
          <label className={lbl}>Name <span className="text-danger">*</span></label>
          <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Goal group name" />
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!name || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: GoalGroupDto };

export function GoalGroupsPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<ViewState>({ mode: 'list' });
  const { data: items = [] } = useQuery({ queryKey: ['goal-groups'], queryFn: getGoalGroups });
  const del = useMutation({
    mutationFn: (id: number) => deleteGoalGroup(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goal-groups'] }),
  });

  if (view.mode === 'form') return <GoalGroupForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: GoalGroupDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this group?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-heading">Goal Group</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="btn btn-primary">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="card p-5">
        <DataTable data={items} columns={columns} searchKeys={['name']} />
      </div>
    </div>
  );
}
