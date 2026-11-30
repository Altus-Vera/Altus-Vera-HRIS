import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import {
  getProficiencyProfiles, createProficiencyProfile, updateProficiencyProfile, deleteProficiencyProfile,
  getCompetencies, ProficiencyProfileDto, CompetencyDto,
} from '../../api/performanceApi';

const inp = 'form-control';
const lbl = 'form-label';

const DESIGNATIONS = [
  'Managing Director', 'Director', 'Chief Executive Officer', 'General Manager', 'Department Manager',
  'Assistant Manager', 'Senior Executive', 'Executive', 'Junior Executive', 'Coordinator',
  'Supervisor', 'Team Leader', 'Officer', 'Assistant Officer', 'Accounts Executive',
  'Sales Executive', 'Marketing Executive', 'Admin Executive', 'Stores Executive', 'General Staff',
];

interface CompetencyRow { competencyId: string; competencyScaleName: string; competencyScaleValue: string }

function ProfileForm({ editing, onDone }: { editing?: ProficiencyProfileDto; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: competencies = [] } = useQuery({ queryKey: ['competencies'], queryFn: getCompetencies });
  const [name, setName] = useState(editing?.name ?? '');
  const [designationId, setDesignationId] = useState(editing?.designationName ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [rows, setRows] = useState<CompetencyRow[]>(
    editing?.competencies?.map(c => ({ competencyId: c.competencyId.toString(), competencyScaleName: c.competencyScaleName, competencyScaleValue: c.competencyScaleValue })) ?? []
  );

  const addRow = () => setRows(r => [...r, { competencyId: '', competencyScaleName: '', competencyScaleValue: '' }]);
  const removeRow = (i: number) => setRows(r => r.filter((_, idx) => idx !== i));
  const setRow = (i: number, field: keyof CompetencyRow, v: string) =>
    setRows(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: v } : r));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name, designationName: designationId, description,
        competencies: rows.filter(r => r.competencyId).map(r => ({
          competencyId: parseInt(r.competencyId), competencyScaleName: r.competencyScaleName, competencyScaleValue: r.competencyScaleValue,
        })),
      };
      return editing ? updateProficiencyProfile(editing.id, payload) : createProficiencyProfile(payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['prof-profiles'] }); onDone(); },
  });

  return (
    <div className="space-y-6">
      <div className="text-sm text-muted flex items-center gap-1">
        <button onClick={onDone} className="hover:text-heading">Proficiency Profile</button>
        <span>/</span><span className="text-heading">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Profile name" />
          </div>
          <div>
            <label className={lbl}>Designation <span className="text-danger">*</span></label>
            <select className={inp} value={designationId} onChange={e => setDesignationId(e.target.value)}>
              <option value="">Select</option>
              {DESIGNATIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className={lbl}>Description</label>
            <textarea className={inp} rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="Description" />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium text-body">Proficiency Profile Competency</div>
            <button onClick={addRow} className="btn btn-primary btn-sm">
              <Plus size={12} /> Add New
            </button>
          </div>
          <div className="border border-line-strong rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-subtle border-b border-line">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Competency</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">CompetencyScale</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">CompetancyScaleValue</th>
                  <th className="px-4 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-4 text-center text-muted text-sm">No competencies added</td></tr>
                )}
                {rows.map((row, i) => {
                  return (
                    <tr key={i} className="border-t border-line">
                      <td className="px-4 py-2">
                        <select className="form-control !h-8 !px-2.5 text-xs"
                          value={row.competencyId} onChange={e => setRow(i, 'competencyId', e.target.value)}>
                          <option value="">Select</option>
                          {competencies.map((c: CompetencyDto) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input className="form-control !h-8 !px-2.5 text-xs"
                          value={row.competencyScaleName} onChange={e => setRow(i, 'competencyScaleName', e.target.value)} placeholder="Scale name" />
                      </td>
                      <td className="px-4 py-2">
                        <input className="form-control !h-8 !px-2.5 text-xs"
                          value={row.competencyScaleValue} onChange={e => setRow(i, 'competencyScaleValue', e.target.value)} placeholder="Scale value" />
                      </td>
                      <td className="px-4 py-2">
                        <button onClick={() => removeRow(i)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="btn btn-danger">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!name || !designationId || save.isPending}
          className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: ProficiencyProfileDto };

export function ProficiencyProfilesPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<ViewState>({ mode: 'list' });
  const { data: items = [] } = useQuery({ queryKey: ['prof-profiles'], queryFn: getProficiencyProfiles });
  const del = useMutation({
    mutationFn: (id: number) => deleteProficiencyProfile(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prof-profiles'] }),
  });

  if (view.mode === 'form') return <ProfileForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: ProficiencyProfileDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this profile?')) del.mutate(row.id); }} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Proficiency Profile</h1>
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
