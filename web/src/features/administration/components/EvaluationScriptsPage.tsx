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

const inp = 'form-control';
const lbl = 'form-label';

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
          <button onClick={() => openEdit(row)} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold text-heading'>Evaluation Scripts</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name', 'scriptType']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Evaluation Script' : 'New Evaluation Script'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Name <span className="text-danger">*</span></label>
              <input className={inp} value={form.name} onChange={e => set({ name: e.target.value })} placeholder="Script name" />
            </div>
            <div>
              <label className={lbl}>Script Type <span className="text-danger">*</span></label>
              <select className={inp} value={form.scriptType} onChange={e => set({ scriptType: e.target.value })}>
                {SCRIPT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={lbl.replace('mb-1', '')}>Script Content</label>
              <button type="button" className="btn btn-secondary btn-sm text-success hover:text-success">
                <Play size={11} /> Validate Script
              </button>
            </div>
            <textarea
              className="w-full bg-[#1e1e2e] border border-line-strong rounded-lg px-3 py-2 text-sm text-success font-mono placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary resize-y"
              rows={12}
              value={form.scriptContent}
              onChange={e => set({ scriptContent: e.target.value })}
              placeholder="// Enter script content here..."
              spellCheck={false}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!form.name.trim() || !form.scriptType || save.isPending}
              className="btn btn-primary">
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
