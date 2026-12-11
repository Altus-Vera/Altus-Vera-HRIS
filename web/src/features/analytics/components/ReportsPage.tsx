import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Folder, FolderOpen, FileText, ChevronRight, ChevronDown, FileBarChart } from 'lucide-react';
import { employeeApi } from '@/features/employees/api/employeeApi';
import { orgUnitApi, OrgUnit } from '@/services/api/organizationApi';
import { apiClient } from '@/services/api/client';

/* ─── Types ──────────────────────────────────────────────────────────────── */
type FieldSource = 'year' | 'month' | 'employee' | 'orgUnit' | 'payGroup' | 'site' | 'designation' | 'department' | 'subDepartment' | 'loanType' | 'taxYear';

type FieldDef =
  | { type: 'date'; name: string; label: string }
  | { type: 'select'; name: string; label: string; source: FieldSource }
  | { type: 'frommonth'; name: 'frommonth'; label: string }
  | { type: 'tomonth'; name: 'tomonth'; label: string };

interface ReportDef {
  key: string;
  label: string;
  folder: 'DynamicReports' | 'Reports';
  fields: FieldDef[];
}

/* ─── Constants ──────────────────────────────────────────────────────────── */
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => currentYear - i);

/* ─── Report definitions ─────────────────────────────────────────────────── */
const REPORTS: ReportDef[] = [
  // ── DynamicReports folder (audited from /DynamicReporting/Criteria) ──────
  { key: 'BirthdayListReport',      label: 'Birthday List Report',      folder: 'DynamicReports',
    fields: [{ type:'select', name:'month', label:'Month', source:'month' }] },
  { key: 'EmployeeDesignations',    label: 'Employee Designations',     folder: 'DynamicReports', fields: [] },
  { key: 'EmployeeGeneralMaster',   label: 'Employee General Master',   folder: 'DynamicReports',
    fields: [{ type:'select', name:'OrgUnitId', label:'Org Unit', source:'orgUnit' }] },
  { key: 'EmployeeMasterWork',      label: 'Employee Master Work',      folder: 'DynamicReports',
    fields: [{ type:'select', name:'OrgUnitId', label:'Org Unit', source:'orgUnit' }, { type:'select', name:'DepartmentId', label:'Department', source:'department' }] },
  { key: 'NewlyAppointedEmployees', label: 'Newly Appoined Employees',  folder: 'DynamicReports', fields: [] },
  { key: 'TimeSheet',               label: 'Time Sheet',                folder: 'DynamicReports',
    fields: [{ type:'select', name:'EmployeeId', label:'Employee Name', source:'employee' }, { type:'select', name:'Month', label:'Month', source:'month' }] },
  { key: 'VariableDeductions',      label: 'Variable Deductions',       folder: 'DynamicReports', fields: [] },

  // ── Reports folder (audited from /CodedReports/Criteria) ─────────────────
  { key: 'AdvancePaymentSummaryReport', label: 'Advance Payment Summary Report', folder: 'Reports',
    fields: [{ type:'date', name:'startDate', label:'Start Date' }, { type:'date', name:'endDate', label:'End Date' }] },
  { key: 'AllEmpAttReport', label: 'All Emp Att Report', folder: 'Reports',
    fields: [{ type:'select', name:'year', label:'Year', source:'year' }, { type:'select', name:'month', label:'Month', source:'month' }, { type:'select', name:'orgUnitId', label:'Org Unit', source:'orgUnit' }] },
  { key: 'AttendanceAllowanceReport', label: 'Attendance Allowance Report', folder: 'Reports',
    fields: [{ type:'select', name:'year', label:'Year', source:'year' }, { type:'select', name:'month', label:'Month', source:'month' }] },
  { key: 'AttendanceSheetReport', label: 'Attendance Sheet Report', folder: 'Reports',
    fields: [{ type:'date', name:'startDate', label:'Start Date' }, { type:'date', name:'endDate', label:'End Date' }, { type:'select', name:'payGroupId', label:'Pay Group', source:'payGroup' }, { type:'select', name:'orgUnitId', label:'Org Unit', source:'orgUnit' }] },
  { key: 'BirthDayListReport', label: 'Birth Day List Report', folder: 'Reports',
    fields: [{ type:'select', name:'orgUnitId', label:'Org Unit', source:'orgUnit' }, { type:'select', name:'siteId', label:'Site', source:'site' }, { type:'select', name:'desId', label:'Designation', source:'designation' }, { type:'select', name:'month', label:'Month', source:'month' }] },
  { key: 'CForm', label: 'C Form', folder: 'Reports',
    fields: [{ type:'select', name:'year', label:'Year', source:'year' }, { type:'select', name:'month', label:'Month', source:'month' }] },
  { key: 'CompletelyAbsentEmployeesReport', label: 'Completely Absent Employees Report', folder: 'Reports',
    fields: [{ type:'select', name:'siteId', label:'Site', source:'site' }, { type:'select', name:'year', label:'Year', source:'year' }, { type:'select', name:'month', label:'Month', source:'month' }] },
  { key: 'DailyAbsenteesReport', label: 'Daily Absentees Report', folder: 'Reports',
    fields: [{ type:'date', name:'date', label:'Date' }, { type:'select', name:'orgUnitId', label:'Org Unit', source:'orgUnit' }] },
  { key: 'DailyAttendanceSummaryOverTimeReport', label: 'Daily Attendance Summary Over Time Report', folder: 'Reports',
    fields: [{ type:'date', name:'date', label:'Date' }] },
  { key: 'DailyAttendanceSummaryReport', label: 'Daily Attendance Summary Report', folder: 'Reports',
    fields: [{ type:'date', name:'date', label:'Start Date' }] },
  { key: 'EmployeeAbsenteeismReport', label: 'Employee Absenteeism Report', folder: 'Reports',
    fields: [{ type:'date', name:'startDate', label:'Start Date' }, { type:'date', name:'endDate', label:'End Date' }] },
  { key: 'EmployeeOTSummaryReport', label: 'Employee O T Summary Report', folder: 'Reports',
    fields: [{ type:'select', name:'employeeId', label:'Employee', source:'employee' }] },
  { key: 'EmployeePromotionReport', label: 'Employee Promotion Report', folder: 'Reports',
    fields: [{ type:'date', name:'startDate', label:'Start Date' }, { type:'date', name:'endDate', label:'End Date' }] },
  { key: 'EPFDetailsReport', label: 'E P F Details Report', folder: 'Reports',
    fields: [{ type:'select', name:'year', label:'Year', source:'year' }, { type:'select', name:'month', label:'Month', source:'month' }, { type:'select', name:'payGroupId', label:'Pay Group', source:'payGroup' }] },
  { key: 'EPFReturnReport', label: 'E P F Return Report', folder: 'Reports',
    fields: [{ type:'select', name:'year', label:'Year', source:'year' }, { type:'frommonth', name:'frommonth', label:'From Month' }, { type:'tomonth', name:'tomonth', label:'To Month' }] },
  { key: 'ETFDetailsReport', label: 'E T F Details Report', folder: 'Reports',
    fields: [{ type:'select', name:'year', label:'Year', source:'year' }, { type:'select', name:'month', label:'Month', source:'month' }] },
  { key: 'LeaveBalanceReport', label: 'Leave Balance Report', folder: 'Reports',
    fields: [{ type:'date', name:'asat', label:'As At' }] },
  { key: 'LoanSummeryReport', label: 'Loan Summery Report', folder: 'Reports',
    fields: [{ type:'select', name:'typeId', label:'Loan Type', source:'loanType' }, { type:'select', name:'employeeId', label:'Employee', source:'employee' }, { type:'date', name:'issuedDate', label:'Issued Date' }] },
  { key: 'MissingPunchesReport', label: 'Missing Punches Report', folder: 'Reports',
    fields: [{ type:'date', name:'startDate', label:'Start Date' }, { type:'date', name:'endDate', label:'End Date' }, { type:'select', name:'orgUnitId', label:'Org Unit', source:'orgUnit' }, { type:'select', name:'departmentId', label:'Department', source:'department' }, { type:'select', name:'subDepartmentId', label:'Sub Department', source:'subDepartment' }, { type:'select', name:'employeeId', label:'Employee', source:'employee' }] },
  { key: 'MonthlyAbsenteesSummaryReport', label: 'Monthly Absentees Summary Report', folder: 'Reports',
    fields: [{ type:'date', name:'startDate', label:'Start Date' }, { type:'date', name:'endDate', label:'End Date' }] },
  { key: 'MonthlyEmployeeAttendanceSummaryReport', label: 'Monthly Employee Attendance Summary Report', folder: 'Reports',
    fields: [{ type:'select', name:'year', label:'Year', source:'year' }, { type:'select', name:'month', label:'Month', source:'month' }, { type:'select', name:'employeeId', label:'Employee', source:'employee' }] },
  { key: 'PayeeRamisReport', label: 'Payee Ramis Report', folder: 'Reports',
    fields: [{ type:'select', name:'taxYearId', label:'Tax Year', source:'taxYear' }, { type:'select', name:'payGroupId', label:'Pay Group', source:'payGroup' }] },
  { key: 'PayeTaxListReport', label: 'Paye Tax List Report', folder: 'Reports',
    fields: [{ type:'select', name:'year', label:'Year', source:'year' }, { type:'select', name:'month', label:'Month', source:'month' }, { type:'select', name:'payGroupId', label:'Pay Group', source:'payGroup' }] },
  { key: 'ResignedEmployeesReport', label: 'Resigned Employees Report', folder: 'Reports',
    fields: [{ type:'date', name:'startDate', label:'Start Date' }, { type:'date', name:'endDate', label:'End Date' }] },
  { key: 'SalaryIncrementReport', label: 'Salary Increment Report', folder: 'Reports',
    fields: [{ type:'date', name:'startDate', label:'Start Date' }, { type:'date', name:'endDate', label:'End Date' }] },
];

const FOLDERS: Array<{ label: string; reports: ReportDef[] }> = [
  { label: 'DynamicReports', reports: REPORTS.filter(r => r.folder === 'DynamicReports') },
  { label: 'Reports',        reports: REPORTS.filter(r => r.folder === 'Reports') },
];

/* ─── Styles ─────────────────────────────────────────────────────────────── */
const inp = 'form-control !h-8 !px-2.5 text-xs';
const lbl = 'form-label';

type ActionValue = 'Preview' | 'Raw' | 'Online' | 'Pivot';
const ACTIONS: Array<{ label: string; value: ActionValue }> = [
  { label: 'Preview (Report)',         value: 'Preview' },
  { label: 'Excel (Raw) - Download',   value: 'Raw'     },
  { label: 'Excel (Raw) - View Online',value: 'Online'  },
  { label: 'Preview Pivot',            value: 'Pivot'   },
];

/* ─── Filter form ────────────────────────────────────────────────────────── */
function ReportFilterForm({ report }: { report: ReportDef }) {
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => employeeApi.getAll() });
  const { data: orgUnits  = [] } = useQuery({ queryKey: ['org-units'], queryFn: () => orgUnitApi.getAll() });

  const [params, setParams] = useState<Record<string, string>>(() =>
    Object.fromEntries(report.fields.map(f => [f.name, '']))
  );

  const set = (name: string, val: string) => setParams(p => ({ ...p, [name]: val }));

  /* Build URL with all current filter params as query string */
  const buildUrl = (action: ActionValue) => {
    const base = report.folder === 'DynamicReports'
      ? '/analytics/dynamic-reports/preview'
      : '/analytics/coded-reports/preview';
    const qs = new URLSearchParams({ ReportName: report.key, action });
    Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, v); });
    return `${base}?${qs.toString()}`;
  };

  /* Reports need the bearer token, so they are fetched through the API client and shown from a blob URL.
     The tab is opened synchronously inside the click so pop-up blockers allow it. */
  const handleAction = async (action: ActionValue) => {
    const isDownload = action === 'Raw';
    const tab = isDownload ? null : window.open('', '_blank');
    try {
      const res = await apiClient.get<Blob>(buildUrl(action), { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      if (isDownload) {
        const disposition = String(res.headers['content-disposition'] ?? '');
        const a = document.createElement('a');
        a.href = url;
        a.download = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `${report.key}.xlsx`;
        a.click();
      } else if (tab) {
        tab.location.href = url;
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      tab?.close();
      alert('The report could not be generated. Please try again.');
    }
  };

  const renderField = (f: FieldDef) => {
    if (f.type === 'date') {
      return (
        <div key={f.name}>
          <label className={lbl}>{f.label}</label>
          <input type="date" className={inp} value={params[f.name] ?? ''} onChange={e => set(f.name, e.target.value)} />
        </div>
      );
    }
    if (f.type === 'frommonth' || f.type === 'tomonth') {
      return (
        <div key={f.name}>
          <label className={lbl}>{f.label}</label>
          <select className={inp} value={params[f.name] ?? ''} onChange={e => set(f.name, e.target.value)}>
            <option value="">All</option>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </div>
      );
    }

    const { source } = f as { type:'select'; name:string; label:string; source: FieldSource };
    return (
      <div key={f.name}>
        <label className={lbl}>{f.label}</label>
        <select className={inp} value={params[f.name] ?? ''} onChange={e => set(f.name, e.target.value)}>
          <option value="">All</option>
          {source === 'year'    && YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          {source === 'month'   && MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          {source === 'employee' && employees.map(e => <option key={e.id} value={e.id}>{e.nameWithInitials}</option>)}
          {source === 'orgUnit'  && (orgUnits as OrgUnit[]).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Report title */}
      <div className="flex items-center gap-2 pb-2 border-b border-line">
        <FileBarChart size={18} className="text-primary shrink-0" />
        <h2 className="text-lg font-semibold text-heading">{report.label}</h2>
      </div>

      {/* Filter fields */}
      {report.fields.length === 0 ? (
        <p className="text-sm text-muted">No filter parameters required for this report.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          {report.fields.map(renderField)}
        </div>
      )}

      {/* Action buttons — same 4 on every report */}
      <div className="flex flex-wrap gap-2 pt-1">
        {ACTIONS.map(({ label, value }) => (
          <button
            key={value}
            type="button"
            onClick={() => handleAction(value)}
            className="btn btn-primary active:bg-primary-hover"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Folder node ────────────────────────────────────────────────────────── */
function FolderNode({ folder, reports, onSelect, selectedKey }: {
  folder: string; reports: ReportDef[]; onSelect: (r: ReportDef) => void; selectedKey: string | null;
}) {
  const [open, setOpen] = useState(folder === 'Reports');
  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="btn btn-ghost btn-sm w-full"
      >
        {open ? <ChevronDown size={13} className="shrink-0 text-muted" /> : <ChevronRight size={13} className="shrink-0 text-muted" />}
        {open ? <FolderOpen size={15} className="shrink-0 text-warning" /> : <Folder size={15} className="shrink-0 text-warning" />}
        <span className="truncate font-medium">{folder}</span>
      </button>
      {open && reports.map(r => (
        <button
          key={r.key}
          onClick={() => onSelect(r)}
          className={[
            'w-full flex items-center gap-2 pl-9 pr-3 py-1 text-sm rounded-md transition-colors text-left',
            selectedKey === r.key ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-subtle hover:text-heading',
          ].join(' ')}
        >
          <FileText size={13} className="shrink-0" />
          <span className="truncate">{r.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────────────────────── */
export function ReportsPage() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ReportDef | null>(null);

  const filtered = search
    ? [{ label: 'Search Results', reports: REPORTS.filter(r => r.label.toLowerCase().includes(search.toLowerCase())) }]
    : FOLDERS;

  return (
    <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold text-heading">Reports</h1>
      <p className="text-sm text-muted">Choose a report and set its parameters</p>
    </div>
    <div className="card overflow-hidden flex min-h-[600px]">
      {/* Tree sidebar */}
      <div className="w-72 shrink-0 border-r border-line flex flex-col">
        <div className="p-3 border-b border-line">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              className="form-control !h-9 pl-9"
              placeholder="Search reports…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-2 px-1 space-y-1">
          {filtered.map(f => (
            <FolderNode
              key={f.label}
              folder={f.label}
              reports={f.reports}
              onSelect={setSelected}
              selectedKey={selected?.key ?? null}
            />
          ))}
        </div>
      </div>

      {/* Criteria / action panel */}
      <div className="flex-1 overflow-y-auto p-6">
        {selected ? (
          <ReportFilterForm key={selected.key} report={selected} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-muted">
            <FileBarChart size={40} className="text-muted" />
            <p className="text-sm">Select a report from the list to view its parameters.</p>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}
