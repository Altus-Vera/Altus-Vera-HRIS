import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getGoalProposals, createGoalProposal, updateGoalProposal, deleteGoalProposal,
  getPerformanceEvaluations, getGoalGroups, GoalProposalDto, GoalGroupDto, PerformanceEvaluationDto,
} from '../api/performanceApi';

const inp = 'form-control';
const lbl = 'form-label';

interface ProposalItemRow { goalGroupId: string; description: string; weight: string }

function ProposalForm({ editing, onDone }: { editing?: GoalProposalDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: evaluations = [] } = useQuery({ queryKey: ['perf-evals'], queryFn: getPerformanceEvaluations });
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: goalGroups = [] } = useQuery({ queryKey: ['goal-groups'], queryFn: getGoalGroups });
  const [performanceEvaluationId, setPerformanceEvaluationId] = useState(editing?.performanceEvaluationId?.toString() ?? '');
  const [employeeId, setEmployeeId] = useState(editing?.employeeId?.toString() ?? '');
  const [from, setFrom] = useState(editing?.from?.slice(0, 10) ?? '');
  const [to, setTo] = useState(editing?.to?.slice(0, 10) ?? '');
  const [items, setItems] = useState<ProposalItemRow[]>(
    editing?.items?.map(i => ({ goalGroupId: i.goalGroupId.toString(), description: i.description, weight: i.weight.toString() })) ?? []
  );

  const addItem = () => setItems(r => [...r, { goalGroupId: '', description: '', weight: '' }]);
  const removeItem = (i: number) => setItems(r => r.filter((_, idx) => idx !== i));
  const setItem = (i: number, field: keyof ProposalItemRow, v: string) =>
    setItems(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: v } : r));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        performanceEvaluationId: parseInt(performanceEvaluationId),
        employeeId: parseInt(employeeId),
        from, to,
        items: items.filter(i => i.goalGroupId).map(i => ({
          goalGroupId: parseInt(i.goalGroupId), description: i.description, weight: parseFloat(i.weight) || 0,
        })),
      };
      return editing ? updateGoalProposal(editing.id, payload) : createGoalProposal(payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['goal-proposals'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Goal Proposal</button>
        <span>/</span><span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Performance Evaluation <span className="text-danger">*</span></label>
            <select className={inp} value={performanceEvaluationId} onChange={e => setPerformanceEvaluationId(e.target.value)}>
              <option value="">Select</option>
              {evaluations.map((e: PerformanceEvaluationDto) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Employee <span className="text-danger">*</span></label>
            <select className={inp} value={employeeId} onChange={e => setEmployeeId(e.target.value)}>
              <option value="">Select</option>
              {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>From</label>
            <input className={inp} type="date" value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>To</label>
            <input className={inp} type="date" value={to} onChange={e => setTo(e.target.value)} />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium text-body">Goal Proposal Item</div>
            <button onClick={addItem} className="btn btn-primary btn-sm">
              <Plus size={12} /> Add
            </button>
          </div>
          <div className="border border-line-strong rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-subtle border-b border-line">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Goal Group</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Description</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Weight</th>
                  <th className="px-4 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && <tr><td colSpan={4} className="px-4 py-4 text-center text-muted text-sm">No items added</td></tr>}
                {items.map((row, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="px-4 py-2">
                      <select className="form-control !h-8 !px-2.5 text-xs"
                        value={row.goalGroupId} onChange={e => setItem(i, 'goalGroupId', e.target.value)}>
                        <option value="">Select</option>
                        {goalGroups.map((g: GoalGroupDto) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <input className="form-control !h-8 !px-2.5 text-xs"
                        value={row.description} onChange={e => setItem(i, 'description', e.target.value)} placeholder="Description" />
                    </td>
                    <td className="px-4 py-2">
                      <input className="form-control !h-8 !px-2.5 text-xs w-24"
                        type="number" step="0.01" value={row.weight} onChange={e => setItem(i, 'weight', e.target.value)} placeholder="0" />
                    </td>
                    <td className="px-4 py-2">
                      <button onClick={() => removeItem(i)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Back</button>
        <button onClick={() => save.mutate()} disabled={!performanceEvaluationId || !employeeId || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: GoalProposalDto };

export function GoalProposalsPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<ViewState>({ mode: 'list' });
  const { data: items = [] } = useQuery({ queryKey: ['goal-proposals'], queryFn: getGoalProposals });
  const del = useMutation({
    mutationFn: (id: number) => deleteGoalProposal(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goal-proposals'] }),
  });

  if (view.mode === 'form') return <ProposalForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'performanceEvaluationName' as const, label: 'Performance Evaluation' },
    { key: 'employeeName' as const, label: 'Employee' },
    { key: 'from' as const, label: 'StartDate', render: (v: string) => v?.slice(0, 10) ?? '' },
    { key: 'to' as const, label: 'EndDate', render: (v: string) => v?.slice(0, 10) ?? '' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: GoalProposalDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this proposal?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Goal Proposal</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="btn btn-primary">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="card p-5">
        <DataTable data={items} columns={columns} searchKeys={['performanceEvaluationName', 'employeeName']} />
      </div>
    </div>
  );
}
