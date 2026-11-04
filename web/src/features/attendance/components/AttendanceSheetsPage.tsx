import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, FileText } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { locationApi, orgUnitApi } from '@/services/api/organizationApi';

const inp = 'w-full bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';
const lbl = 'block text-sm font-medium text-slate-300 mb-1';
const fInp = 'bg-navy-800 border border-navy-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

interface SheetRecord {
  id: string;
  date: string;
  company: string;
  location: string;
}

// ── Create form (full page) ───────────────────────────────────────────────────

function CreateSheetForm({ onDone }: { onDone: (records: SheetRecord[]) => void; }) {
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  const monthEnd = today.slice(0, 7) + '-' + new Date(parseInt(today.slice(0, 4)), parseInt(today.slice(5, 7)), 0).getDate();

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(monthEnd);
  const [companyId, setCompanyId] = useState('');
  const [locationId, setLocationId] = useState('');

  const { data: allOrgUnits = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() });
  const { data: locations = [] } = useQuery({ queryKey: ['locations'], queryFn: () => locationApi.getAll() });

  const companies = allOrgUnits.filter((o: any) => o.isCompany);

  const generate = () => {
    if (!from || !to) return;
    const company = companies.find((c: any) => c.id.toString() === companyId);
    const location = (locations as any[]).find(l => l.id.toString() === locationId);
    const records: SheetRecord[] = [];
    const cur = new Date(from);
    const end = new Date(to);
    while (cur <= end) {
      const dateStr = cur.toISOString().slice(0, 10);
      records.push({
        id: `${dateStr}-${companyId}-${locationId}`,
        date: dateStr,
        company: company?.name ?? '—',
        location: location?.name ?? '—',
      });
      cur.setDate(cur.getDate() + 1);
    }
    onDone(records);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="text-sm text-slate-400 flex items-center gap-1">
        <button onClick={() => onDone([])} className="hover:text-white">Attendance Sheet</button>
        <span>/</span>
        <span className="text-white">Create</span>
      </div>

      <div className="bg-navy-900 border border-navy-700 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className={lbl}>Start Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>End Date <span className="text-red-400">*</span></label>
            <input className={inp} type="date" value={to} onChange={e => setTo(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>Company <span className="text-red-400">*</span></label>
            <select className={inp} value={companyId} onChange={e => setCompanyId(e.target.value)}>
              <option value="">Select Company</option>
              {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Location <span className="text-red-400">*</span></label>
            <select className={inp} value={locationId} onChange={e => setLocationId(e.target.value)}>
              <option value="">Select Location</option>
              {(locations as any[]).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={() => onDone([])}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg">
          Cancel
        </button>
        <button onClick={generate} disabled={!from || !to}
          className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg disabled:opacity-50">
          Generate Attendance Sheet
        </button>
      </div>
    </div>
  );
}

// ── Main list page ────────────────────────────────────────────────────────────

type ViewState = { mode: 'list' } | { mode: 'form' };

export function AttendanceSheetsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  const monthEnd = today.slice(0, 7) + '-' + new Date(parseInt(today.slice(0, 4)), parseInt(today.slice(5, 7)), 0).getDate();

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(monthEnd);
  const [companyId, setCompanyId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sheets, setSheets] = useState<SheetRecord[]>([]);
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  const { data: allOrgUnits = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() });
  const { data: locations = [] } = useQuery({ queryKey: ['locations'], queryFn: () => locationApi.getAll() });

  const companies = allOrgUnits.filter((o: any) => o.isCompany);

  const handleGenerated = (records: SheetRecord[]) => {
    if (records.length > 0) setSheets(records);
    setView({ mode: 'list' });
  };

  const handleSubmit = () => {
    const company = companies.find((c: any) => c.id.toString() === companyId);
    const location = (locations as any[]).find(l => l.id.toString() === locationId);
    const records: SheetRecord[] = [];
    const cur = new Date(from);
    const end = new Date(to);
    while (cur <= end) {
      const dateStr = cur.toISOString().slice(0, 10);
      records.push({
        id: `${dateStr}-${companyId}-${locationId}`,
        date: dateStr,
        company: company?.name ?? '—',
        location: location?.name ?? '—',
      });
      cur.setDate(cur.getDate() + 1);
    }
    setSheets(records);
    setSubmitted(true);
  };

  if (view.mode === 'form') {
    return <CreateSheetForm onDone={handleGenerated} />;
  }

  const displayedSheets = submitted ? sheets : [];

  const columns = [
    { key: 'date' as const, label: 'Date' },
    { key: 'company' as const, label: 'Company' },
    { key: 'location' as const, label: 'Location' },
    {
      key: 'id' as const, label: '',
      render: (_: string) => (
        <button className="p-1 text-slate-400 hover:text-blue-400" title="View"><FileText size={14} /></button>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Attendance Sheets</h1>
        <button onClick={() => setView({ mode: 'form' })}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg">
          <Plus size={15} /> New
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Start Date</label>
          <input className={fInp} type="date" value={from} onChange={e => { setFrom(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">End Date</label>
          <input className={fInp} type="date" value={to} onChange={e => { setTo(e.target.value); setSubmitted(false); }} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Company</label>
          <select className={fInp} value={companyId} onChange={e => { setCompanyId(e.target.value); setSubmitted(false); }}>
            <option value="">Select Company</option>
            {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Location</label>
          <select className={fInp} value={locationId} onChange={e => { setLocationId(e.target.value); setSubmitted(false); }}>
            <option value="">Select Location</option>
            {(locations as any[]).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <button onClick={handleSubmit}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          Submit
        </button>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={displayedSheets} columns={columns} searchKeys={['date', 'company', 'location']} />
      </div>
    </div>
  );
}
