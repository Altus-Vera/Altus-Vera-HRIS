import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { employeeApi } from '@/features/employees/api/employeeApi';
import {
  getAssessmentSheets, createAssessmentSheet, updateAssessmentSheet, deleteAssessmentSheet,
  getPerformanceEvaluations, AssessmentSheetDto, PerformanceEvaluationDto,
} from '../api/performanceApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

function AssessmentSheetForm({ editing, onClose }: { editing?: AssessmentSheetDto; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: evaluations = [] } = useQuery({ queryKey: ['perf-evals'], queryFn: getPerformanceEvaluations });
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });

  const [form, setForm] = useState({
    performanceEvaluationId: editing?.performanceEvaluationId?.toString() ?? '',
    performanceEvaluationStageId: editing?.performanceEvaluationStageId?.toString() ?? '',
    employeeId: editing?.employeeId?.toString() ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const selectedEvaluation = evaluations.find((e: PerformanceEvaluationDto) => e.id.toString() === form.performanceEvaluationId);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        performanceEvaluationId: parseInt(form.performanceEvaluationId),
        performanceEvaluationStageId: form.performanceEvaluationStageId ? parseInt(form.performanceEvaluationStageId) : null,
        employeeId: parseInt(form.employeeId),
      };
      return editing ? updateAssessmentSheet(editing.id, payload).then(() => {}) : createAssessmentSheet(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assessment-sheets'] }); onClose(); },
  });

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Assessment Sheet' : 'New Assessment Sheet'}>
      <div className="space-y-4">
        <div>
          <label className={lbl}>Performance Evaluation <span className="text-danger">*</span></label>
          <select className={inp} value={form.performanceEvaluationId}
            onChange={e => setForm(f => ({ ...f, performanceEvaluationId: e.target.value, performanceEvaluationStageId: '' }))}>
            <option value="">Select Evaluation</option>
            {(evaluations as PerformanceEvaluationDto[]).map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        {selectedEvaluation && selectedEvaluation.stages.length > 0 && (
          <div>
            <label className={lbl}>Stage</label>
            <select className={inp} value={form.performanceEvaluationStageId} onChange={set('performanceEvaluationStageId')}>
              <option value="">Select Stage</option>
              {selectedEvaluation.stages.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className={lbl}>Employee <span className="text-danger">*</span></label>
          <select className={inp} value={form.employeeId} onChange={set('employeeId')}>
            <option value="">Select Employee</option>
            {(employees as any[]).map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={() => save.mutate()}
            disabled={!form.performanceEvaluationId || !form.employeeId || save.isPending}
            className="btn btn-primary">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function AssessmentSheetsPage() {
  const qc = useQueryClient();
  const { data: items = [], isLoading } = useQuery({ queryKey: ['assessment-sheets'], queryFn: getAssessmentSheets });
  const [modal, setModal] = useState<{ open: boolean; row?: AssessmentSheetDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<AssessmentSheetDto | null>(null);

  const del = useMutation({
    mutationFn: (id: number) => deleteAssessmentSheet(id).then(() => {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assessment-sheets'] }); setDeleteTarget(null); },
  });

  const columns = [
    { key: 'performanceEvaluationName' as const, label: 'Performance Evaluation' },
    { key: 'stageName' as const, label: 'Stage' },
    { key: 'employeeName' as const, label: 'Employee' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: AssessmentSheetDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setModal({ open: true, row })} className="p-1 text-muted hover:text-primary"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-1 text-muted hover:text-danger"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-heading">Assessment Sheet</h1>
          <button onClick={() => setModal({ open: true })}
            className="btn btn-primary">
            <Plus size={15} /> New
          </button>
        </div>
        <div className="card p-5">
          <DataTable data={items} columns={columns} isLoading={isLoading} searchKeys={['performanceEvaluationName', 'stageName', 'employeeName']} />
        </div>
      </div>

      {modal.open && <AssessmentSheetForm editing={modal.row} onClose={() => setModal({ open: false })} />}

      <ConfirmDialog
        open={!!deleteTarget}
        message={`Delete assessment sheet for "${deleteTarget?.employeeName}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
        isLoading={del.isPending}
      />
    </>
  );
}
