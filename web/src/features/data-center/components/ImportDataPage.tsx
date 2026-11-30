import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Upload, FileDown, CheckCircle, AlertCircle, Info, Loader2, ChevronDown, ChevronRight } from 'lucide-react';
import {
  importTimeLogs, importLeaveBalances,
  importEmployees, importBankAccounts, importDependents, importEmergencyContacts,
  importQualifications, importExperiences, importExpertise, importMemberships,
  importAssets, importMiscActivities, importLeaves, importEmployeeHolidays,
  downloadTemplate, ImportResult,
} from '../api/dataCenterApi';
import { cn } from '@/lib/utils';

interface ImportSection {
  key: string;
  label: string;
  description: string;
  templateEntity: string;
  columns: string[];
  importFn: (file: File) => Promise<ImportResult>;
  notes?: string[];
}

interface ImportGroup {
  key: string;
  label: string;
  sections: ImportSection[];
}

const IMPORT_GROUPS: ImportGroup[] = [
  {
    key: 'employees',
    label: 'Employees',
    sections: [
      {
        key: 'employees',
        label: 'Employees',
        description: 'Import employee master records. Existing staff numbers are skipped.',
        templateEntity: 'employees',
        columns: [
          'StaffNo (number)', 'FullName', 'NameWithInitials', 'CallingTitle (Mr/Mrs/Miss/Dr/Rev/Prof)',
          'CallingName', 'DateOfBirth (yyyy-MM-dd)', 'Gender (Male/Female/Other)',
          'WorkEmail', 'JoinedDate (yyyy-MM-dd)', 'OrgUnitId',
          'EmploymentBasis (Permanent/Contract/Casual)', 'NICNo', 'MobilePhone',
          'BasicSalary', 'EPF (true/false)', 'ETF (true/false)', 'Payee (true/false)',
          'DesignationId', 'GradeId',
        ],
        importFn: importEmployees,
        notes: [
          'StaffNo must be a number (e.g. 1001). Rows with a StaffNo that already exists are skipped.',
          'OrgUnitId must match an existing org unit in the system.',
          'DesignationId and GradeId are optional — leave blank if unknown.',
        ],
      },
      {
        key: 'bank-accounts',
        label: 'Bank Accounts',
        description: 'Import employee bank account details for salary payments.',
        templateEntity: 'bank-accounts',
        columns: ['StaffNo', 'Bank', 'Branch', 'AccountNo', 'AccountType'],
        importFn: importBankAccounts,
        notes: [
          'Rows with the same StaffNo + AccountNo already in the system are skipped.',
          'StaffNo must match an employee already in the system.',
        ],
      },
      {
        key: 'dependents',
        label: 'Dependents',
        description: 'Import employee family dependent information.',
        templateEntity: 'dependents',
        columns: ['StaffNo', 'Name', 'Relationship', 'DateOfBirth (yyyy-MM-dd)', 'Telephone'],
        importFn: importDependents,
        notes: ['StaffNo must match an employee already in the system.'],
      },
      {
        key: 'emergency-contacts',
        label: 'Emergency Contacts',
        description: 'Import employee emergency contact details.',
        templateEntity: 'emergency-contacts',
        columns: ['StaffNo', 'Name', 'Relationship', 'MobileNo', 'HomeTelNo', 'PriorityOrder'],
        importFn: importEmergencyContacts,
        notes: [
          'PriorityOrder determines call sequence; use 1 for the primary contact.',
          'StaffNo must match an employee already in the system.',
        ],
      },
      {
        key: 'qualifications',
        label: 'Qualifications',
        description: 'Import employee academic and professional qualifications.',
        templateEntity: 'qualifications',
        columns: ['StaffNo', 'Type', 'Qualification', 'Year'],
        importFn: importQualifications,
        notes: ['StaffNo must match an employee already in the system. Year is optional.'],
      },
      {
        key: 'experiences',
        label: 'Work Experiences',
        description: 'Import employee previous work experience records.',
        templateEntity: 'experiences',
        columns: ['StaffNo', 'Type', 'Company', 'Designation', 'StartDate (yyyy-MM-dd)', 'EndDate (yyyy-MM-dd)'],
        importFn: importExperiences,
        notes: ['StartDate and EndDate are optional. StaffNo must match an existing employee.'],
      },
      {
        key: 'expertise',
        label: 'Expertise',
        description: 'Import employee domain expertise and skill areas.',
        templateEntity: 'expertise',
        columns: ['StaffNo', 'Domain', 'Area', 'Description'],
        importFn: importExpertise,
        notes: ['Description is optional. StaffNo must match an existing employee.'],
      },
      {
        key: 'memberships',
        label: 'Memberships',
        description: 'Import employee professional body and association memberships.',
        templateEntity: 'memberships',
        columns: ['StaffNo', 'Type', 'Institute', 'Title'],
        importFn: importMemberships,
        notes: ['StaffNo must match an existing employee.'],
      },
      {
        key: 'assets',
        label: 'Assets',
        description: 'Import company assets assigned to employees.',
        templateEntity: 'assets',
        columns: ['StaffNo', 'Type', 'Status', 'IssuedDate (yyyy-MM-dd)', 'ReturnedDate (yyyy-MM-dd)'],
        importFn: importAssets,
        notes: ['IssuedDate and ReturnedDate are optional. StaffNo must match an existing employee.'],
      },
      {
        key: 'misc-activities',
        label: 'Recreational Activities',
        description: 'Import employee recreational activities and hobbies.',
        templateEntity: 'misc-activities',
        columns: ['StaffNo', 'Activity', 'Remarks'],
        importFn: importMiscActivities,
        notes: ['Remarks are optional. StaffNo must match an existing employee.'],
      },
    ],
  },
  {
    key: 'attendance',
    label: 'Attendance',
    sections: [
      {
        key: 'time-logs',
        label: 'Time Logs',
        description: 'Import attendance time logs from biometric devices or manual records.',
        templateEntity: 'time-logs',
        columns: ['EmployeeId', 'LogDateTime (yyyy-MM-dd HH:mm:ss)', 'Direction (In/Out)', 'MachineSerial (optional)'],
        importFn: importTimeLogs,
        notes: [
          'Duplicate entries (same employee + same timestamp) are automatically skipped.',
          'Only employees already in the system will be imported; unknown employee IDs are skipped.',
          'Direction must be either "In" or "Out". Defaults to "In" if blank.',
        ],
      },
      {
        key: 'leaves',
        label: 'Leaves',
        description: 'Import employee leave applications.',
        templateEntity: 'leaves',
        columns: ['StaffNo', 'LeaveTypeCode', 'Date (yyyy-MM-dd)', 'LeaveDays', 'Reason'],
        importFn: importLeaves,
        notes: [
          'LeaveTypeCode must match the Code of a leave type already in the system.',
          'Duplicate entries (same employee, leave type, and date) are automatically skipped.',
        ],
      },
      {
        key: 'employee-holidays',
        label: 'Employee Holidays',
        description: 'Import individual employee-specific holidays.',
        templateEntity: 'employee-holidays',
        columns: ['StaffNo', 'Date (yyyy-MM-dd)', 'Description'],
        importFn: importEmployeeHolidays,
        notes: [
          'Duplicate entries (same employee and date) are automatically skipped.',
          'StaffNo must match an existing employee.',
        ],
      },
      {
        key: 'leave-balances',
        label: 'Leave Balances',
        description: 'Import or update employee leave entitlement balances for a leave period.',
        templateEntity: 'leave-balances',
        columns: ['EmployeeId', 'LeaveTypeId', 'DaysEntitled', 'StartDate (yyyy-MM-dd)', 'EndDate (yyyy-MM-dd)'],
        importFn: importLeaveBalances,
        notes: [
          'If a matching entitlement (same employee, leave type, and start date) already exists, it will be updated.',
          'Both EmployeeId and LeaveTypeId must correspond to records already in the system.',
        ],
      },
    ],
  },
];

const IMPORT_SECTIONS = IMPORT_GROUPS.flatMap(g => g.sections);

interface SectionResult {
  result?: ImportResult;
  error?: string;
}

export function ImportDataPage() {
  const [results, setResults] = useState<Record<string, SectionResult>>({});
  const [activeKey, setActiveKey] = useState<string>(IMPORT_SECTIONS[0].key);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const activeSection = IMPORT_SECTIONS.find(s => s.key === activeKey)!;

  const toggleGroup = (groupKey: string) =>
    setCollapsedGroups(prev => ({ ...prev, [groupKey]: !prev[groupKey] }));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-heading mb-1">Import Data</h2>
        <p className="text-sm text-muted">
          Upload Excel (.xlsx) or CSV files to import data into the system. Download the template first to ensure correct format.
        </p>
      </div>

      <div className="flex gap-5">
        {/* Section list */}
        <div className="w-52 shrink-0 space-y-3">
          {IMPORT_GROUPS.map(group => (
            <div key={group.key}>
              <button
                onClick={() => toggleGroup(group.key)}
                className="w-full flex items-center gap-1.5 px-1 py-1 text-xs font-semibold text-muted uppercase tracking-wider hover:text-body transition-colors"
              >
                {collapsedGroups[group.key]
                  ? <ChevronRight size={11} className="shrink-0" />
                  : <ChevronDown size={11} className="shrink-0" />}
                {group.label}
              </button>
              {!collapsedGroups[group.key] && (
                <div className="space-y-0.5 mt-0.5">
                  {group.sections.map(s => (
                    <button
                      key={s.key}
                      onClick={() => setActiveKey(s.key)}
                      className={cn(
                        'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between gap-2',
                        activeKey === s.key
                          ? 'bg-subtle text-heading font-medium'
                          : 'text-muted hover:text-heading hover:bg-subtle'
                      )}
                    >
                      <span>{s.label}</span>
                      {results[s.key]?.result && (
                        <CheckCircle size={12} className="text-success shrink-0" />
                      )}
                      {results[s.key]?.error && (
                        <AlertCircle size={12} className="text-danger shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Active section */}
        <div className="flex-1 min-w-0">
          <ImportSectionPanel
            key={activeSection.key}
            section={activeSection}
            result={results[activeSection.key]}
            onResult={r => setResults(prev => ({ ...prev, [activeSection.key]: r }))}
          />
        </div>
      </div>
    </div>
  );
}

function TemplateButton({ entity }: { entity: string }) {
  const { mutate, isPending } = useMutation({ mutationFn: () => downloadTemplate(entity) });
  return (
    <button
      onClick={() => mutate()}
      disabled={isPending}
      className="btn btn-secondary btn-sm"
    >
      {isPending ? <Loader2 size={13} className="animate-spin" /> : <FileDown size={13} />}
      Download Template
    </button>
  );
}

function ImportSectionPanel({
  section, result, onResult,
}: {
  section: ImportSection;
  result?: SectionResult;
  onResult: (r: SectionResult) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const mutation = useMutation({
    mutationFn: (file: File) => section.importFn(file),
    onSuccess: (data) => onResult({ result: data }),
    onError: (err: any) => onResult({ error: err?.response?.data?.message ?? 'Import failed. Please check the file format.' }),
  });

  const handleFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext ?? '')) {
      onResult({ error: 'Only .xlsx, .xls, or .csv files are accepted.' });
      return;
    }
    setSelectedFile(file);
    onResult({});
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-heading mb-1">{section.label}</h3>
        <p className="text-sm text-muted">{section.description}</p>
      </div>

      {/* Template + columns */}
      <div className="bg-subtle border border-line-strong rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-body uppercase tracking-wider">Required Columns</span>
          <TemplateButton entity={section.templateEntity} />
        </div>
        <ol className="space-y-1">
          {section.columns.map((col, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-body">
              <span className="text-muted text-xs mt-0.5 w-4 shrink-0">{i + 1}.</span>
              <span>{col}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Notes */}
      {section.notes && section.notes.length > 0 && (
        <div className="bg-primary-soft border border-primary/30 rounded-lg p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-primary text-xs font-medium">
            <Info size={13} /> Notes
          </div>
          {section.notes.map((note, i) => (
            <p key={i} className="text-xs text-muted">{note}</p>
          ))}
        </div>
      )}

      {/* Drop zone */}
      <div
        className={cn(
          'border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer',
          dragOver
            ? 'border-primary bg-primary-soft'
            : selectedFile
              ? 'border-success/30 bg-success-soft'
              : 'border-line-strong hover:border-line-strong bg-subtle'
        )}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <Upload size={28} className={cn('mx-auto mb-3', selectedFile ? 'text-success' : 'text-muted')} />
        {selectedFile ? (
          <div className="space-y-1">
            <p className="text-sm font-medium text-success">{selectedFile.name}</p>
            <p className="text-xs text-muted">{(selectedFile.size / 1024).toFixed(1)} KB — click to change</p>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-sm text-body">Drag & drop your file here, or <span className="text-primary">browse</span></p>
            <p className="text-xs text-muted">Supports .xlsx, .xls, .csv — max 20 MB</p>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
        />
      </div>

      {/* Result */}
      {result?.result && (
        <div className="flex items-start gap-3 bg-success-soft border border-success/30 rounded-lg p-4">
          <CheckCircle size={18} className="text-success mt-0.5 shrink-0" />
          <div className="text-sm space-y-0.5">
            <p className="text-success font-medium">Import completed successfully</p>
            <p className="text-muted">
              Imported: <span className="text-heading font-medium">{result.result.imported}</span>
              {result.result.updated !== undefined && (
                <> &nbsp;·&nbsp; Updated: <span className="text-heading font-medium">{result.result.updated}</span></>
              )}
              &nbsp;·&nbsp; Skipped: <span className="text-heading font-medium">{result.result.skipped}</span>
              &nbsp;·&nbsp; Total rows: <span className="text-heading font-medium">{result.result.total}</span>
            </p>
          </div>
        </div>
      )}
      {result?.error && (
        <div className="flex items-start gap-3 bg-danger-soft border border-danger/30 rounded-lg p-4">
          <AlertCircle size={18} className="text-danger mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="text-danger font-medium">Import failed</p>
            <p className="text-muted mt-0.5">{result.error}</p>
          </div>
        </div>
      )}

      {/* Submit */}
      <div className="flex justify-end">
        <button
          onClick={() => selectedFile && mutation.mutate(selectedFile)}
          disabled={!selectedFile || mutation.isPending}
          className="btn btn-primary"
        >
          <Upload size={15} />
          {mutation.isPending ? 'Importing…' : 'Import'}
        </button>
      </div>
    </div>
  );
}
