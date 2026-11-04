import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { getSalaryBatches, generateBankTransferFile, MONTHS, YEARS } from '../api/payrollApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';

export function BankTransferFilePage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear().toString());
  const [month, setMonth] = useState((now.getMonth() + 1).toString());
  const [transferType, setTransferType] = useState('Advance');
  const [selectedBatches, setSelectedBatches] = useState<number[]>([]);
  const [generating, setGenerating] = useState(false);

  const { data: batches = [] } = useQuery({
    queryKey: ['payroll-salary-batches-approved', year, month],
    queryFn: () => getSalaryBatches({ from: `${year}-${String(month).padStart(2, '0')}-01`, to: `${year}-${String(month).padStart(2, '0')}-31` }),
  });

  const approvedBatches = batches.filter(b => b.status === 'Approved' || b.status === 'Frozen');

  const toggleBatch = (id: number) =>
    setSelectedBatches(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  const generate = async () => {
    if (!selectedBatches.length) return;
    setGenerating(true);
    try {
      const blob = await generateBankTransferFile({
        year: parseInt(year), month: parseInt(month),
        transferType, batchIds: selectedBatches,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bank-transfer-${year}-${month}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setGenerating(false);
    }
  };

  const monthName = (v: number) => MONTHS.find(m => m.v === v)?.l ?? v;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-semibold text-white">Bank Transfer File</h1>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Year <span className="text-red-400">*</span></label>
            <select className={inp} value={year} onChange={e => setYear(e.target.value)}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Month <span className="text-red-400">*</span></label>
            <select className={inp} value={month} onChange={e => setMonth(e.target.value)}>
              {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Transfer Type <span className="text-red-400">*</span></label>
            <select className={inp} value={transferType} onChange={e => setTransferType(e.target.value)}>
              <option value="Advance">Advance</option>
              <option value="Salary">Salary</option>
            </select>
          </div>
        </div>

        <div>
          <label className={lbl}>Approved Batches <span className="text-red-400">*</span></label>
          {approvedBatches.length === 0 ? (
            <p className="text-sm text-slate-500 mt-1">No approved batches for the selected period.</p>
          ) : (
            <div className="mt-1 border border-navy-600 rounded-lg divide-y divide-navy-700">
              {approvedBatches.map(b => (
                <label key={b.id} className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-navy-800">
                  <input type="checkbox" checked={selectedBatches.includes(b.id)} onChange={() => toggleBatch(b.id)}
                    className="w-4 h-4 rounded border-navy-600 bg-navy-800 text-blue-600" />
                  <span className="text-sm text-white">
                    {b.batchNo} — {b.company} / {monthName(b.month)} {b.year}
                    <span className="ml-2 text-xs text-slate-400">{b.status}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <button onClick={generate} disabled={!selectedBatches.length || generating}
          className="flex items-center gap-2 px-6 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          <Download size={15} /> {generating ? 'Generating…' : 'Generate Bank Transfer File'}
        </button>
      </div>
    </div>
  );
}
