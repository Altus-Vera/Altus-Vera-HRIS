import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { getSalaryBatches, generateBankTransferFile, MONTHS, YEARS } from '../api/payrollApi';

const inp = 'form-control';
const lbl = 'block text-sm font-medium text-body mb-1';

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
      <h1 className="text-xl font-semibold text-heading">Bank Transfer File</h1>

      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Year <span className="text-danger">*</span></label>
            <select className={inp} value={year} onChange={e => setYear(e.target.value)}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Month <span className="text-danger">*</span></label>
            <select className={inp} value={month} onChange={e => setMonth(e.target.value)}>
              {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Transfer Type <span className="text-danger">*</span></label>
            <select className={inp} value={transferType} onChange={e => setTransferType(e.target.value)}>
              <option value="Advance">Advance</option>
              <option value="Salary">Salary</option>
            </select>
          </div>
        </div>

        <div>
          <label className={lbl}>Approved Batches <span className="text-danger">*</span></label>
          {approvedBatches.length === 0 ? (
            <p className="text-sm text-muted mt-1">No approved batches for the selected period.</p>
          ) : (
            <div className="mt-1 border border-line-strong rounded-lg divide-y divide-line">
              {approvedBatches.map(b => (
                <label key={b.id} className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-subtle">
                  <input type="checkbox" checked={selectedBatches.includes(b.id)} onChange={() => toggleBatch(b.id)}
                    className="w-4 h-4 rounded border-line-strong bg-subtle text-primary" />
                  <span className="text-sm text-heading">
                    {b.batchNo} — {b.company} / {monthName(b.month)} {b.year}
                    <span className="ml-2 text-xs text-muted">{b.status}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <button onClick={generate} disabled={!selectedBatches.length || generating}
          className="btn btn-green">
          <Download size={15} /> {generating ? 'Generating…' : 'Generate Bank Transfer File'}
        </button>
      </div>
    </div>
  );
}
