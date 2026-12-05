import { buildWorkbook, fileStamp } from '../../lib/excel.js';
import { renderOnline, renderPivot, renderPreview } from './analytics.render.js';
import { buildReport, type Params } from './reports.js';

export type ReportOutput =
  | { kind: 'html'; body: string }
  | { kind: 'xlsx'; fileName: string; data: Buffer };

/** Static navigation tree of the built-in reports. */
const TREE_GROUPS: Array<[string, string[]]> = [
  ['DynamicReports', ['BirthdayListReport', 'EmployeeDesignations', 'EmployeeGeneralMaster', 'EmployeeMasterWork', 'NewlyAppointedEmployees', 'TimeSheet', 'VariableDeductions']],
  ['Reports', ['PaySlip', 'SalarySummary', 'EPFReport', 'ETFReport', 'PayeeTaxReport', 'HeadCountReport', 'StaffTurnoverReport', 'EmployeeServiceReport',
    'AbsenteeismReport', 'LeaveBalanceReport', 'LeaveUsageReport', 'OvertimeReport', 'AttendanceRegister', 'LateArrivalsReport', 'EarlyDepartureReport',
    'CostCenterReport', 'GradeWiseSalary', 'DepartmentStrength', 'BankTransferList', 'CashSalaryList', 'LoanStatementReport', 'IncrementReport',
    'ConfirmationReport', 'ContractExpiryReport', 'ProbationExpiryReport']],
];

export const analyticsService = {
  async report(kind: 'dynamic' | 'coded', name: string, action: string, params: Params): Promise<ReportOutput> {
    const r = await buildReport(kind, name, params);
    switch (action.toLowerCase()) {
      case 'raw':
        return {
          kind: 'xlsx',
          fileName: `${r.title.replace(/ /g, '_')}_${fileStamp()}.xlsx`,
          data: await buildWorkbook(r.title, r.headers, r.rows),
        };
      case 'online':
        return { kind: 'html', body: renderOnline(r) };
      case 'pivot':
        return { kind: 'html', body: renderPivot(r) };
      default:
        return { kind: 'html', body: renderPreview(r) };
    }
  },

  tree() {
    let id = 0;
    return TREE_GROUPS.map(([folder, reports]) => ({
      id: ++id,
      name: folder,
      type: 'folder' as const,
      url: null,
      children: reports.map((name) => ({
        id: ++id,
        name,
        type: 'report' as const,
        url: `/api/v1/analytics/${folder === 'DynamicReports' ? 'dynamic' : 'coded'}-reports/preview?ReportName=${name}`,
      })),
    }));
  },
};
