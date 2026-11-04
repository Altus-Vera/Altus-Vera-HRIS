import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Play } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getEvaluationScripts, createEvaluationScript, updateEvaluationScript, deleteEvaluationScript,
  EvaluationScriptDto, SCRIPT_TYPES,
} from '../api/administrationApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

export function EvaluationScriptsPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['evaluation-scripts'], queryFn: getEvaluationScripts });
  const [modal, setModal] = useState<{ open: boolean; row?: EvaluationScriptDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<EvaluationScriptDto | null>(null);
  const [form, setForm] = useState({ name: '', scriptType: SCRIPT_TYPES[0] as string, scriptContent: '' });

  const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));

  const save = useMutation({
    mutationFn: () => {
      const payload = { name: form.name, scriptType: form.scriptType, scriptContent: form.scriptContent || null };
      return modal.row ? updateEvaluationScript(modal.row.id, payload).then(() => {}) : createEvaluationScript(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['evaluation-scripts'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteEvaluationScript(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['evaluation-scripts'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setForm({ name: '', scriptType: SCRIPT_TYPES[0], scriptContent: '' }); setModal({ open: true }); };
  const openEdit = (row: EvaluationScriptDto) => {
    setForm({ name: row.name, scriptType: row.scriptType, scriptContent: row.scriptContent ?? '' });
    setModal({ open: true, row });
  };

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'scriptType' as const, label: 'Script Type' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: EvaluationScriptDto) => (
        <div className="flex gap-1">
          <button onClick={() => openEdit(row)} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='bg-navy-900 rounded-xl border border-navy-700 p-5'>
        <div className='flex items-center justify-between mb-5'>
          <h2 className='text-sm font-semibold text-slate-200 uppercase tracking-wider'>Evaluation Scripts</h2>
          <button onClick={openNew} className='flex items-center gap-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg transition-colors'>
            <Plus size={15} /> New
          </button>
        </div>
        <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name', 'scriptType']} />
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Evaluation Script' : 'New Evaluation Script'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Name <span className="text-red-400">*</span></label>
              <input className={inp} value={form.name} onChange={e => set({ name: e.target.value })} placeholder="Script name" />
            </div>
            <div>
              <label className={lbl}>Script Type <span className="text-red-400">*</span></label>
              <select className={inp} value={form.scriptType} onChange={e => set({ scriptType: e.target.value })}>
                {SCRIPT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={lbl.replace('mb-1', '')}>Script Content</label>
              <button type="button" className="flex items-center gap-1 text-xs text-green-400 hover:text-green-300 px-2 py-1 border border-green-700 rounded">
                <Play size={11} /> Validate Script
              </button>
            </div>
            <textarea
              className="w-full bg-[#1e1e2e] border border-navy-600 rounded-lg px-3 py-2 text-sm text-green-300 font-mono placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
              rows={12}
              value={form.scriptContent}
              onChange={e => set({ scriptContent: e.target.value })}
              placeholder="// Enter script content here..."
              spellCheck={false}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.name.trim() || !form.scriptType || save.isPending}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete script "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  );
}
