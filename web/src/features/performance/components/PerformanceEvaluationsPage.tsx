import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getPerformanceEvaluations, createPerformanceEvaluation, updatePerformanceEvaluation, deletePerformanceEvaluation,
  PerformanceEvaluationDto, PerformanceEvaluationStageDto,
} from '../api/performanceApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

const EVAL_METHODS = ['90Degree', '180Degree', '360Degree'];

type ActiveTab = 'employees' | 'stages';

function EvaluationForm({ editing, onDone }: { editing?: PerformanceEvaluationDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: allEmployees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const [name, setName] = useState(editing?.name ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [year, setYear] = useState(editing?.year?.toString() ?? new Date().getFullYear().toString());
  const [startDate, setStartDate] = useState(editing?.startDate?.slice(0, 10) ?? '');
  const [endDate, setEndDate] = useState(editing?.endDate?.slice(0, 10) ?? '');
  const [evaluationMethod, setEvaluationMethod] = useState(editing?.evaluationMethod ?? '90Degree');
  const [selfWeightage, setSelfWeightage] = useState(editing?.selfWeightage?.toString() ?? '');
  const [supervisorWeightage, setSupervisorWeightage] = useState(editing?.supervisorWeightage?.toString() ?? '');
  const [peerWeightage, setPeerWeightage] = useState(editing?.peerWeightage?.toString() ?? '');
  const [subordinateWeightage, setSubordinateWeightage] = useState(editing?.subordinateWeightage?.toString() ?? '');
  const [employees, setEmployees] = useState<{ employeeId: string }[]>(
    editing?.employees?.map(e => ({ employeeId: e.employeeId.toString() })) ?? []
  );
  const [stages, setStages] = useState<Omit<PerformanceEvaluationStageDto, 'id'>[]>(
    editing?.stages?.map(s => ({ name: s.name, startDate: s.startDate?.slice(0, 10) ?? '', endDate: s.endDate?.slice(0, 10) ?? '', order: s.order })) ?? []
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('employees');

  const addEmployee = () => setEmployees(e => [...e, { employeeId: '' }]);
  const removeEmployee = (i: number) => setEmployees(e => e.filter((_, idx) => idx !== i));
  const setEmpId = (i: number, v: string) => setEmployees(prev => prev.map((r, idx) => idx === i ? { employeeId: v } : r));

  const addStage = () => setStages(s => [...s, { name: '', startDate: '', endDate: '', order: s.length + 1 }]);
  const removeStage = (i: number) => setStages(s => s.filter((_, idx) => idx !== i));
  const setStageField = (i: number, field: string, v: string) =>
    setStages(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: v } : r));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name, description, year: parseInt(year), startDate, endDate, evaluationMethod,
        selfWeightage: parseFloat(selfWeightage) || 0,
        supervisorWeightage: parseFloat(supervisorWeightage) || 0,
        peerWeightage: parseFloat(peerWeightage) || 0,
        subordinateWeightage: parseFloat(subordinateWeightage) || 0,
        employees: employees.filter(e => e.employeeId).map(e => ({ employeeId: parseInt(e.employeeId) })),
        stages: stages.filter(s => s.name),
      };
      return editing ? updatePerformanceEvaluation(editing.id, payload) : createPerformanceEvaluation(payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['perf-evals'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Performance Evaluation</button>
        <span>/</span><span className="text-white">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Evaluation name" />
          </div>
          <div className="col-span-2">
            <label className={lbl}>Description</label>
            <textarea className={inp} rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="Description" />
          </div>
          <div>
            <label className={lbl}>Year <span className="text-red-400">*</span></label>
            <input className={inp} type="number" value={year} onChange={e => setYear(e.target.value)} placeholder="Year" />
          </div>
          <div>
            <label className={lbl}>Evaluation Method <span className="text-red-400">*</span></label>
            <select className={inp} value={evaluationMethod} onChange={e => setEvaluationMethod(e.target.value)}>
              {EVAL_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Start Date</label>
            <input className={inp} type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>End Date</label>
            <input className={inp} type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>
        <div>
          <div className="text-sm font-medium text-slate-300 mb-3">Weightage</div>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className={lbl}>Self Weightage <span className="text-red-400">*</span></label>
              <input className={inp} type="number" step="0.01" value={selfWeightage} onChange={e => setSelfWeightage(e.target.value)} placeholder="0" />
            </div>
            <div>
              <label className={lbl}>Supervisor Weightage <span className="text-red-400">*</span></label>
              <input className={inp} type="number" step="0.01" value={supervisorWeightage} onChange={e => setSupervisorWeightage(e.target.value)} placeholder="0" />
            </div>
            <div>
              <label className={lbl}>Peer Weightage <span className="text-red-400">*</span></label>
              <input className={inp} type="number" step="0.01" value={peerWeightage} onChange={e => setPeerWeightage(e.target.value)} placeholder="0" />
            </div>
            <div>
              <label className={lbl}>Subordinate Weightage <span className="text-red-400">*</span></label>
              <input className={inp} type="number" step="0.01" value={subordinateWeightage} onChange={e => setSubordinateWeightage(e.target.value)} placeholder="0" />
            </div>
          </div>
        </div>
        <div>
          <div className="flex border-b border-navy-600 mb-4">
            {(['employees', 'stages'] as ActiveTab[]).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium capitalize ${activeTab === tab ? 'text-blue-400 border-b-2 border-blue-400' : 'text-slate-400 hover:text-slate-300'}`}>
                {tab === 'employees' ? 'Employees' : 'Performance Evaluation Stages'}
              </button>
            ))}
          </div>
          {activeTab === 'employees' && (
            <div>
              <div className="flex justify-end mb-2">
                <button onClick={addEmployee} className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded">
                  <Plus size={12} /> Add
                </button>
              </div>
              <div className="border border-navy-600 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-navy-800">
                    <tr>
                      <th className="px-4 py-2 text-left text-slate-400 font-medium">Employee</th>
                      <th className="px-4 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.length === 0 && <tr><td colSpan={2} className="px-4 py-4 text-center text-slate-500 text-sm">No employees added</td></tr>}
                    {employees.map((row, i) => (
                      <tr key={i} className="border-t border-navy-700">
                        <td className="px-4 py-2">
                          <select className="w-full bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none"
                            value={row.employeeId} onChange={e => setEmpId(i, e.target.value)}>
                            <option value="">Select Employee</option>
                            {(allEmployees as any[]).map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-2">
                          <button onClick={() => removeEmployee(i)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {activeTab === 'stages' && (
            <div>
              <div className="flex justify-end mb-2">
                <button onClick={addStage} className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded">
                  <Plus size={12} /> Add
                </button>
              </div>
              <div className="border border-navy-600 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-navy-800">
                    <tr>
                      <th className="px-4 py-2 text-left text-slate-400 font-medium">Name</th>
                      <th className="px-4 py-2 text-left text-slate-400 font-medium">Start Date</th>
                      <th className="px-4 py-2 text-left text-slate-400 font-medium">End Date</th>
                      <th className="px-4 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {stages.length === 0 && <tr><td colSpan={4} className="px-4 py-4 text-center text-slate-500 text-sm">No stages added</td></tr>}
                    {stages.map((row, i) => (
                      <tr key={i} className="border-t border-navy-700">
                        <td className="px-4 py-2">
                          <input className="w-full bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none"
                            value={row.name} onChange={e => setStageField(i, 'name', e.target.value)} placeholder="Stage name" />
                        </td>
                        <td className="px-4 py-2">
                          <input className="bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none"
                            type="date" value={row.startDate} onChange={e => setStageField(i, 'startDate', e.target.value)} />
                        </td>
                        <td className="px-4 py-2">
                          <input className="bg-navy-800 border border-navy-600 rounded px-2 py-1 text-sm text-white focus:outline-none"
                            type="date" value={row.endDate} onChange={e => setStageField(i, 'endDate', e.target.value)} />
                        </td>
                        <td className="px-4 py-2">
                          <button onClick={() => removeStage(i)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Back</button>
        <button onClick={() => save.mutate()} disabled={!name || !year || !evaluationMethod || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: PerformanceEvaluationDto };

export function PerformanceEvaluationsPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<ViewState>({ mode: 'list' });
  const { data: items = [] } = useQuery({ queryKey: ['perf-evals'], queryFn: getPerformanceEvaluations });
  const del = useMutation({
    mutationFn: (id: number) => deletePerformanceEvaluation(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['perf-evals'] }),
  });

  if (view.mode === 'form') return <EvaluationForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: PerformanceEvaluationDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this evaluation?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Performance Evaluation</h1>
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
