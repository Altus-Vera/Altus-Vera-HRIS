import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import {
  getBankTransferDefinitions, createBankTransferDefinition,
  updateBankTransferDefinition, deleteBankTransferDefinition,
  BankTransferDefinitionDto,
} from '../../api/payrollApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

type FormState = { name: string; isActive: boolean; description: string; payrollItems: { name: string }[] };

function BankTransferDefForm({ editing, onDone }: { editing?: BankTransferDefinitionDto; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>({
    name: editing?.name ?? '',
    isActive: editing?.isActive ?? true,
    description: editing?.description ?? '',
    payrollItems: editing?.payrollItems ? [...editing.payrollItems] : [],
  });
  const [newItem, setNewItem] = useState('');

  const addItem = () => {
    if (!newItem.trim()) return;
    setForm(f => ({ ...f, payrollItems: [...f.payrollItems, { name: newItem.trim() }] }));
    setNewItem('');
  };

  const removeItem = (i: number) =>
    setForm(f => ({ ...f, payrollItems: f.payrollItems.filter((_, idx) => idx !== i) }));

  const save = useMutation({
    mutationFn: () => {
      const payload = { ...form, description: form.description || null };
      return editing
        ? updateBankTransferDefinition(editing.id, payload).then(() => {})
        : createBankTransferDefinition(payload).then(() => {});
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll-bank-transfer-defs'] }); onDone(); },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={onDone} className="hover:text-white">Bank Transfer Definitions</button>
        <span>/</span>
        <span className="text-white">{editing ? 'Edit' : 'New'}</span>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Name <span className="text-red-400">*</span></label>
            <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. BOC Transfer" />
          </div>
          <div>
            <label className={lbl}>Description</label>
            <input className={inp} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="isActive" checked={form.isActive}
            onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
            className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
          <label htmlFor="isActive" className="text-sm text-slate-300">Active</label>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className={lbl + ' mb-0'}>Payroll Items</label>
          </div>
          <div className="border border-navy-600 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-navy-800">
                <tr>
                  <th className="text-left px-3 py-2 text-slate-400 font-medium">Name</th>
                  <th className="px-3 py-2 w-10">
                    <button onClick={addItem} disabled={!newItem.trim()}
                      className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded disabled:opacity-50">
                      + Add
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-navy-700">
                  <td className="px-3 py-2">
                    <input className={inp} value={newItem} onChange={e => setNewItem(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && addItem()} placeholder="Enter item name…" />
                  </td>
                  <td />
                </tr>
                {form.payrollItems.map((item, i) => (
                  <tr key={i} className="border-t border-navy-700">
                    <td className="px-3 py-2 text-white">{item.name}</td>
                    <td className="px-3 py-2">
                      <button onClick={() => removeItem(i)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={onDone} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">Cancel</button>
        <button onClick={() => save.mutate()} disabled={!form.name || save.isPending}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

type ViewState = { mode: 'list' } | { mode: 'form'; editing?: BankTransferDefinitionDto };

export function BankTransferDefinitionsPage() {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({ queryKey: ['payroll-bank-transfer-defs'], queryFn: getBankTransferDefinitions });
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const del = useMutation({
    mutationFn: (id: number) => deleteBankTransferDefinition(id).then(() => {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payroll-bank-transfer-defs'] }),
  });

  if (view.mode === 'form') return <BankTransferDefForm editing={view.editing} onDone={() => setView({ mode: 'list' })} />;

  const columns = [
    { key: 'name' as const, label: 'Name' },
    { key: 'isActive' as const, label: 'Active', render: (v: boolean) => <span className={`text-xs px-2 py-0.5 rounded font-medium ${v ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-500/20 text-slate-400'}`}>{v ? 'Active' : 'Inactive'}</span> },
    {
      key: 'id' as const, label: 'Actions',
      render: (_: number, row: BankTransferDefinitionDto) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setView({ mode: 'form', editing: row })} className="p-1 text-slate-400 hover:text-blue-400"><Pencil size={14} /></button>
          <button onClick={() => { if (confirm('Delete this definition?')) del.mutate(row.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Bank Transfer Definitions</h1>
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
