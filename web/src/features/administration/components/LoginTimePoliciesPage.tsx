import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, PlusCircle, X } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getLoginTimePolicies, createLoginTimePolicy, updateLoginTimePolicy, deleteLoginTimePolicy,
  LoginTimePolicyDto, LoginTimePolicyEntryDto, DAY_TYPES,
} from '../api/administrationApi';

const inp = 'form-control';
const lbl = 'form-label';
const chk = 'w-4 h-4 rounded border-line-strong bg-input text-primary focus:ring-primary';
const numInp = 'form-control !h-8 !px-2.5 text-xs w-16';
const selInp = 'form-control !h-8 !px-2.5 text-xs';

type EntryDraft = Omit<LoginTimePolicyEntryDto, 'id'> & { _key: number };

let _key = 0;
const newEntry = (): EntryDraft => ({ _key: ++_key, dayType: 'Monday', wholeDay: false, startHour: null, startMinute: null, endHour: null, endMinute: null });

export function LoginTimePoliciesPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['login-time-policies'], queryFn: getLoginTimePolicies });
  const [modal, setModal] = useState<{ open: boolean; row?: LoginTimePolicyDto }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<LoginTimePolicyDto | null>(null);
  const [policyName, setPolicyName] = useState('');
  const [entries, setEntries] = useState<EntryDraft[]>([]);

  const save = useMutation({
    mutationFn: () => {
      const payload = { name: policyName, entries: entries.map(({ _key: _k, ...e }) => e) };
      return modal.row ? updateLoginTimePolicy(modal.row.id, payload).then(() => {}) : createLoginTimePolicy(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['login-time-policies'] }); setModal({ open: false }); },
  });
  const del = useMutation({
    mutationFn: (id: number) => deleteLoginTimePolicy(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['login-time-policies'] }); setDeleteTarget(null); },
  });

  const openNew = () => { setPolicyName(''); setEntries([]); setModal({ open: true }); };
  const openEdit = (row: LoginTimePolicyDto) => {
    setPolicyName(row.name);
    setEntries(row.entries.map(e => ({ ...e, _key: ++_key })));
    setModal({ open: true, row });
  };

  const updateEntry = (k: number, patch: Partial<EntryDraft>) =>
    setEntries(es => es.map(e => e._key === k ? { ...e, ...patch } : e));

  const columns = [
    { key: 'name' as const, label: 'Name' },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: LoginTimePolicyDto) => (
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
          <h1 className='text-2xl font-bold text-heading'>Login Time Policies</h1>
          <button onClick={openNew} className='btn btn-primary btn-sm'>
            <Plus size={15} /> New
          </button>
        </div>
        <div className='card p-6'>
          <DataTable data={data} columns={columns} isLoading={isLoading} searchKeys={['name']} />
        </div>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={modal.row ? 'Edit Login Time Policy' : 'New Login Time Policy'} size="lg">
        <div className="space-y-4">
          <div>
            <label className={lbl}>Name <span className="text-danger">*</span></label>
            <input className={inp} value={policyName} onChange={e => setPolicyName(e.target.value)} placeholder="Policy name" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-body">Time Entries</p>
              <button type="button" onClick={() => setEntries(es => [...es, newEntry()])}
                className="flex items-center gap-1 text-xs text-primary hover:text-primary-hover">
                <PlusCircle size={13} /> Add Row
              </button>
            </div>
            <div className="border border-line rounded-lg overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-subtle border-b border-line">
                  <tr>
                    <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Day Type</th>
                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Whole Day</th>
                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Start Hr</th>
                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">Start Min</th>
                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">End Hr</th>
                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">End Min</th>
                    <th className="px-2 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {entries.length === 0 && (
                    <tr><td colSpan={7} className="px-3 py-4 text-center text-sm text-muted">No entries. Click Add Row to begin.</td></tr>
                  )}
                  {entries.map(e => (
                    <tr key={e._key} className="border-t border-line">
                      <td className="px-2 py-1">
                        <select className={selInp} value={e.dayType} onChange={ev => updateEntry(e._key, { dayType: ev.target.value })}>
                          {DAY_TYPES.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </td>
                      <td className="px-2 py-1 text-center">
                        <input type="checkbox" className={chk} checked={e.wholeDay} onChange={ev => updateEntry(e._key, { wholeDay: ev.target.checked })} />
                      </td>
                      <td className="px-2 py-1 text-center">
                        <input type="number" className={numInp} min={0} max={23} value={e.startHour ?? ''} disabled={e.wholeDay}
                          onChange={ev => updateEntry(e._key, { startHour: ev.target.value ? Number(ev.target.value) : null })} />
                      </td>
                      <td className="px-2 py-1 text-center">
                        <input type="number" className={numInp} min={0} max={59} value={e.startMinute ?? ''} disabled={e.wholeDay}
                          onChange={ev => updateEntry(e._key, { startMinute: ev.target.value ? Number(ev.target.value) : null })} />
                      </td>
                      <td className="px-2 py-1 text-center">
                        <input type="number" className={numInp} min={0} max={23} value={e.endHour ?? ''} disabled={e.wholeDay}
                          onChange={ev => updateEntry(e._key, { endHour: ev.target.value ? Number(ev.target.value) : null })} />
                      </td>
                      <td className="px-2 py-1 text-center">
                        <input type="number" className={numInp} min={0} max={59} value={e.endMinute ?? ''} disabled={e.wholeDay}
                          onChange={ev => updateEntry(e._key, { endMinute: ev.target.value ? Number(ev.target.value) : null })} />
                      </td>
                      <td className="px-2 py-1 text-center">
                        <button type="button" onClick={() => setEntries(es => es.filter(x => x._key !== e._key))}
                          className="text-muted hover:text-danger"><X size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setModal({ open: false })} className="btn btn-secondary">Cancel</button>
            <button onClick={() => save.mutate()} disabled={!policyName.trim() || save.isPending}
              className="btn btn-primary">
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} message={`Delete policy "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)} isLoading={del.isPending} />
    </>
  );
}
