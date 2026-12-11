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
  getLifecycleChangeFields,
  updateLifecycleTypeField,
  deleteLifecycleTypeField,
  addLifecycleTypeReason,
  deleteLifecycleTypeReason,
  getLifecycleReasons,
  LifecycleApplicationTypeDto,
} from '../../api/lifecycleApi';

const inp = 'form-control';
const lbl = 'form-label';

// â"€â"€ Type Form Modal â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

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
          <label className={lbl}>Name <span className="text-danger">*</span></label>
          <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Type name" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()} disabled={!name.trim() || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// â"€â"€ Type Detail Panel â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

function TypeDetailPanel({ typeId, onClose }: { typeId: number; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: detail } = useQuery({ queryKey: ['lifecycle-app-type', typeId], queryFn: () => getLifecycleApplicationTypeById(typeId) });
  const { data: allReasons = [] } = useQuery({ queryKey: ['lifecycle-reasons'], queryFn: getLifecycleReasons });
  const { data: changeFields = [] } = useQuery({ queryKey: ['lifecycle-change-fields'], queryFn: getLifecycleChangeFields });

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
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-line">
          <h2 className="text-heading font-semibold">{detail?.name} — Configuration</h2>
          <button onClick={onClose} className="text-muted hover:text-heading text-xl">&times;</button>
        </div>

        <div className="p-4 space-y-6">
          {/* Employee Fields */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-heading font-medium text-sm">Employee Fields</h3>
              <button onClick={() => setFieldForm({ fieldName: '', isMandatory: false })}
                className="btn btn-primary btn-sm">
                <Plus size={12} /> Add Field
              </button>
            </div>

            {fieldForm && (
              <div className="bg-subtle border border-line-strong rounded-lg p-3 mb-3 space-y-3">
                <div>
                  <label className={lbl}>Field Name <span className="text-danger">*</span></label>
                  <select className={inp} value={fieldForm.fieldName}
                    onChange={e => setFieldForm(f => f ? { ...f, fieldName: e.target.value } : f)}>
                    <option value="">Select field…</option>
                    {changeFields.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="mandatory" checked={fieldForm.isMandatory}
                    onChange={e => setFieldForm(f => f ? { ...f, isMandatory: e.target.checked } : f)}
                    className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
                  <label htmlFor="mandatory" className="form-label">Mandatory</label>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setFieldForm(null)} className="btn btn-secondary btn-sm">Cancel</button>
                  <button onClick={() => saveField.mutate()} disabled={!fieldForm.fieldName.trim() || saveField.isPending}
                    className="btn btn-primary btn-sm">
                    {saveField.isPending ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1">
              {(detail?.fields ?? []).map(f => (
                <div key={f.id} className="flex items-center justify-between px-3 py-2 bg-subtle border border-line rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-heading">{changeFields.find(c => c.key === f.fieldName)?.label ?? f.fieldName}</span>
                    {f.isMandatory && <span className="badge bg-primary-soft text-primary">Required</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setFieldForm({ id: f.id, fieldName: f.fieldName, isMandatory: f.isMandatory })}
                      className="p-1 text-muted hover:text-primary"><Pencil size={13} /></button>
                    <button onClick={() => deleteField.mutate(f.id)}
                      className="p-1 text-muted hover:text-danger"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
              {!detail?.fields.length && <p className="text-sm text-muted py-2">No fields defined.</p>}
            </div>
          </div>

          {/* Linked Reasons */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-heading font-medium text-sm">Linked Reasons</h3>
            </div>
            <div className="flex gap-2 mb-3">
              <select value={selectedReasonId} onChange={e => setSelectedReasonId(e.target.value)}
                className="form-control flex-1">
                <option value="">Select a reason…</option>
                {availableReasons.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <button onClick={() => addReason.mutate()} disabled={!selectedReasonId || addReason.isPending}
                className="btn btn-primary">Link</button>
            </div>
            <div className="space-y-1">
              {(detail?.reasons ?? []).map(r => (
                <div key={r.id} className="flex items-center justify-between px-3 py-2 bg-subtle border border-line rounded-lg">
                  <span className="text-sm text-heading">{r.reasonName}</span>
                  <button onClick={() => removeReason.mutate(r.id)} className="p-1 text-muted hover:text-danger"><Trash2 size={13} /></button>
                </div>
              ))}
              {!detail?.reasons.length && <p className="text-sm text-muted py-2">No reasons linked.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// â"€â"€ Main Page â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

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
          <button onClick={() => setDetailId(row.id)} className="btn btn-secondary btn-sm text-primary hover:text-primary-hover">
            Configure
          </button>
          <button onClick={() => setTypeModal({ open: true, row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this type?')) deleteType.mutate(row.id); }}
            className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-heading">Lifecycle Application Types</h1>
        <button onClick={() => setTypeModal({ open: true })}
          className="btn btn-primary">
          <Plus size={15} /> Add New
        </button>
      </div>

      <div className="card p-5">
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
