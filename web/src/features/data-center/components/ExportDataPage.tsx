import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { FileSpreadsheet, Loader2 } from 'lucide-react';
import {
  exportEmployees, exportTimeLogs, exportLeaveBalances,
  exportSalaryData, exportPayrollSummary, exportAttendance, exportLeaveUsage,
} from '../api/dataCenterApi';
import { cn } from '@/lib/utils';

const MONTHS = [
  { value: 1,  label: 'January'  }, { value: 2,  label: 'February' },
  { value: 3,  label: 'March'    }, { value: 4,  label: 'April'    },
  { value: 5,  label: 'May'      }, { value: 6,  label: 'June'     },
  { value: 7,  label: 'July'     }, { value: 8,  label: 'August'   },
  { value: 9,  label: 'September'}, { value: 10, label: 'October'  },
  { value: 11, label: 'November' }, { value: 12, label: 'December' },
];

const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => THIS_YEAR - i);

const inp = 'form-control';
const lbl = 'block text-xs font-medium text-muted mb-1';

type ExportKey = 'employees' | 'time-logs' | 'leave-balances' | 'salary-data' | 'payroll-summary' | 'attendance' | 'leave-usage';

interface ExportSectionMeta {
  key: ExportKey;
  label: string;
  description: string;
  columns: string[];
}

const EXPORT_SECTIONS: ExportSectionMeta[] = [
  {
    key: 'employees',
    label: 'Employees',
    description: 'Export the complete employee master list including personal, work, and payroll details.',
    columns: ['Staff No', 'Name', 'Full Name', 'NIC No', 'Org Unit', 'Department', 'Designation', 'Grade', 'Gender', 'Date of Birth', 'Joined Date', 'Basic Salary', 'EPF', 'ETF', 'PAYE', 'Active'],
  },
  {
    key: 'time-logs',
    label: 'Time Logs',
    description: 'Export raw biometric time log records with optional date range and employee filters.',
    columns: ['Staff No', 'Name', 'Log Date', 'Log Time', 'Direction', 'Machine Number'],
  },
  {
    key: 'attendance',
    label: 'Attendance',
    description: 'Export daily attendance summary showing first In and last Out punch per employee per day.',
    columns: ['Staff No', 'Name', 'Date', 'In Time', 'Out Time', 'Worked Hours'],
  },
  {
    key: 'leave-balances',
    label: 'Leave Balances',
    description: 'Export leave entitlements with used and remaining balance for a selected year.',
    columns: ['Staff No', 'Name', 'Leave Type', 'Entitlement (Days)', 'Used (Days)', 'Balance (Days)', 'Start Date', 'End Date'],
  },
  {
    key: 'leave-usage',
    label: 'Leave Usage',
    description: 'Export detailed leave usage records with optional month/year filter.',
    columns: ['Staff No', 'Name', 'Leave Type', 'Date', 'Days', 'Status'],
  },
  {
    key: 'salary-data',
    label: 'Salary Data',
    description: 'Export current salary information for all active employees.',
    columns: ['Staff No', 'Name', 'Org Unit', 'Designation', 'Grade', 'Basic Salary', 'Payment Method', 'EPF', 'ETF', 'PAYE'],
  },
  {
    key: 'payroll-summary',
    label: 'Payroll Summary',
    description: 'Export processed payroll data with earnings, deductions, and statutory contributions.',
    columns: ['Year', 'Month', 'Staff No', 'Name', 'Org Unit', 'Basic Salary', 'Total Allowances', 'Gross Salary', 'EPF Employee', 'EPF Employer', 'ETF', 'Income Tax', 'Net Salary'],
  },
];

export function ExportDataPage() {
  const [activeKey, setActiveKey] = useState<ExportKey>('employees');
  const activeSection = EXPORT_SECTIONS.find(s => s.key === activeKey)!;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-heading mb-1">Export Data</h2>
        <p className="text-sm text-muted">
          Download system data as Excel files. Apply filters to narrow the export range.
        </p>
      </div>

      <div className="flex gap-5">
        {/* Section list */}
        <div className="w-52 shrink-0 space-y-1">
          {EXPORT_SECTIONS.map(s => (
            <button
              key={s.key}
              onClick={() => setActiveKey(s.key)}
              className={cn(
                'w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors',
                activeKey === s.key
                  ? 'bg-subtle text-heading font-medium'
                  : 'text-muted hover:text-heading hover:bg-subtle'
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Active section */}
        <div className="flex-1 min-w-0">
          <ExportSectionPanel key={activeSection.key} section={activeSection} />
        </div>
      </div>
    </div>
  );
}

function ExportSectionPanel({ section }: { section: ExportSectionMeta }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-heading mb-1">{section.label}</h3>
        <p className="text-sm text-muted">{section.description}</p>
      </div>

      {/* Output columns */}
      <div className="bg-subtle border border-line-strong rounded-lg p-4 space-y-2">
        <span className="text-xs font-medium text-body uppercase tracking-wider">Output Columns</span>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {section.columns.map(col => (
            <span key={col} className="px-2 py-0.5 bg-subtle text-body text-xs rounded-md border border-line-strong">
              {col}
            </span>
          ))}
        </div>
      </div>

      {/* Filters + download */}
      {section.key === 'employees'        && <ExportEmployees />}
      {section.key === 'time-logs'        && <ExportTimeLogs />}
      {section.key === 'attendance'       && <ExportAttendance />}
      {section.key === 'leave-balances'   && <ExportLeaveBalances />}
      {section.key === 'leave-usage'      && <ExportLeaveUsage />}
      {section.key === 'salary-data'      && <ExportSalaryData />}
      {section.key === 'payroll-summary'  && <ExportPayrollSummary />}
    </div>
  );
}

function DownloadButton({ onDownload, label = 'Export to Excel' }: { onDownload: () => Promise<void>; label?: string }) {
  const { mutate, isPending, isError, error } = useMutation({ mutationFn: onDownload });

  return (
    <div className="space-y-2">
      <button
        onClick={() => mutate()}
        disabled={isPending}
        className="btn btn-green"
      >
        {isPending
          ? <><Loader2 size={15} className="animate-spin" /> Preparing…</>
          : <><FileSpreadsheet size={15} /> {label}</>
        }
      </button>
      {isError && (
        <p className="text-xs text-danger">{(error as Error)?.message ?? 'Download failed. Please try again.'}</p>
      )}
    </div>
  );
}

function FiltersCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-subtle border border-line-strong rounded-lg p-4 space-y-4">
      <span className="text-xs font-medium text-body uppercase tracking-wider">Filters</span>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function ExportEmployees() {
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">No filters required — exports all employees.</p>
      <DownloadButton onDownload={exportEmployees} />
    </div>
  );
}

function ExportSalaryData() {
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">Exports current basic salary for all active employees.</p>
      <DownloadButton onDownload={exportSalaryData} />
    </div>
  );
}

function ExportTimeLogs() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate]     = useState('');
  const [staffNo, setStaffNo]     = useState('');

  return (
    <div className="space-y-4">
      <FiltersCard>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Start Date</label>
            <input className={inp} type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>End Date</label>
            <input className={inp} type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>
        <div className="w-48">
          <label className={lbl}>Staff No (optional)</label>
          <input className={inp} type="text" placeholder="e.g. EMP001" value={staffNo} onChange={e => setStaffNo(e.target.value)} />
        </div>
      </FiltersCard>
      <DownloadButton onDownload={() => exportTimeLogs(startDate || undefined, endDate || undefined, staffNo || undefined)} />
    </div>
  );
}

function ExportAttendance() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate]     = useState('');
  const [staffNo, setStaffNo]     = useState('');

  return (
    <div className="space-y-4">
      <FiltersCard>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Start Date</label>
            <input className={inp} type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>End Date</label>
            <input className={inp} type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>
        <div className="w-48">
          <label className={lbl}>Staff No (optional)</label>
          <input className={inp} type="text" placeholder="e.g. EMP001" value={staffNo} onChange={e => setStaffNo(e.target.value)} />
        </div>
      </FiltersCard>
      <DownloadButton onDownload={() => exportAttendance(startDate || undefined, endDate || undefined, staffNo || undefined)} />
    </div>
  );
}

function ExportLeaveBalances() {
  const [year, setYear] = useState(THIS_YEAR);

  return (
    <div className="space-y-4">
      <FiltersCard>
        <div className="w-40">
          <label className={lbl}>Year</label>
          <select className={inp} value={year} onChange={e => setYear(Number(e.target.value))}>
            {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </FiltersCard>
      <DownloadButton onDownload={() => exportLeaveBalances(year)} />
    </div>
  );
}

function ExportLeaveUsage() {
  const [month, setMonth] = useState<number | ''>('');
  const [year, setYear]   = useState(THIS_YEAR);

  return (
    <div className="space-y-4">
      <FiltersCard>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Year</label>
            <select className={inp} value={year} onChange={e => setYear(Number(e.target.value))}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Month (optional)</label>
            <select className={inp} value={month} onChange={e => setMonth(e.target.value ? Number(e.target.value) : '')}>
              <option value="">All Months</option>
              {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
        </div>
      </FiltersCard>
      <DownloadButton onDownload={() => exportLeaveUsage(month || undefined, year)} />
    </div>
  );
}

function ExportPayrollSummary() {
  const [month, setMonth] = useState<number | ''>('');
  const [year, setYear]   = useState(THIS_YEAR);

  return (
    <div className="space-y-4">
      <FiltersCard>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Year</label>
            <select className={inp} value={year} onChange={e => setYear(Number(e.target.value))}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Month (optional)</label>
            <select className={inp} value={month} onChange={e => setMonth(e.target.value ? Number(e.target.value) : '')}>
              <option value="">All Months</option>
              {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
        </div>
      </FiltersCard>
      <DownloadButton onDownload={() => exportPayrollSummary(month || undefined, year)} />
    </div>
  );
}
