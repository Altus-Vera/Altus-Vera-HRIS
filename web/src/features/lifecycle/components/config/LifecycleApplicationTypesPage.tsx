import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  getLifecycleApplicationTypes,
  getLifecycleApplicationTypeById,
  createLifecycleApplicationType,
  updateLifecycleApplicationType,
  deleteLifecycleApplicationType,
  addLifecycleTypeField,
  updateLifecycleTypeField,
  deleteLifecycleTypeField,
  addLifecycleTypeReason,
  deleteLifecycleTypeReason,
  getLifecycleReasons,
  LifecycleApplicationTypeDto,
} from '../../api/lifecycleApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

// ── Type Form Modal ───────────────────────────────────────────────────────────

function TypeFormModal({ open, onClose, existing }: {
  open: boolean;
  onClose: () => void;
  existing?: LifecycleApplicationTypeDto;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(existing?.name ?? '');

  const save = useMutation({
    mutationFn: () => existing
      ? updateLifecycleApplicationType(existing.id, name).then(() => {})
      : createLifecycleApplicationType(name).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lifecycle-app-types'] }); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit Application Type' : 'Add Application Type'}>
      <div className="space-y-4">
        <div>
          <label className={lbl}>Name <span className="text-red-400">*</span></label>
          <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Type name" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-800">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!name.trim() || save.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Type Detail Panel ─────────────────────────────────────────────────────────

function TypeDetailPanel({ typeId, onClose }: { typeId: number; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: detail } = useQuery({ queryKey: ['lifecycle-app-type', typeId], queryFn: () => getLifecycleApplicationTypeById(typeId) });
  const { data: allReasons = [] } = useQuery({ queryKey: ['lifecycle-reasons'], queryFn: getLifecycleReasons });

  // Field form state
  const [fieldForm, setFieldForm] = useState<{ id?: number; fieldName: string; isMandatory: boolean } | null>(null);
  const saveField = useMutation({
    mutationFn: () => fieldForm?.id
      ? updateLifecycleTypeField(typeId, fieldForm.id, fieldForm.fieldName, fieldForm.isMandatory).then(() => {})
      : addLifecycleTypeField(typeId, fieldForm!.fieldName, fieldForm!.isMandatory).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lifecycle-app-type', typeId] }); setFieldForm(null); },
  });
  const deleteField = useMutation({
    mutationFn: (id: number) => deleteLifecycleTypeField(typeId, id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lifecycle-app-type', typeId] }),
  });

  // Reason link
  const [selectedReasonId, setSelectedReasonId] = useState('');
  const addReason = useMutation({
    mutationFn: () => addLifecycleTypeReason(typeId, Number(selectedReasonId)).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lifecycle-app-type', typeId] }); setSelectedReasonId(''); },
  });
  const removeReason = useMutation({
    mutationFn: (id: number) => deleteLifecycleTypeReason(typeId, id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lifecycle-app-type', typeId] }),
  });

  const linkedReasonIds = new Set(detail?.reasons.map(r => r.reasonId) ?? []);
  const availableReasons = allReasons.filter(r => !linkedReasonIds.has(r.id));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
      <div className="bg-navy-900 border border-navy-700 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-navy-700">
          <h2 className="text-white font-semibold">{detail?.name} — Configuration</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl">&times;</button>
        </div>

        <div className="p-4 space-y-6">
          {/* Employee Fields */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-slate-200 font-medium text-sm">Employee Fields</h3>
              <button onClick={() => setFieldForm({ fieldName: '', isMandatory: false })}
                className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg">
                <Plus size={12} /> Add Field
              </button>
            </div>

            {fieldForm && (
              <div className="bg-navy-800 border border-navy-600 rounded-lg p-3 mb-3 space-y-3">
                <div>
                  <label className={lbl}>Field Name <span className="text-red-400">*</span></label>
                  <input className={inp} value={fieldForm.fieldName}
                    onChange={e => setFieldForm(f => f ? { ...f, fieldName: e.target.value } : f)}
                    placeholder="e.g. Resignation Date" />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="mandatory" checked={fieldForm.isMandatory}
                    onChange={e => setFieldForm(f => f ? { ...f, isMandatory: e.target.checked } : f)}
                    className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
                  <label htmlFor="mandatory" className="text-sm text-slate-300">Mandatory</label>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setFieldForm(null)} className="px-3 py-1.5 text-xs text-slate-300 border border-navy-600 rounded-lg hover:bg-navy-700">Cancel</button>
                  <button onClick={() => saveField.mutate()} disabled={!fieldForm.fieldName.trim() || saveField.isPending}
                    className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
                    {saveField.isPending ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1">
              {(detail?.fields ?? []).map(f => (
                <div key={f.id} className="flex items-center justify-between px-3 py-2 bg-navy-800 border border-navy-700 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-white">{f.fieldName}</span>
                    {f.isMandatory && <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">Required</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setFieldForm({ id: f.id, fieldName: f.fieldName, isMandatory: f.isMandatory })}
                      className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={13} /></button>
                    <button onClick={() => deleteField.mutate(f.id)}
                      className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
              {!detail?.fields.length && <p className="text-sm text-slate-500 py-2">No fields defined.</p>}
            </div>
          </div>

          {/* Linked Reasons */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-slate-200 font-medium text-sm">Linked Reasons</h3>
            </div>
            <div className="flex gap-2 mb-3">
              <select value={selectedReasonId} onChange={e => setSelectedReasonId(e.target.value)}
                className="flex-1 bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select a reason…</option>
                {availableReasons.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <button onClick={() => addReason.mutate()} disabled={!selectedReasonId || addReason.isPending}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg disabled:opacity-50">Link</button>
            </div>
            <div className="space-y-1">
              {(detail?.reasons ?? []).map(r => (
                <div key={r.id} className="flex items-center justify-between px-3 py-2 bg-navy-800 border border-navy-700 rounded-lg">
                  <span className="text-sm text-white">{r.reasonName}</span>
                  <button onClick={() => removeReason.mutate(r.id)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={13} /></button>
                </div>
              ))}
              {!detail?.reasons.length && <p className="text-sm text-slate-500 py-2">No reasons linked.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function LifecycleApplicationTypesPage() {
  const qc = useQueryClient();
  const { data: types = [] } = useQuery({ queryKey: ['lifecycle-app-types'], queryFn: getLifecycleApplicationTypes });
  const [typeModal, setTypeModal] = useState<{ open: boolean; row?: LifecycleApplicationTypeDto }>({ open: false });
  const [detailId, setDetailId] = useState<number | null>(null);

  const deleteType = useMutation({
    mutationFn: (id: number) => deleteLifecycleApplicationType(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lifecycle-app-types'] }),
  });

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LifecycleApplicationTypeDto) => (
        <div className="flex items-center gap-2">
          <button onClick={() => setDetailId(row.id)} className="text-xs text-blue-400 hover:text-blue-300 border border-navy-600 px-2 py-1 rounded">
            Configure
          </button>
          <button onClick={() => setTypeModal({ open: true, row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this type?')) deleteType.mutate(row.id); }}
            className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Lifecycle Application Types</h1>
        <button onClick={() => setTypeModal({ open: true })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> Add New
        </button>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={types} columns={columns} searchKeys={['name']} />
      </div>

      {typeModal.open && (
        <TypeFormModal open onClose={() => setTypeModal({ open: false })} existing={typeModal.row} />
      )}
      {detailId !== null && (
        <TypeDetailPanel typeId={detailId} onClose={() => setDetailId(null)} />
      )}
    </div>
  );
}
