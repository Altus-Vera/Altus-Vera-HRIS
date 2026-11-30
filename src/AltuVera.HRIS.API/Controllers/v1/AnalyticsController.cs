using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Enums;
using ClosedXML.Excel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.API.Controllers.v1;

[Authorize]
[ApiController]
[Route("api/v1/analytics")]
public sealed class AnalyticsController(IApplicationDbContext db) : ControllerBase
{
    private sealed record ReportResult(string Title, string[] Headers, List<object?[]> Rows);

    // ── Endpoints ─────────────────────────────────────────────────────────────

    [HttpGet("dynamic-reports/preview")]
    public async Task<IActionResult> DynamicReportPreview(
        [FromQuery] string reportName,
        [FromQuery] string action = "Preview",
        CancellationToken ct = default)
    {
        var result = await BuildDynamicReportAsync(reportName, Request.Query, ct);
        return RenderAction(result, action);
    }

    [HttpGet("coded-reports/preview")]
    public async Task<IActionResult> CodedReportPreview(
        [FromQuery] string reportName,
        [FromQuery] string action = "Preview",
        CancellationToken ct = default)
    {
        var result = await BuildCodedReportAsync(reportName, Request.Query, ct);
        return RenderAction(result, action);
    }

    // ── Dynamic report dispatcher ─────────────────────────────────────────────

    private Task<ReportResult> BuildDynamicReportAsync(string name, IQueryCollection q, CancellationToken ct) =>
        name switch
        {
            "BirthdayListReport"      => BirthdayListAsync(q, ct),
            "EmployeeDesignations"    => EmployeeDesignationsAsync(ct),
            "EmployeeGeneralMaster"   => EmployeeGeneralMasterAsync(q, ct),
            "EmployeeMasterWork"      => EmployeeMasterWorkAsync(q, ct),
            "NewlyAppointedEmployees" => NewlyAppointedEmployeesAsync(ct),
            "TimeSheet"               => TimeSheetAsync(q, ct),
            "VariableDeductions"      => VariableDeductionsAsync(ct),
            _                         => Task.FromResult(EmptyReport(name))
        };

    // ── Coded report dispatcher ───────────────────────────────────────────────

    private Task<ReportResult> BuildCodedReportAsync(string name, IQueryCollection q, CancellationToken ct) =>
        name switch
        {
            "PaySlip"               => PaySlipAsync(q, ct),
            "SalarySummary"         => SalarySummaryAsync(q, ct),
            "EPFReport"             => EPFReportAsync(q, ct),
            "ETFReport"             => ETFReportAsync(q, ct),
            "PayeeTaxReport"        => PayeeTaxReportAsync(q, ct),
            "HeadCountReport"       => HeadCountAsync(ct),
            "StaffTurnoverReport"   => StaffTurnoverAsync(q, ct),
            "EmployeeServiceReport" => EmployeeServiceAsync(ct),
            "AbsenteeismReport"     => AbsenteeismAsync(q, ct),
            "LeaveBalanceReport"    => LeaveBalanceAsync(q, ct),
            "LeaveUsageReport"      => LeaveUsageAsync(q, ct),
            "OvertimeReport"        => OvertimeReportAsync(q, ct),
            "AttendanceRegister"    => AttendanceRegisterAsync(q, ct),
            "LateArrivalsReport"    => LateArrivalsAsync(q, ct),
            "EarlyDepartureReport"  => EarlyDepartureAsync(q, ct),
            "CostCenterReport"      => CostCenterReportAsync(q, ct),
            "GradeWiseSalary"       => GradeWiseSalaryAsync(ct),
            "DepartmentStrength"    => DepartmentStrengthAsync(ct),
            "BankTransferList"      => BankTransferListAsync(q, ct),
            "CashSalaryList"        => CashSalaryListAsync(q, ct),
            "LoanStatementReport"   => Task.FromResult(EmptyReport("Loan Statement Report")),
            "IncrementReport"       => IncrementReportAsync(q, ct),
            "ConfirmationReport"    => ConfirmationReportAsync(q, ct),
            "ContractExpiryReport"  => ContractExpiryAsync(q, ct),
            "ProbationExpiryReport" => ProbationExpiryAsync(q, ct),
            _                       => Task.FromResult(EmptyReport(name))
        };

    // ── Dynamic report implementations ───────────────────────────────────────

    private async Task<ReportResult> BirthdayListAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;

        var data = await db.Employees.AsNoTracking()
            .Where(e => e.IsActive && (!month.HasValue || e.DateOfBirth.Month == month.Value))
            .OrderBy(e => e.DateOfBirth.Month).ThenBy(e => e.DateOfBirth.Day)
            .Select(e => new { e.StaffNo, e.NameWithInitials, e.DateOfBirth })
            .ToListAsync(ct);

        return new ReportResult(
            "Birthday List",
            ["Staff No", "Name with Initials", "Date of Birth"],
            data.Select(r => new object?[] { r.StaffNo, r.NameWithInitials, r.DateOfBirth.ToString("dd MMMM") }).ToList());
    }

    private async Task<ReportResult> EmployeeDesignationsAsync(CancellationToken ct)
    {
        var data = await (
            from e in db.Employees.AsNoTracking()
            join d in db.Designations.AsNoTracking() on e.DesignationId equals d.Id into dj
            from d in dj.DefaultIfEmpty()
            join o in db.OrgUnits.AsNoTracking() on e.OrgUnitId equals o.Id into oj
            from o in oj.DefaultIfEmpty()
            where e.IsActive
            orderby e.StaffNo
            select new { e.StaffNo, e.NameWithInitials, Designation = d != null ? d.Title : "", OrgUnit = o != null ? o.Name : "" }
        ).ToListAsync(ct);

        return new ReportResult(
            "Employee Designations",
            ["Staff No", "Name", "Org Unit", "Designation"],
            data.Select(r => new object?[] { r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Designation }).ToList());
    }

    private async Task<ReportResult> EmployeeGeneralMasterAsync(IQueryCollection q, CancellationToken ct)
    {
        int? orgUnitId = int.TryParse(q["OrgUnitId"].FirstOrDefault(), out var o) ? o : null;

        var data = await (
            from e in db.Employees.AsNoTracking()
            join d in db.Designations.AsNoTracking() on e.DesignationId equals d.Id into dj
            from d in dj.DefaultIfEmpty()
            join ou in db.OrgUnits.AsNoTracking() on e.OrgUnitId equals ou.Id into ouj
            from ou in ouj.DefaultIfEmpty()
            join dep in db.Departments.AsNoTracking() on e.DepartmentId equals dep.Id into depj
            from dep in depj.DefaultIfEmpty()
            where e.IsActive && (!orgUnitId.HasValue || e.OrgUnitId == orgUnitId.Value)
            orderby e.StaffNo
            select new
            {
                e.StaffNo, e.NameWithInitials, e.NICNo, e.WorkEmail,
                OrgUnit     = ou  != null ? ou.Name  : "",
                Department  = dep != null ? dep.Name : "",
                Designation = d   != null ? d.Title  : "",
                e.JoinedDate, e.Gender, e.MobilePhone
            }
        ).ToListAsync(ct);

        return new ReportResult(
            "Employee General Master",
            ["Staff No", "Name", "NIC No", "Org Unit", "Department", "Designation", "Joined Date", "Gender", "Mobile"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.NICNo ?? "", r.OrgUnit, r.Department,
                r.Designation, r.JoinedDate.ToString("dd/MM/yyyy"), r.Gender.ToString(), r.MobilePhone ?? ""
            }).ToList());
    }

    private async Task<ReportResult> EmployeeMasterWorkAsync(IQueryCollection q, CancellationToken ct)
    {
        int? orgUnitId    = int.TryParse(q["OrgUnitId"].FirstOrDefault(),    out var o) ? o : null;
        int? departmentId = int.TryParse(q["DepartmentId"].FirstOrDefault(), out var d) ? d : null;

        var data = await (
            from e in db.Employees.AsNoTracking()
            join d2 in db.Designations.AsNoTracking() on e.DesignationId equals d2.Id into dj
            from d2 in dj.DefaultIfEmpty()
            join ou in db.OrgUnits.AsNoTracking() on e.OrgUnitId equals ou.Id into ouj
            from ou in ouj.DefaultIfEmpty()
            join dep in db.Departments.AsNoTracking() on e.DepartmentId equals dep.Id into depj
            from dep in depj.DefaultIfEmpty()
            where e.IsActive
                && (!orgUnitId.HasValue    || e.OrgUnitId    == orgUnitId.Value)
                && (!departmentId.HasValue || e.DepartmentId == departmentId.Value)
            orderby e.StaffNo
            select new
            {
                e.StaffNo, e.NameWithInitials,
                OrgUnit     = ou  != null ? ou.Name  : "",
                Department  = dep != null ? dep.Name : "",
                Designation = d2  != null ? d2.Title : "",
                e.Basis, e.Status, e.JoinedDate, e.EPF, e.ETF
            }
        ).ToListAsync(ct);

        return new ReportResult(
            "Employee Master (Work)",
            ["Staff No", "Name", "Org Unit", "Department", "Designation", "Basis", "Status", "Joined Date", "EPF", "ETF"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Department, r.Designation,
                r.Basis.ToString(), r.Status.ToString(), r.JoinedDate.ToString("dd/MM/yyyy"),
                r.EPF ? "Yes" : "No", r.ETF ? "Yes" : "No"
            }).ToList());
    }

    private async Task<ReportResult> NewlyAppointedEmployeesAsync(CancellationToken ct)
    {
        var cutoff = DateOnly.FromDateTime(DateTime.Today.AddMonths(-3));

        var data = await (
            from e in db.Employees.AsNoTracking()
            join d in db.Designations.AsNoTracking() on e.DesignationId equals d.Id into dj
            from d in dj.DefaultIfEmpty()
            join ou in db.OrgUnits.AsNoTracking() on e.OrgUnitId equals ou.Id into ouj
            from ou in ouj.DefaultIfEmpty()
            where e.IsActive && e.JoinedDate >= cutoff
            orderby e.JoinedDate descending
            select new
            {
                e.StaffNo, e.NameWithInitials,
                OrgUnit     = ou != null ? ou.Name  : "",
                Designation = d  != null ? d.Title  : "",
                e.JoinedDate, e.Basis
            }
        ).ToListAsync(ct);

        return new ReportResult(
            "Newly Appointed Employees",
            ["Staff No", "Name", "Org Unit", "Designation", "Joined Date", "Basis"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Designation,
                r.JoinedDate.ToString("dd/MM/yyyy"), r.Basis.ToString()
            }).ToList());
    }

    private async Task<ReportResult> TimeSheetAsync(IQueryCollection q, CancellationToken ct)
    {
        int? employeeId = int.TryParse(q["EmployeeId"].FirstOrDefault(), out var e) ? e : null;
        int? month      = int.TryParse(q["Month"].FirstOrDefault(),      out var m) ? m : null;
        int year        = DateTime.Today.Year;

        var logs = await (
            from tl in db.TimeLogs.AsNoTracking()
            join emp in db.Employees.AsNoTracking() on tl.EmployeeId equals emp.Id
            where !tl.IsIgnored
                && (!employeeId.HasValue || tl.EmployeeId == employeeId.Value)
                && (!month.HasValue || tl.LogDateTime.Month == month.Value)
                && tl.LogDateTime.Year == year
            orderby emp.StaffNo, tl.LogDateTime
            select new { emp.StaffNo, emp.NameWithInitials, tl.LogDateTime, tl.Direction }
        ).ToListAsync(ct);

        // Group by employee + date to get daily In/Out
        var rows = logs
            .GroupBy(x => new { x.StaffNo, x.NameWithInitials, Date = x.LogDateTime.Date })
            .Select(g => new object?[] {
                g.Key.StaffNo,
                g.Key.NameWithInitials,
                g.Key.Date.ToString("dd/MM/yyyy"),
                g.Where(x => x.Direction == "In").MinBy(x => x.LogDateTime)?.LogDateTime.ToString("HH:mm") ?? "-",
                g.Where(x => x.Direction == "Out").MaxBy(x => x.LogDateTime)?.LogDateTime.ToString("HH:mm") ?? "-"
            })
            .OrderBy(r => r[0]).ThenBy(r => r[2])
            .ToList();

        return new ReportResult(
            "Time Sheet",
            ["Staff No", "Name", "Date", "In Time", "Out Time"],
            rows);
    }

    private async Task<ReportResult> VariableDeductionsAsync(CancellationToken ct)
    {
        var data = await db.Employees.AsNoTracking()
            .Where(e => e.IsActive)
            .OrderBy(e => e.StaffNo)
            .Select(e => new { e.StaffNo, e.NameWithInitials, e.EPF, e.ETF, e.Payee, e.BasicSalary })
            .ToListAsync(ct);

        return new ReportResult(
            "Variable Deductions",
            ["Staff No", "Name", "Basic Salary", "EPF", "ETF", "PAYE"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.BasicSalary.ToString("N2"),
                r.EPF ? "Yes" : "No", r.ETF ? "Yes" : "No", r.Payee ? "Yes" : "No"
            }).ToList());
    }

    // ── Coded report implementations ──────────────────────────────────────────

    private async Task<ReportResult> HeadCountAsync(CancellationToken ct)
    {
        var data = await (
            from ou in db.OrgUnits.AsNoTracking()
            join e in db.Employees.AsNoTracking().Where(x => x.IsActive) on ou.Id equals e.OrgUnitId into ej
            orderby ou.Name
            select new { ou.Name, Count = ej.Count() }
        ).ToListAsync(ct);

        return new ReportResult(
            "Head Count Report",
            ["Org Unit", "Head Count"],
            data.Select(r => new object?[] { r.Name, r.Count }).ToList());
    }

    private async Task<ReportResult> EmployeeServiceAsync(CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        var data = await (
            from e in db.Employees.AsNoTracking()
            join d in db.Designations.AsNoTracking() on e.DesignationId equals d.Id into dj
            from d in dj.DefaultIfEmpty()
            where e.IsActive
            orderby e.JoinedDate
            select new { e.StaffNo, e.NameWithInitials, Designation = d != null ? d.Title : "", e.JoinedDate }
        ).ToListAsync(ct);

        return new ReportResult(
            "Employee Service Report",
            ["Staff No", "Name", "Designation", "Joined Date", "Years of Service"],
            data.Select(r =>
            {
                var years = (today.ToDateTime(TimeOnly.MinValue) - r.JoinedDate.ToDateTime(TimeOnly.MinValue)).TotalDays / 365.25;
                return new object?[] { r.StaffNo, r.NameWithInitials, r.Designation, r.JoinedDate.ToString("dd/MM/yyyy"), $"{years:F1}" };
            }).ToList());
    }

    private async Task<ReportResult> StaffTurnoverAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await db.Employees.AsNoTracking()
            .Where(e => e.IsResigned && e.ResignedDate.HasValue
                && e.ResignedDate.Value.Year  == year
                && (!month.HasValue || e.ResignedDate.Value.Month == month.Value))
            .OrderBy(e => e.ResignedDate)
            .Select(e => new { e.StaffNo, e.NameWithInitials, e.JoinedDate, e.ResignedDate })
            .ToListAsync(ct);

        return new ReportResult(
            "Staff Turnover Report",
            ["Staff No", "Name", "Joined Date", "Resigned Date"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials,
                r.JoinedDate.ToString("dd/MM/yyyy"),
                r.ResignedDate?.ToString("dd/MM/yyyy") ?? ""
            }).ToList());
    }

    private async Task<ReportResult> LeaveBalanceAsync(IQueryCollection q, CancellationToken ct)
    {
        int year = int.TryParse(q["year"].FirstOrDefault(), out var y) ? y : DateTime.Today.Year;
        var yearStart = new DateOnly(year, 1, 1);
        var yearEnd   = new DateOnly(year, 12, 31);

        var entitlements = await (
            from le in db.LeaveEntitlements.AsNoTracking()
            join e in db.Employees.AsNoTracking() on le.EmployeeId equals e.Id
            join lt in db.LeaveTypes.AsNoTracking() on le.LeaveTypeId equals lt.Id
            where le.StartDate <= yearEnd && le.EndDate >= yearStart && e.IsActive
            select new { e.StaffNo, e.NameWithInitials, lt.Name, le.DaysEntitled, le.EmployeeId, le.LeaveTypeId }
        ).ToListAsync(ct);

        var usedData = await db.Leaves.AsNoTracking()
            .Where(l => l.Date.Year == year && l.Status == Domain.Enums.LeaveStatus.Approved)
            .GroupBy(l => new { l.EmployeeId, l.LeaveTypeId })
            .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Used = g.Sum(x => x.LeaveDays) })
            .ToListAsync(ct);

        var usedLookup = usedData.ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Used);

        return new ReportResult(
            "Leave Balance Report",
            ["Staff No", "Name", "Leave Type", "Entitlement", "Used", "Balance"],
            entitlements.Select(r =>
            {
                var used = usedLookup.TryGetValue((r.EmployeeId, r.LeaveTypeId), out var u) ? u : 0;
                return new object?[] { r.StaffNo, r.NameWithInitials, r.Name, r.DaysEntitled, used, r.DaysEntitled - used };
            }).OrderBy(r => r[0]).ThenBy(r => r[2]).ToList());
    }

    private async Task<ReportResult> LeaveUsageAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from lv in db.Leaves.AsNoTracking()
            join e in db.Employees.AsNoTracking() on lv.EmployeeId equals e.Id
            join lt in db.LeaveTypes.AsNoTracking() on lv.LeaveTypeId equals lt.Id
            where lv.Date.Year == year && (!month.HasValue || lv.Date.Month == month.Value)
            orderby e.StaffNo, lv.Date
            select new { e.StaffNo, e.NameWithInitials, lt.Name, lv.Date, lv.LeaveDays, lv.Status }
        ).ToListAsync(ct);

        return new ReportResult(
            "Leave Usage Report",
            ["Staff No", "Name", "Leave Type", "Date", "Days", "Status"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.Name,
                r.Date.ToString("dd/MM/yyyy"), r.LeaveDays, r.Status.ToString()
            }).ToList());
    }

    private async Task<ReportResult> AttendanceRegisterAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var logs = await (
            from tl in db.TimeLogs.AsNoTracking()
            join e in db.Employees.AsNoTracking() on tl.EmployeeId equals e.Id
            where !tl.IsIgnored && tl.LogDateTime.Year == year
                && (!month.HasValue || tl.LogDateTime.Month == month.Value)
            orderby e.StaffNo, tl.LogDateTime
            select new { e.StaffNo, e.NameWithInitials, tl.LogDateTime, tl.Direction }
        ).ToListAsync(ct);

        var rows = logs
            .GroupBy(x => new { x.StaffNo, x.NameWithInitials, Date = x.LogDateTime.Date })
            .Select(g =>
            {
                var inTime  = g.Where(x => x.Direction == "In" ).MinBy(x => x.LogDateTime)?.LogDateTime;
                var outTime = g.Where(x => x.Direction == "Out").MaxBy(x => x.LogDateTime)?.LogDateTime;
                var worked  = inTime.HasValue && outTime.HasValue
                    ? $"{(int)(outTime.Value - inTime.Value).TotalHours}h {(int)(outTime.Value - inTime.Value).Minutes}m"
                    : "-";
                return new object?[] {
                    g.Key.StaffNo, g.Key.NameWithInitials, g.Key.Date.ToString("dd/MM/yyyy"),
                    inTime?.ToString("HH:mm") ?? "-", outTime?.ToString("HH:mm") ?? "-", worked
                };
            })
            .OrderBy(r => r[0]).ThenBy(r => r[2])
            .ToList();

        return new ReportResult(
            "Attendance Register",
            ["Staff No", "Name", "Date", "In Time", "Out Time", "Worked Hours"],
            rows);
    }

    private async Task<ReportResult> LateArrivalsAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        // Late = In punch after 09:15
        var data = await (
            from tl in db.TimeLogs.AsNoTracking()
            join e in db.Employees.AsNoTracking() on tl.EmployeeId equals e.Id
            where !tl.IsIgnored && tl.Direction == "In"
                && tl.LogDateTime.Year == year
                && (!month.HasValue || tl.LogDateTime.Month == month.Value)
                && (tl.LogDateTime.Hour > 9 || (tl.LogDateTime.Hour == 9 && tl.LogDateTime.Minute >= 15))
            orderby e.StaffNo, tl.LogDateTime
            select new { e.StaffNo, e.NameWithInitials, tl.LogDateTime }
        ).ToListAsync(ct);

        return new ReportResult(
            "Late Arrivals Report",
            ["Staff No", "Name", "Date", "In Time"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials,
                r.LogDateTime.ToString("dd/MM/yyyy"), r.LogDateTime.ToString("HH:mm")
            }).ToList());
    }

    private async Task<ReportResult> EarlyDepartureAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        // Early departure = Out punch before 17:00
        var data = await (
            from tl in db.TimeLogs.AsNoTracking()
            join e in db.Employees.AsNoTracking() on tl.EmployeeId equals e.Id
            where !tl.IsIgnored && tl.Direction == "Out"
                && tl.LogDateTime.Year == year
                && (!month.HasValue || tl.LogDateTime.Month == month.Value)
                && tl.LogDateTime.Hour < 17
            orderby e.StaffNo, tl.LogDateTime
            select new { e.StaffNo, e.NameWithInitials, tl.LogDateTime }
        ).ToListAsync(ct);

        return new ReportResult(
            "Early Departure Report",
            ["Staff No", "Name", "Date", "Out Time"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials,
                r.LogDateTime.ToString("dd/MM/yyyy"), r.LogDateTime.ToString("HH:mm")
            }).ToList());
    }

    private async Task<ReportResult> AbsenteeismAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        // Absenteeism from Leave records (approved absent-type leaves)
        var data = await (
            from lv in db.Leaves.AsNoTracking()
            join e in db.Employees.AsNoTracking() on lv.EmployeeId equals e.Id
            join lt in db.LeaveTypes.AsNoTracking() on lv.LeaveTypeId equals lt.Id
            where lv.Date.Year == year
                && (!month.HasValue || lv.Date.Month == month.Value)
                && lv.Status == Domain.Enums.LeaveStatus.Approved
            orderby e.StaffNo, lv.Date
            select new { e.StaffNo, e.NameWithInitials, lt.Name, lv.Date, lv.LeaveDays }
        ).ToListAsync(ct);

        return new ReportResult(
            "Absenteeism Report",
            ["Staff No", "Name", "Leave Type", "Date", "Days"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.Name,
                r.Date.ToString("dd/MM/yyyy"), r.LeaveDays
            }).ToList());
    }

    private async Task<ReportResult> OvertimeReportAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;
        const double standardHours = 8.5;

        var logs = await (
            from tl in db.TimeLogs.AsNoTracking()
            join e in db.Employees.AsNoTracking() on tl.EmployeeId equals e.Id
            where !tl.IsIgnored && tl.LogDateTime.Year == year
                && (!month.HasValue || tl.LogDateTime.Month == month.Value)
            orderby e.StaffNo, tl.LogDateTime
            select new { e.StaffNo, e.NameWithInitials, tl.LogDateTime, tl.Direction }
        ).ToListAsync(ct);

        var rows = logs
            .GroupBy(x => new { x.StaffNo, x.NameWithInitials, Date = x.LogDateTime.Date })
            .Select(g =>
            {
                var inTime  = g.Where(x => x.Direction == "In" ).MinBy(x => x.LogDateTime)?.LogDateTime;
                var outTime = g.Where(x => x.Direction == "Out").MaxBy(x => x.LogDateTime)?.LogDateTime;
                if (!inTime.HasValue || !outTime.HasValue) return null;
                var worked  = (outTime.Value - inTime.Value).TotalHours;
                var ot      = worked - standardHours;
                if (ot <= 0) return null;
                var otH = (int)ot;
                var otM = (int)((ot - otH) * 60);
                return new object?[] { g.Key.StaffNo, g.Key.NameWithInitials, g.Key.Date.ToString("dd/MM/yyyy"), $"{otH}h {otM}m" };
            })
            .Where(r => r is not null)
            .ToList();

        return new ReportResult(
            "Overtime Report",
            ["Staff No", "Name", "Date", "OT Hours"],
            rows!);
    }

    private async Task<ReportResult> DepartmentStrengthAsync(CancellationToken ct)
    {
        var data = await (
            from dep in db.Departments.AsNoTracking()
            join e in db.Employees.AsNoTracking().Where(x => x.IsActive) on dep.Id equals e.DepartmentId into ej
            orderby dep.Name
            select new { dep.Name, Count = ej.Count() }
        ).ToListAsync(ct);

        return new ReportResult(
            "Department Strength",
            ["Department", "Head Count"],
            data.Select(r => new object?[] { r.Name, r.Count }).ToList());
    }

    private async Task<ReportResult> GradeWiseSalaryAsync(CancellationToken ct)
    {
        var data = await (
            from e in db.Employees.AsNoTracking()
            join g in db.Grades.AsNoTracking() on e.GradeId equals g.Id into gj
            from g in gj.DefaultIfEmpty()
            where e.IsActive
            group e by g != null ? g.Name : "Ungraded" into grp
            orderby grp.Key
            select new { Grade = grp.Key, Count = grp.Count(), TotalBasic = grp.Sum(x => x.BasicSalary) }
        ).ToListAsync(ct);

        return new ReportResult(
            "Grade Wise Salary",
            ["Grade", "Head Count", "Total Basic Salary"],
            data.Select(r => new object?[] { r.Grade, r.Count, r.TotalBasic.ToString("N2") }).ToList());
    }

    private async Task<ReportResult> CostCenterReportAsync(IQueryCollection q, CancellationToken ct)
    {
        int? orgUnitId = int.TryParse(q["OrgUnitId"].FirstOrDefault(), out var o) ? o : null;

        var data = await (
            from e in db.Employees.AsNoTracking()
            join cc in db.CostCenters.AsNoTracking() on e.CostCenterId equals cc.Id into ccj
            from cc in ccj.DefaultIfEmpty()
            join ou in db.OrgUnits.AsNoTracking() on e.OrgUnitId equals ou.Id into ouj
            from ou in ouj.DefaultIfEmpty()
            where e.IsActive && (!orgUnitId.HasValue || e.OrgUnitId == orgUnitId.Value)
            orderby e.StaffNo
            select new { e.StaffNo, e.NameWithInitials, OrgUnit = ou != null ? ou.Name : "", CostCenter = cc != null ? cc.Name : "", e.BasicSalary }
        ).ToListAsync(ct);

        return new ReportResult(
            "Cost Center Report",
            ["Staff No", "Name", "Org Unit", "Cost Center", "Basic Salary"],
            data.Select(r => new object?[] { r.StaffNo, r.NameWithInitials, r.OrgUnit, r.CostCenter, r.BasicSalary.ToString("N2") }).ToList());
    }

    private async Task<ReportResult> ConfirmationReportAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from e in db.Employees.AsNoTracking()
            join d in db.Designations.AsNoTracking() on e.DesignationId equals d.Id into dj
            from d in dj.DefaultIfEmpty()
            where e.ProbationConfirmedDate.HasValue
                && e.ProbationConfirmedDate.Value.Year == year
                && (!month.HasValue || e.ProbationConfirmedDate.Value.Month == month.Value)
            orderby e.ProbationConfirmedDate
            select new { e.StaffNo, e.NameWithInitials, Designation = d != null ? d.Title : "", e.JoinedDate, e.ProbationConfirmedDate }
        ).ToListAsync(ct);

        return new ReportResult(
            "Confirmation Report",
            ["Staff No", "Name", "Designation", "Joined Date", "Confirmed Date"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.Designation,
                r.JoinedDate.ToString("dd/MM/yyyy"),
                r.ProbationConfirmedDate?.ToString("dd/MM/yyyy") ?? ""
            }).ToList());
    }

    private async Task<ReportResult> ContractExpiryAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from e in db.Employees.AsNoTracking()
            join d in db.Designations.AsNoTracking() on e.DesignationId equals d.Id into dj
            from d in dj.DefaultIfEmpty()
            where e.ContractExpDate.HasValue
                && e.ContractExpDate.Value.Year == year
                && (!month.HasValue || e.ContractExpDate.Value.Month == month.Value)
                && e.IsActive
            orderby e.ContractExpDate
            select new { e.StaffNo, e.NameWithInitials, Designation = d != null ? d.Title : "", e.JoinedDate, e.ContractExpDate }
        ).ToListAsync(ct);

        return new ReportResult(
            "Contract Expiry Report",
            ["Staff No", "Name", "Designation", "Joined Date", "Contract Expiry"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.Designation,
                r.JoinedDate.ToString("dd/MM/yyyy"),
                r.ContractExpDate?.ToString("dd/MM/yyyy") ?? ""
            }).ToList());
    }

    private async Task<ReportResult> ProbationExpiryAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from e in db.Employees.AsNoTracking()
            join d in db.Designations.AsNoTracking() on e.DesignationId equals d.Id into dj
            from d in dj.DefaultIfEmpty()
            where e.ProbationExpDate.HasValue
                && e.ProbationExpDate.Value.Year == year
                && (!month.HasValue || e.ProbationExpDate.Value.Month == month.Value)
                && e.IsActive
            orderby e.ProbationExpDate
            select new { e.StaffNo, e.NameWithInitials, Designation = d != null ? d.Title : "", e.JoinedDate, e.ProbationExpDate }
        ).ToListAsync(ct);

        return new ReportResult(
            "Probation Expiry Report",
            ["Staff No", "Name", "Designation", "Joined Date", "Probation Expiry"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.Designation,
                r.JoinedDate.ToString("dd/MM/yyyy"),
                r.ProbationExpDate?.ToString("dd/MM/yyyy") ?? ""
            }).ToList());
    }

    private async Task<ReportResult> IncrementReportAsync(IQueryCollection q, CancellationToken ct)
    {
        int? orgUnitId = int.TryParse(q["OrgUnitId"].FirstOrDefault(), out var o) ? o : null;

        var data = await (
            from e in db.Employees.AsNoTracking()
            join d in db.Designations.AsNoTracking() on e.DesignationId equals d.Id into dj
            from d in dj.DefaultIfEmpty()
            join ou in db.OrgUnits.AsNoTracking() on e.OrgUnitId equals ou.Id into ouj
            from ou in ouj.DefaultIfEmpty()
            where e.IsActive && (!orgUnitId.HasValue || e.OrgUnitId == orgUnitId.Value)
            orderby e.StaffNo
            select new { e.StaffNo, e.NameWithInitials, OrgUnit = ou != null ? ou.Name : "", Designation = d != null ? d.Title : "", e.BasicSalary }
        ).ToListAsync(ct);

        return new ReportResult(
            "Increment Report",
            ["Staff No", "Name", "Org Unit", "Designation", "Basic Salary"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Designation, r.BasicSalary.ToString("N2")
            }).ToList());
    }

    // ── Payroll-dependent reports ─────────────────────────────────────────────

    private async Task<ReportResult> PaySlipAsync(IQueryCollection q, CancellationToken ct)
    {
        int? employeeId = int.TryParse(q["EmployeeId"].FirstOrDefault(), out var e) ? e : null;
        int? month      = int.TryParse(q["month"].FirstOrDefault(),      out var m) ? m : null;
        int year        = int.TryParse(q["year"].FirstOrDefault(),       out var y) ? y : DateTime.Today.Year;

        var data = await (
            from pe in db.PayrollEntries.AsNoTracking()
            join pb in db.PayrollBatches.AsNoTracking() on pe.PayrollBatchId equals pb.Id
            join emp in db.Employees.AsNoTracking() on pe.EmployeeId equals emp.Id
            where pb.Year == year
                && (!month.HasValue || pb.Month == month.Value)
                && (!employeeId.HasValue || pe.EmployeeId == employeeId.Value)
            orderby emp.StaffNo
            select new { emp.StaffNo, emp.NameWithInitials, pb.Month, pe.GrossSalary, pe.TotalDeductions, pe.NetSalary }
        ).ToListAsync(ct);

        return new ReportResult(
            "Pay Slip",
            ["Staff No", "Name", "Month", "Gross Salary", "Total Deductions", "Net Salary"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials,
                System.Globalization.CultureInfo.CurrentCulture.DateTimeFormat.GetMonthName(r.Month),
                r.GrossSalary.ToString("N2"), r.TotalDeductions.ToString("N2"), r.NetSalary.ToString("N2")
            }).ToList());
    }

    private async Task<ReportResult> SalarySummaryAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from pb in db.PayrollBatches.AsNoTracking()
            join pe in db.PayrollEntries.AsNoTracking() on pb.Id equals pe.PayrollBatchId
            join emp in db.Employees.AsNoTracking() on pe.EmployeeId equals emp.Id
            join ou in db.OrgUnits.AsNoTracking() on emp.OrgUnitId equals ou.Id into ouj
            from ou in ouj.DefaultIfEmpty()
            where pb.Year == year && (!month.HasValue || pb.Month == month.Value)
            orderby emp.StaffNo
            select new { emp.StaffNo, emp.NameWithInitials, OrgUnit = ou != null ? ou.Name : "", pe.GrossSalary, pe.TotalDeductions, pe.NetSalary }
        ).ToListAsync(ct);

        return new ReportResult(
            "Salary Summary",
            ["Staff No", "Name", "Org Unit", "Gross Salary", "Deductions", "Net Salary"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.OrgUnit,
                r.GrossSalary.ToString("N2"), r.TotalDeductions.ToString("N2"), r.NetSalary.ToString("N2")
            }).ToList());
    }

    private async Task<ReportResult> EPFReportAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from pb in db.PayrollBatches.AsNoTracking()
            join pe in db.PayrollEntries.AsNoTracking() on pb.Id equals pe.PayrollBatchId
            join emp in db.Employees.AsNoTracking() on pe.EmployeeId equals emp.Id
            where pb.Year == year && (!month.HasValue || pb.Month == month.Value) && emp.EPF
            orderby emp.StaffNo
            select new { emp.StaffNo, emp.EPFNo, emp.NameWithInitials, pe.EPFEmployee, pe.EPFEmployer, pe.GrossSalary }
        ).ToListAsync(ct);

        return new ReportResult(
            "EPF Report",
            ["Staff No", "EPF No", "Name", "Gross Salary", "Employee EPF (8%)", "Employer EPF (12%)", "Total EPF"],
            data.Select(r => new object?[] {
                r.StaffNo, r.EPFNo ?? "", r.NameWithInitials,
                r.GrossSalary.ToString("N2"), r.EPFEmployee.ToString("N2"),
                r.EPFEmployer.ToString("N2"), (r.EPFEmployee + r.EPFEmployer).ToString("N2")
            }).ToList());
    }

    private async Task<ReportResult> ETFReportAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from pb in db.PayrollBatches.AsNoTracking()
            join pe in db.PayrollEntries.AsNoTracking() on pb.Id equals pe.PayrollBatchId
            join emp in db.Employees.AsNoTracking() on pe.EmployeeId equals emp.Id
            where pb.Year == year && (!month.HasValue || pb.Month == month.Value) && emp.ETF
            orderby emp.StaffNo
            select new { emp.StaffNo, emp.NameWithInitials, pe.ETF, pe.GrossSalary }
        ).ToListAsync(ct);

        return new ReportResult(
            "ETF Report",
            ["Staff No", "Name", "Gross Salary", "ETF (3%)"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials,
                r.GrossSalary.ToString("N2"), r.ETF.ToString("N2")
            }).ToList());
    }

    private async Task<ReportResult> PayeeTaxReportAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from pb in db.PayrollBatches.AsNoTracking()
            join pe in db.PayrollEntries.AsNoTracking() on pb.Id equals pe.PayrollBatchId
            join emp in db.Employees.AsNoTracking() on pe.EmployeeId equals emp.Id
            where pb.Year == year && (!month.HasValue || pb.Month == month.Value) && emp.Payee
            orderby emp.StaffNo
            select new { emp.StaffNo, emp.NameWithInitials, emp.TINNo, pe.GrossSalary, pe.IncomeTax }
        ).ToListAsync(ct);

        return new ReportResult(
            "PAYE Tax Report",
            ["Staff No", "Name", "TIN No", "Gross Salary", "PAYE Tax"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.TINNo ?? "",
                r.GrossSalary.ToString("N2"), r.IncomeTax.ToString("N2")
            }).ToList());
    }

    private async Task<ReportResult> BankTransferListAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from pb in db.PayrollBatches.AsNoTracking()
            join pe in db.PayrollEntries.AsNoTracking() on pb.Id equals pe.PayrollBatchId
            join emp in db.Employees.AsNoTracking() on pe.EmployeeId equals emp.Id
            join ba in db.EmployeeBankAccounts.AsNoTracking().Where(x => x.IsActive) on emp.Id equals ba.EmployeeId into baj
            from ba in baj.DefaultIfEmpty()
            where pb.Year == year && (!month.HasValue || pb.Month == month.Value)
                && emp.PaymentMethod == PaymentMethod.BankTransfer
            orderby emp.StaffNo
            select new { emp.StaffNo, emp.NameWithInitials, BankName = ba != null ? ba.Bank : "", AccountNo = ba != null ? ba.AccountNo : "", pe.NetSalary }
        ).ToListAsync(ct);

        return new ReportResult(
            "Bank Transfer List",
            ["Staff No", "Name", "Bank", "Account No", "Net Salary"],
            data.Select(r => new object?[] {
                r.StaffNo, r.NameWithInitials, r.BankName, r.AccountNo, r.NetSalary.ToString("N2")
            }).ToList());
    }

    private async Task<ReportResult> CashSalaryListAsync(IQueryCollection q, CancellationToken ct)
    {
        int? month = int.TryParse(q["month"].FirstOrDefault(), out var m) ? m : null;
        int year   = int.TryParse(q["year"].FirstOrDefault(),  out var y) ? y : DateTime.Today.Year;

        var data = await (
            from pb in db.PayrollBatches.AsNoTracking()
            join pe in db.PayrollEntries.AsNoTracking() on pb.Id equals pe.PayrollBatchId
            join emp in db.Employees.AsNoTracking() on pe.EmployeeId equals emp.Id
            where pb.Year == year && (!month.HasValue || pb.Month == month.Value)
                && emp.PaymentMethod == PaymentMethod.Cash
            orderby emp.StaffNo
            select new { emp.StaffNo, emp.NameWithInitials, pe.NetSalary }
        ).ToListAsync(ct);

        return new ReportResult(
            "Cash Salary List",
            ["Staff No", "Name", "Net Salary"],
            data.Select(r => new object?[] { r.StaffNo, r.NameWithInitials, r.NetSalary.ToString("N2") }).ToList());
    }

    // ── Render action ─────────────────────────────────────────────────────────

    private IActionResult RenderAction(ReportResult result, string action) =>
        action.ToLowerInvariant() switch
        {
            "raw"    => ExcelDownload(result),
            "online" => Content(RenderHtmlTable(result), "text/html"),
            "pivot"  => Content(RenderPivotHtml(result), "text/html"),
            _        => Content(RenderPreviewHtml(result), "text/html"),
        };

    // ── HTML renderers ────────────────────────────────────────────────────────

    private static string BuildTable(string[] headers, IEnumerable<object?[]> rows)
    {
        Func<string, string> enc = System.Web.HttpUtility.HtmlEncode;
        var head = string.Concat(headers.Select(h => $"<th>{enc(h)}</th>"));
        var body = string.Concat(rows.Select(row =>
            $"<tr>{string.Concat(row.Select(c => $"<td>{enc(c?.ToString() ?? "")}</td>"))}</tr>"));
        return $"<table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>";
    }

    private static string RenderPreviewHtml(ReportResult r)
    {
        Func<string, string> enc = System.Web.HttpUtility.HtmlEncode;
        var content = r.Rows.Count == 0
            ? "<div class=\"empty\">No records found for the selected criteria.</div>"
            : BuildTable(r.Headers, r.Rows);

        return "<!DOCTYPE html><html lang=\"en\"><head>" +
               "<meta charset=\"utf-8\">" +
               "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
               $"<title>{enc(r.Title)}</title>" +
               "<style>" +
               "* { box-sizing: border-box; margin: 0; padding: 0; }" +
               "body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; background: #f5f6fa; color: #222; }" +
               ".wrapper { max-width: 1200px; margin: 0 auto; padding: 24px 20px; }" +
               ".report-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }" +
               ".report-title { font-size: 20px; font-weight: 700; color: #1e3a5f; }" +
               ".report-meta { font-size: 11px; color: #888; }" +
               ".table-wrap { background: #fff; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,.08); overflow: auto; }" +
               "table { width: 100%; border-collapse: collapse; }" +
               "thead th { background: #1e3a5f; color: #fff; padding: 10px 12px; text-align: left; font-size: 12px; font-weight: 600; white-space: nowrap; }" +
               "tbody tr:nth-child(even) { background: #f8f9fb; }" +
               "tbody tr:hover { background: #eef3fb; }" +
               "tbody td { padding: 8px 12px; border-bottom: 1px solid #eee; }" +
               ".empty { padding: 40px; text-align: center; color: #999; font-size: 14px; }" +
               "@media print { body { background: #fff; } .table-wrap { box-shadow: none; } }" +
               "</style></head><body>" +
               "<div class=\"wrapper\">" +
               "<div class=\"report-header\">" +
               $"<div class=\"report-title\">{enc(r.Title)}</div>" +
               $"<div class=\"report-meta\">Generated: {DateTime.Now:dd/MM/yyyy HH:mm} &nbsp;|&nbsp; Records: {r.Rows.Count}</div>" +
               "</div>" +
               $"<div class=\"table-wrap\">{content}</div>" +
               "</div></body></html>";
    }

    private static string RenderHtmlTable(ReportResult r)
    {
        Func<string, string> enc = System.Web.HttpUtility.HtmlEncode;
        var content = r.Rows.Count == 0 ? "<p>No records found.</p>" : BuildTable(r.Headers, r.Rows);

        return "<!DOCTYPE html><html lang=\"en\"><head>" +
               "<meta charset=\"utf-8\">" +
               "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
               $"<title>{enc(r.Title)}</title>" +
               "<style>" +
               "body { font-family: Arial, sans-serif; font-size: 12px; padding: 16px; }" +
               "h2 { font-size: 15px; margin-bottom: 10px; }" +
               "table { border-collapse: collapse; width: 100%; }" +
               "th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; }" +
               "th { background: #3a5a8a; color: #fff; }" +
               "tr:nth-child(even) { background: #f4f4f4; }" +
               "</style></head><body>" +
               $"<h2>{enc(r.Title)}</h2>" +
               content +
               "</body></html>";
    }

    private static string RenderPivotHtml(ReportResult r)
    {
        if (r.Rows.Count == 0 || r.Headers.Length < 2)
            return RenderHtmlTable(r);

        Func<string, string> enc = System.Web.HttpUtility.HtmlEncode;
        var groups = r.Rows
            .GroupBy(row => row[0]?.ToString() ?? "")
            .Select(g => (Key: g.Key, Count: g.Count()))
            .OrderByDescending(g => g.Count);
        var pivotRows = string.Concat(groups.Select(g =>
            $"<tr><td>{enc(g.Key)}</td><td>{g.Count}</td></tr>"));

        return "<!DOCTYPE html><html lang=\"en\"><head>" +
               "<meta charset=\"utf-8\">" +
               "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
               $"<title>{enc(r.Title)} – Pivot</title>" +
               "<style>" +
               "body { font-family: Arial, sans-serif; font-size: 12px; padding: 16px; }" +
               "h2 { font-size: 15px; margin-bottom: 6px; }" +
               "h3 { font-size: 12px; color: #666; margin-bottom: 10px; }" +
               "table { border-collapse: collapse; }" +
               "th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; }" +
               "th { background: #3a5a8a; color: #fff; }" +
               "tr:nth-child(even) { background: #f4f4f4; }" +
               "</style></head><body>" +
               $"<h2>{enc(r.Title)}</h2>" +
               $"<h3>Pivot by {enc(r.Headers[0])}</h3>" +
               $"<table><thead><tr><th>{enc(r.Headers[0])}</th><th>Count</th></tr></thead><tbody>{pivotRows}</tbody></table>" +
               "</body></html>";
    }

    // ── Excel renderer ────────────────────────────────────────────────────────

    private FileContentResult ExcelDownload(ReportResult r)
    {
        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add(r.Title.Length > 31 ? r.Title[..31] : r.Title);

        for (int i = 0; i < r.Headers.Length; i++)
        {
            var cell = ws.Cell(1, i + 1);
            cell.Value = r.Headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#1e3a5f");
            cell.Style.Font.FontColor = XLColor.White;
        }

        for (int row = 0; row < r.Rows.Count; row++)
        {
            for (int col = 0; col < r.Rows[row].Length; col++)
            {
                var val  = r.Rows[row][col];
                var cell = ws.Cell(row + 2, col + 1);
                if (val is decimal d)   cell.Value = d;
                else if (val is int iv) cell.Value = iv;
                else                    cell.Value = val?.ToString() ?? "";
            }
        }

        ws.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        var filename = $"{r.Title.Replace(" ", "_")}_{DateTime.Now:yyyyMMdd}.xlsx";
        return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", filename);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private static ReportResult EmptyReport(string name) => new(name, [], []);
}
