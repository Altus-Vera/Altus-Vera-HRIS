using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Attendance;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Enums;
using ClosedXML.Excel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.API.Controllers.v1;

[Authorize]
[ApiController]
[Route("api/v1/data-center")]
public sealed class DataCenterController(IApplicationDbContext db) : ControllerBase
{
    // ── Import ─────────────────────────────────────────────────────────────────

    [HttpPost("import/time-logs")]
    [RequestSizeLimit(20 * 1024 * 1024)]
    public async Task<IActionResult> ImportTimeLogs(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv"
            ? ParseCsvTimeLogs(file)
            : ParseExcelTimeLogs(file);

        int imported = 0, skipped = 0;

        foreach (var row in rows)
        {
            if (row.EmployeeId == 0 || row.LogDateTime == default) { skipped++; continue; }

            var exists = await db.TimeLogs
                .AnyAsync(t => t.EmployeeId == row.EmployeeId && t.LogDateTime == row.LogDateTime, ct);

            if (exists) { skipped++; continue; }

            var empExists = await db.Employees.AnyAsync(e => e.Id == row.EmployeeId, ct);
            if (!empExists) { skipped++; continue; }

            db.TimeLogs.Add(TimeLog.Create(
                row.LogDateTime,
                row.Direction ?? "In",
                row.MachineNumber,
                null,
                row.EmployeeId
            ));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/leave-balances")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportLeaveBalances(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv"
            ? ParseCsvLeaveBalances(file)
            : ParseExcelLeaveBalances(file);

        int imported = 0, updated = 0, skipped = 0;

        foreach (var row in rows)
        {
            if (row.EmployeeId == 0 || row.LeaveTypeId == 0 || row.StartDate == default) { skipped++; continue; }

            var empExists = await db.Employees.AnyAsync(e => e.Id == row.EmployeeId, ct);
            var ltExists  = await db.LeaveTypes.AnyAsync(l => l.Id == row.LeaveTypeId, ct);
            if (!empExists || !ltExists) { skipped++; continue; }

            var existing = await db.LeaveEntitlements.FirstOrDefaultAsync(
                le => le.EmployeeId == row.EmployeeId && le.LeaveTypeId == row.LeaveTypeId
                   && le.StartDate == row.StartDate, ct);

            if (existing is not null)
            {
                existing.Update(row.LeaveTypeId, row.StartDate, row.EndDate, row.DaysEntitled);
                updated++;
            }
            else
            {
                db.LeaveEntitlements.Add(LeaveEntitlement.Create(
                    row.EmployeeId, row.LeaveTypeId, row.StartDate, row.EndDate, row.DaysEntitled));
                imported++;
            }
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, updated, skipped, total = imported + updated + skipped });
    }

    [HttpPost("import/employees")]
    [RequestSizeLimit(20 * 1024 * 1024)]
    public async Task<IActionResult> ImportEmployees(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvEmployees(file) : ParseExcelEmployees(file);

        int imported = 0, skipped = 0;

        foreach (var row in rows)
        {
            if (row.StaffNo == 0 || string.IsNullOrWhiteSpace(row.FullName)
                || string.IsNullOrWhiteSpace(row.WorkEmail) || row.JoinedDate == default
                || row.OrgUnitId == 0) { skipped++; continue; }

            var alreadyExists = await db.Employees.AnyAsync(e => e.StaffNo == row.StaffNo, ct);
            if (alreadyExists) { skipped++; continue; }

            var orgExists = await db.OrgUnits.AnyAsync(o => o.Id == row.OrgUnitId, ct);
            if (!orgExists) { skipped++; continue; }

            int? designationId = row.DesignationId > 0 && await db.Designations.AnyAsync(d => d.Id == row.DesignationId, ct) ? row.DesignationId : null;
            int? gradeId       = row.GradeId > 0       && await db.Grades.AnyAsync(g => g.Id == row.GradeId, ct)       ? row.GradeId       : null;

            var emp = Employee.Create(
                row.StaffNo, row.FullName, row.NameWithInitials ?? row.FullName,
                row.CallingTitle, row.CallingName ?? row.FullName.Split(' ')[0],
                row.DateOfBirth, row.Gender, row.WorkEmail,
                row.JoinedDate, row.OrgUnitId, row.Basis);

            emp.Update(
                null, true,
                row.FullName, row.NameWithInitials ?? row.FullName,
                row.CallingTitle, row.CallingName ?? row.FullName.Split(' ')[0],
                null, null,
                row.DateOfBirth, row.Gender, row.NICNo, null,
                null, null, null, null,
                MaritalStatus.Single, null, null, null,
                row.MobilePhone, null, null, null,
                row.WorkEmail, null,
                null, null, null, null, null, null, null, null,
                row.JoinedDate, gradeId, designationId,
                row.Basis, null, null,
                ProbationStatus.Probation, null, null,
                row.OrgUnitId, null, StaffCategory.OfficeStaff,
                null, null, null, null,
                EmployeeShiftType.Shift, null, PunchMode.LastOut,
                false, null, EmploymentStatus.Probation,
                null, SalaryMethod.ShopAndOffice, PaymentMethod.BankTransfer,
                false, false, false, OTMethod.Auto,
                false, null, null, null,
                false, false, false, false,
                null, null, row.BasicSalary,
                null, null, null,
                row.EPF, row.ETF, row.Payee,
                null, false, null);

            db.Employees.Add(emp);
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/bank-accounts")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportBankAccounts(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 5) : ParseExcelGeneric(file, 5);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var bank = cols[1]; var branch = cols[2];
            var accNo = cols[3]; var accType = cols[4];

            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(bank)
                || string.IsNullOrWhiteSpace(accNo)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            var exists = await db.EmployeeBankAccounts.AnyAsync(
                b => b.EmployeeId == emp.Id && b.AccountNo == accNo, ct);
            if (exists) { skipped++; continue; }

            db.EmployeeBankAccounts.Add(EmployeeBankAccount.Create(emp.Id, bank, branch ?? "", accNo, accType ?? "Savings"));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/dependents")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportDependents(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 5) : ParseExcelGeneric(file, 5);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var name = cols[1]; var rel = cols[2];

            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(name)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            DateOnly? dob = DateOnly.TryParse(cols[3], out var d) ? d : null;
            db.EmployeeDependents.Add(EmployeeDependent.Create(emp.Id, name, rel ?? "", dob, cols[4].NullIfEmpty()));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/emergency-contacts")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportEmergencyContacts(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 6) : ParseExcelGeneric(file, 6);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var name = cols[1]; var rel = cols[2];
            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(name)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            int priority = int.TryParse(cols[5], out var p) ? p : 1;
            db.EmployeeEmergencyContacts.Add(EmployeeEmergencyContact.Create(
                emp.Id, name, rel ?? "", cols[3].NullIfEmpty(), cols[4].NullIfEmpty(), priority));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/qualifications")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportQualifications(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 4) : ParseExcelGeneric(file, 4);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var type = cols[1]; var qual = cols[2];
            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(qual)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            int? year = int.TryParse(cols[3], out var y) ? y : null;
            db.EmployeeQualifications.Add(EmployeeQualification.Create(emp.Id, type ?? "", qual, year));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/experiences")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportExperiences(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 6) : ParseExcelGeneric(file, 6);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var company = cols[2]; var desig = cols[3];
            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(company)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            DateOnly? sd = DateOnly.TryParse(cols[4], out var s) ? s : null;
            DateOnly? ed = DateOnly.TryParse(cols[5], out var e2) ? e2 : null;
            db.EmployeeExperiences.Add(EmployeeExperience.Create(emp.Id, cols[1] ?? "", company, desig ?? "", sd, ed));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/expertise")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportExpertise(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 4) : ParseExcelGeneric(file, 4);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var domain = cols[1]; var area = cols[2];
            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(domain)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            db.EmployeeExpertise.Add(EmployeeExpertise.Create(emp.Id, domain, area ?? "", cols[3].NullIfEmpty()));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/memberships")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportMemberships(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 4) : ParseExcelGeneric(file, 4);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var type = cols[1]; var institute = cols[2]; var title = cols[3];
            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(institute)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            db.EmployeeMemberships.Add(EmployeeMembership.Create(emp.Id, type ?? "", institute, title ?? ""));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/assets")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportAssets(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 5) : ParseExcelGeneric(file, 5);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var type = cols[1]; var status = cols[2];
            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(type)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            DateOnly? issued   = DateOnly.TryParse(cols[3], out var i)  ? i  : null;
            DateOnly? returned = DateOnly.TryParse(cols[4], out var r)  ? r  : null;
            db.EmployeeAssets.Add(EmployeeAsset.Create(emp.Id, type, status ?? "Assigned", issued, returned));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/misc-activities")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportMiscActivities(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 3) : ParseExcelGeneric(file, 3);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var activity = cols[1];
            if (string.IsNullOrWhiteSpace(staffNo) || string.IsNullOrWhiteSpace(activity)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            db.EmployeeMiscActivities.Add(EmployeeMisc.Create(emp.Id, activity, cols[2].NullIfEmpty()));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/leaves")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportLeaves(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 5) : ParseExcelGeneric(file, 5);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0]; var ltCode = cols[1];
            if (string.IsNullOrWhiteSpace(staffNo) || !DateOnly.TryParse(cols[2], out var date)) { skipped++; continue; }
            if (!decimal.TryParse(cols[3], out var days)) days = 1;

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            var lt = await db.LeaveTypes.FirstOrDefaultAsync(l => l.Code == ltCode, ct);
            if (lt is null) { skipped++; continue; }

            var exists = await db.Leaves.AnyAsync(l => l.EmployeeId == emp.Id && l.LeaveTypeId == lt.Id && l.Date == date, ct);
            if (exists) { skipped++; continue; }

            db.Leaves.Add(Leave.Apply(emp.Id, lt.Id, date, days, null, cols[4].NullIfEmpty()));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    [HttpPost("import/employee-holidays")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> ImportEmployeeHolidays(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file provided." });
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not ".xlsx" and not ".xls" and not ".csv")
            return BadRequest(new { message = "Only .xlsx, .xls, or .csv files are accepted." });

        var rows = ext == ".csv" ? ParseCsvGeneric(file, 3) : ParseExcelGeneric(file, 3);
        int imported = 0, skipped = 0;

        foreach (var cols in rows)
        {
            var staffNo = cols[0];
            if (string.IsNullOrWhiteSpace(staffNo) || !DateOnly.TryParse(cols[1], out var date)) { skipped++; continue; }

            var emp = await FindEmployeeByStaffNo(staffNo, ct);
            if (emp is null) { skipped++; continue; }

            var exists = await db.EmployeeHolidays.AnyAsync(h => h.EmployeeId == emp.Id && h.Date == date, ct);
            if (exists) { skipped++; continue; }

            db.EmployeeHolidays.Add(EmployeeHoliday.Create(emp.Id, date, cols[2].NullIfEmpty()));
            imported++;
        }

        await db.SaveChangesAsync(ct);
        return Ok(new { imported, skipped, total = imported + skipped });
    }

    // ── Export ─────────────────────────────────────────────────────────────────

    [HttpGet("export/employees")]
    public async Task<IActionResult> ExportEmployees(CancellationToken ct)
    {
        var data = await (
            from e   in db.Employees.AsNoTracking()
            join d   in db.Designations.AsNoTracking() on e.DesignationId equals d.Id   into dj
            from d   in dj.DefaultIfEmpty()
            join ou  in db.OrgUnits.AsNoTracking()     on e.OrgUnitId     equals ou.Id  into ouj
            from ou  in ouj.DefaultIfEmpty()
            join dep in db.Departments.AsNoTracking()  on e.DepartmentId  equals dep.Id into depj
            from dep in depj.DefaultIfEmpty()
            join g   in db.Grades.AsNoTracking()       on e.GradeId       equals g.Id   into gj
            from g   in gj.DefaultIfEmpty()
            orderby e.StaffNo
            select new
            {
                e.StaffNo, e.NameWithInitials, e.FullName, e.NICNo, e.PassportNo,
                OrgUnit     = ou  != null ? ou.Name  : "",
                Department  = dep != null ? dep.Name : "",
                Designation = d   != null ? d.Title  : "",
                Grade       = g   != null ? g.Name   : "",
                e.Gender, e.DateOfBirth, e.JoinedDate,
                e.Basis, e.Status,
                e.WorkEmail, e.MobilePhone, e.EPF, e.ETF, e.Payee,
                e.EPFNo, e.BasicSalary, e.IsActive,
            }
        ).ToListAsync(ct);

        string[] headers =
        [
            "Staff No","Name with Initials","Full Name","NIC No","Passport No",
            "Org Unit","Department","Designation","Grade",
            "Gender","Date of Birth","Joined Date",
            "Employment Basis","Status",
            "Work Email","Mobile Phone","EPF","ETF","PAYE",
            "EPF No","Basic Salary","Active",
        ];

        var rows = data.Select(r => new object?[]
        {
            r.StaffNo, r.NameWithInitials, r.FullName, r.NICNo ?? "", r.PassportNo ?? "",
            r.OrgUnit, r.Department, r.Designation, r.Grade,
            r.Gender.ToString(), r.DateOfBirth.ToString("dd/MM/yyyy"), r.JoinedDate.ToString("dd/MM/yyyy"),
            r.Basis.ToString(), r.Status.ToString(),
            r.WorkEmail, r.MobilePhone ?? "",
            r.EPF ? "Yes" : "No", r.ETF ? "Yes" : "No", r.Payee ? "Yes" : "No",
            r.EPFNo ?? "", r.BasicSalary, r.IsActive ? "Yes" : "No",
        }).ToList();

        return ExcelFile("Employees", headers, rows);
    }

    [HttpGet("export/time-logs")]
    public async Task<IActionResult> ExportTimeLogs(
        [FromQuery] string? startDate, [FromQuery] string? endDate,
        [FromQuery] string? staffNo, CancellationToken ct)
    {
        DateOnly? sd = DateOnly.TryParse(startDate, out var s) ? s : null;
        DateOnly? ed = DateOnly.TryParse(endDate,   out var e) ? e : null;

        var data = await (
            from tl in db.TimeLogs.AsNoTracking()
            join emp in db.Employees.AsNoTracking() on tl.EmployeeId equals emp.Id
            where !tl.IsIgnored
                && (!sd.HasValue || DateOnly.FromDateTime(tl.LogDateTime) >= sd.Value)
                && (!ed.HasValue || DateOnly.FromDateTime(tl.LogDateTime) <= ed.Value)
                && (staffNo == null || emp.StaffNo.ToString() == staffNo)
            orderby emp.StaffNo, tl.LogDateTime
            select new
            {
                emp.StaffNo, emp.NameWithInitials, tl.LogDateTime, tl.Direction, tl.MachineNumber,
            }
        ).ToListAsync(ct);

        string[] headers = ["Staff No", "Name", "Log Date", "Log Time", "Direction", "Machine Number"];
        var rows = data.Select(r => new object?[]
        {
            r.StaffNo, r.NameWithInitials,
            r.LogDateTime.ToString("dd/MM/yyyy"), r.LogDateTime.ToString("HH:mm:ss"),
            r.Direction, r.MachineNumber ?? "",
        }).ToList();

        return ExcelFile("Time_Logs", headers, rows);
    }

    [HttpGet("export/attendance")]
    public async Task<IActionResult> ExportAttendance(
        [FromQuery] string? startDate, [FromQuery] string? endDate,
        [FromQuery] string? staffNo, CancellationToken ct)
    {
        DateOnly? sd = DateOnly.TryParse(startDate, out var s) ? s : null;
        DateOnly? ed = DateOnly.TryParse(endDate,   out var e) ? e : null;

        var logs = await (
            from tl in db.TimeLogs.AsNoTracking()
            join emp in db.Employees.AsNoTracking() on tl.EmployeeId equals emp.Id
            where !tl.IsIgnored
                && (!sd.HasValue || DateOnly.FromDateTime(tl.LogDateTime) >= sd.Value)
                && (!ed.HasValue || DateOnly.FromDateTime(tl.LogDateTime) <= ed.Value)
                && (staffNo == null || emp.StaffNo.ToString() == staffNo)
            orderby emp.StaffNo, tl.LogDateTime
            select new { emp.StaffNo, emp.NameWithInitials, tl.LogDateTime, tl.Direction }
        ).ToListAsync(ct);

        var grouped = logs
            .GroupBy(x => new { x.StaffNo, x.NameWithInitials, Date = x.LogDateTime.Date })
            .Select(g =>
            {
                var inTime  = g.Where(x => x.Direction == "In" ).MinBy(x => x.LogDateTime)?.LogDateTime;
                var outTime = g.Where(x => x.Direction == "Out").MaxBy(x => x.LogDateTime)?.LogDateTime;
                double? workedHrs = inTime.HasValue && outTime.HasValue
                    ? Math.Round((outTime.Value - inTime.Value).TotalHours, 2)
                    : null;
                return new object?[]
                {
                    g.Key.StaffNo, g.Key.NameWithInitials,
                    g.Key.Date.ToString("dd/MM/yyyy"),
                    inTime?.ToString("HH:mm") ?? "-",
                    outTime?.ToString("HH:mm") ?? "-",
                    workedHrs?.ToString("F2") ?? "-",
                };
            })
            .OrderBy(r => r[0]).ThenBy(r => r[2])
            .ToList();

        string[] headers = ["Staff No", "Name", "Date", "In Time", "Out Time", "Worked Hours"];
        return ExcelFile("Attendance", headers, grouped);
    }

    [HttpGet("export/leave-balances")]
    public async Task<IActionResult> ExportLeaveBalances([FromQuery] int? year, CancellationToken ct)
    {
        var refYear   = year ?? DateTime.Today.Year;
        var yearStart = new DateOnly(refYear, 1, 1);
        var yearEnd   = new DateOnly(refYear, 12, 31);

        var entitlements = await (
            from le in db.LeaveEntitlements.AsNoTracking()
            join emp in db.Employees.AsNoTracking() on le.EmployeeId equals emp.Id
            join lt  in db.LeaveTypes.AsNoTracking() on le.LeaveTypeId equals lt.Id
            where le.StartDate <= yearEnd && le.EndDate >= yearStart
            orderby emp.StaffNo, lt.Name
            select new
            {
                emp.StaffNo, emp.NameWithInitials, lt.Name,
                le.DaysEntitled, le.StartDate, le.EndDate,
                le.EmployeeId, le.LeaveTypeId,
            }
        ).ToListAsync(ct);

        var usedData = await db.Leaves.AsNoTracking()
            .Where(l => l.Date.Year == refYear && l.Status == Domain.Enums.LeaveStatus.Approved)
            .GroupBy(l => new { l.EmployeeId, l.LeaveTypeId })
            .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Used = g.Sum(x => x.LeaveDays) })
            .ToListAsync(ct);

        var usedLookup = usedData.ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Used);

        string[] headers = ["Staff No", "Name", "Leave Type", "Entitlement (Days)", "Used (Days)", "Balance (Days)", "Start Date", "End Date"];
        var rows = entitlements.Select(r =>
        {
            var used = usedLookup.TryGetValue((r.EmployeeId, r.LeaveTypeId), out var u) ? u : 0;
            return new object?[]
            {
                r.StaffNo, r.NameWithInitials, r.Name,
                r.DaysEntitled, used, r.DaysEntitled - used,
                r.StartDate.ToString("dd/MM/yyyy"), r.EndDate.ToString("dd/MM/yyyy"),
            };
        }).ToList();

        return ExcelFile($"Leave_Balances_{refYear}", headers, rows);
    }

    [HttpGet("export/leave-usage")]
    public async Task<IActionResult> ExportLeaveUsage([FromQuery] int? month, [FromQuery] int? year, CancellationToken ct)
    {
        int refYear   = year  ?? DateTime.Today.Year;
        int? refMonth = month;

        var data = await (
            from lv in db.Leaves.AsNoTracking()
            join emp in db.Employees.AsNoTracking() on lv.EmployeeId equals emp.Id
            join lt  in db.LeaveTypes.AsNoTracking() on lv.LeaveTypeId equals lt.Id
            where lv.Date.Year == refYear && (!refMonth.HasValue || lv.Date.Month == refMonth.Value)
            orderby emp.StaffNo, lv.Date
            select new { emp.StaffNo, emp.NameWithInitials, lt.Name, lv.Date, lv.LeaveDays, lv.Status }
        ).ToListAsync(ct);

        string[] headers = ["Staff No", "Name", "Leave Type", "Date", "Days", "Status"];
        var rows = data.Select(r => new object?[]
        {
            r.StaffNo, r.NameWithInitials, r.Name,
            r.Date.ToString("dd/MM/yyyy"), r.LeaveDays, r.Status.ToString(),
        }).ToList();

        return ExcelFile("Leave_Usage", headers, rows);
    }

    [HttpGet("export/salary-data")]
    public async Task<IActionResult> ExportSalaryData(CancellationToken ct)
    {
        var data = await (
            from e  in db.Employees.AsNoTracking()
            join d  in db.Designations.AsNoTracking() on e.DesignationId equals d.Id  into dj
            from d  in dj.DefaultIfEmpty()
            join g  in db.Grades.AsNoTracking()       on e.GradeId       equals g.Id  into gj
            from g  in gj.DefaultIfEmpty()
            join ou in db.OrgUnits.AsNoTracking()     on e.OrgUnitId     equals ou.Id into ouj
            from ou in ouj.DefaultIfEmpty()
            where e.IsActive
            orderby e.StaffNo
            select new
            {
                e.StaffNo, e.NameWithInitials,
                OrgUnit     = ou != null ? ou.Name  : "",
                Designation = d  != null ? d.Title  : "",
                Grade       = g  != null ? g.Name   : "",
                e.BasicSalary, e.PaymentMethod, e.EPF, e.ETF, e.Payee,
            }
        ).ToListAsync(ct);

        string[] headers = ["Staff No", "Name", "Org Unit", "Designation", "Grade", "Basic Salary", "Payment Method", "EPF", "ETF", "PAYE"];
        var rows = data.Select(r => new object?[]
        {
            r.StaffNo, r.NameWithInitials, r.OrgUnit, r.Designation, r.Grade,
            r.BasicSalary, r.PaymentMethod.ToString(),
            r.EPF ? "Yes" : "No", r.ETF ? "Yes" : "No", r.Payee ? "Yes" : "No",
        }).ToList();

        return ExcelFile("Salary_Data", headers, rows);
    }

    [HttpGet("export/payroll-summary")]
    public async Task<IActionResult> ExportPayrollSummary([FromQuery] int? month, [FromQuery] int? year, CancellationToken ct)
    {
        int refYear   = year  ?? DateTime.Today.Year;
        int? refMonth = month;

        var data = await (
            from pb in db.PayrollBatches.AsNoTracking()
            join pe in db.PayrollEntries.AsNoTracking() on pb.Id equals pe.PayrollBatchId
            join emp in db.Employees.AsNoTracking() on pe.EmployeeId equals emp.Id
            join ou in db.OrgUnits.AsNoTracking() on emp.OrgUnitId equals ou.Id into ouj
            from ou in ouj.DefaultIfEmpty()
            where pb.Year == refYear && (!refMonth.HasValue || pb.Month == refMonth.Value)
            orderby pb.Month, emp.StaffNo
            select new
            {
                pb.Month, pb.Year,
                emp.StaffNo, emp.NameWithInitials,
                OrgUnit = ou != null ? ou.Name : "",
                pe.BasicSalary, pe.GrossSalary, pe.TotalAllowances,
                pe.TotalDeductions, pe.EPFEmployee, pe.EPFEmployer,
                pe.ETF, pe.IncomeTax, pe.NetSalary,
            }
        ).ToListAsync(ct);

        string[] headers =
        [
            "Year","Month","Staff No","Name","Org Unit",
            "Basic Salary","Total Allowances","Gross Salary",
            "Total Deductions","EPF (Employee)","EPF (Employer)","ETF","Income Tax","Net Salary",
        ];

        var monthNames = System.Globalization.CultureInfo.CurrentCulture.DateTimeFormat.MonthNames;
        var rows = data.Select(r => new object?[]
        {
            r.Year, monthNames[r.Month - 1], r.StaffNo, r.NameWithInitials, r.OrgUnit,
            r.BasicSalary, r.TotalAllowances, r.GrossSalary,
            r.TotalDeductions, r.EPFEmployee, r.EPFEmployer, r.ETF, r.IncomeTax, r.NetSalary,
        }).ToList();

        var label = refMonth.HasValue ? $"{monthNames[refMonth.Value - 1]}_{refYear}" : refYear.ToString();
        return ExcelFile($"Payroll_Summary_{label}", headers, rows);
    }

    // ── Import template downloads ─────────────────────────────────────────────

    [HttpGet("template/{entity}")]
    public IActionResult DownloadTemplate(string entity)
    {
        var (title, headers) = entity.ToLowerInvariant() switch
        {
            "time-logs"          => ("TimeLogs_Import_Template",         new[] { "EmployeeId", "LogDateTime (yyyy-MM-dd HH:mm:ss)", "Direction (In/Out)", "MachineNumber" }),
            "leave-balances"     => ("LeaveBalances_Import_Template",    new[] { "EmployeeId", "LeaveTypeId", "DaysEntitled", "StartDate (yyyy-MM-dd)", "EndDate (yyyy-MM-dd)" }),
            "employees"          => ("Employees_Import_Template",        new[] { "StaffNo", "FullName", "NameWithInitials", "CallingTitle (Mr/Mrs/Miss/Dr/Rev/Prof)", "CallingName", "DateOfBirth (yyyy-MM-dd)", "Gender (Male/Female/Other)", "WorkEmail", "JoinedDate (yyyy-MM-dd)", "OrgUnitId", "EmploymentBasis (Permanent/Contract/Casual)", "NICNo", "MobilePhone", "BasicSalary", "EPF (true/false)", "ETF (true/false)", "Payee (true/false)", "DesignationId", "GradeId" }),
            "bank-accounts"      => ("BankAccounts_Import_Template",     new[] { "StaffNo", "Bank", "Branch", "AccountNo", "AccountType" }),
            "dependents"         => ("Dependents_Import_Template",       new[] { "StaffNo", "Name", "Relationship", "DateOfBirth (yyyy-MM-dd)", "Telephone" }),
            "emergency-contacts" => ("EmergencyContacts_Import_Template",new[] { "StaffNo", "Name", "Relationship", "MobileNo", "HomeTelNo", "PriorityOrder" }),
            "qualifications"     => ("Qualifications_Import_Template",   new[] { "StaffNo", "Type", "Qualification", "Year" }),
            "experiences"        => ("Experiences_Import_Template",      new[] { "StaffNo", "Type", "Company", "Designation", "StartDate (yyyy-MM-dd)", "EndDate (yyyy-MM-dd)" }),
            "expertise"          => ("Expertise_Import_Template",        new[] { "StaffNo", "Domain", "Area", "Description" }),
            "memberships"        => ("Memberships_Import_Template",      new[] { "StaffNo", "Type", "Institute", "Title" }),
            "assets"             => ("Assets_Import_Template",           new[] { "StaffNo", "Type", "Status", "IssuedDate (yyyy-MM-dd)", "ReturnedDate (yyyy-MM-dd)" }),
            "misc-activities"    => ("MiscActivities_Import_Template",   new[] { "StaffNo", "Activity", "Remarks" }),
            "leaves"             => ("Leaves_Import_Template",           new[] { "StaffNo", "LeaveTypeCode", "Date (yyyy-MM-dd)", "LeaveDays", "Reason" }),
            "employee-holidays"  => ("EmployeeHolidays_Import_Template", new[] { "StaffNo", "Date (yyyy-MM-dd)", "Description" }),
            _                    => (null, null),
        };

        if (headers is null) return NotFound();

        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add("Template");

        for (int i = 0; i < headers.Length; i++)
        {
            var cell = ws.Cell(1, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#1e3a5f");
            cell.Style.Font.FontColor = XLColor.White;
        }

        ws.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"{title}.xlsx");
    }

    // ── Excel helper ──────────────────────────────────────────────────────────

    private FileContentResult ExcelFile(string name, string[] headers, List<object?[]> rows)
    {
        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add(name.Length > 31 ? name[..31] : name);

        for (int i = 0; i < headers.Length; i++)
        {
            var cell = ws.Cell(1, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#1e3a5f");
            cell.Style.Font.FontColor = XLColor.White;
        }

        for (int row = 0; row < rows.Count; row++)
            for (int col = 0; col < rows[row].Length; col++)
            {
                var val  = rows[row][col];
                var cell = ws.Cell(row + 2, col + 1);
                if      (val is decimal dm)  cell.Value = dm;
                else if (val is double  dbl) cell.Value = dbl;
                else if (val is int    iv)   cell.Value = iv;
                else                         cell.Value = val?.ToString() ?? "";
            }

        ws.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        var filename = $"{name}_{DateTime.Now:yyyyMMdd}.xlsx";
        return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", filename);
    }

    // ── Parse helpers ─────────────────────────────────────────────────────────

    private sealed record TimeLogRow(int EmployeeId, DateTime LogDateTime, string? Direction, string? MachineNumber);

    private static List<TimeLogRow> ParseExcelTimeLogs(IFormFile file)
    {
        using var stream = file.OpenReadStream();
        using var wb = new XLWorkbook(stream);
        var ws = wb.Worksheets.First();
        var rows = new List<TimeLogRow>();

        foreach (var row in ws.RowsUsed().Skip(1))
        {
            int empId       = int.TryParse(row.Cell(1).GetString(), out var e) ? e : 0;
            var dt          = row.Cell(2).TryGetValue(out DateTime d) ? d : default;
            string? dir     = row.Cell(3).GetString().Trim().NullIfEmpty();
            string? machine = row.Cell(4).GetString().Trim().NullIfEmpty();
            rows.Add(new(empId, dt, dir, machine));
        }

        return rows;
    }

    private static List<TimeLogRow> ParseCsvTimeLogs(IFormFile file)
    {
        using var reader = new StreamReader(file.OpenReadStream());
        var rows = new List<TimeLogRow>();
        string? line;
        bool first = true;

        while ((line = reader.ReadLine()) is not null)
        {
            if (first) { first = false; continue; }
            var cols = line.Split(',');
            if (cols.Length < 2) continue;
            int empId       = int.TryParse(cols[0].Trim(), out var e) ? e : 0;
            var dt          = DateTime.TryParse(cols[1].Trim(), out var d) ? d : default;
            string? dir     = cols.Length > 2 ? cols[2].Trim().NullIfEmpty() : null;
            string? machine = cols.Length > 3 ? cols[3].Trim().NullIfEmpty() : null;
            rows.Add(new(empId, dt, dir, machine));
        }

        return rows;
    }

    private sealed record LeaveBalanceRow(int EmployeeId, int LeaveTypeId, decimal DaysEntitled, DateOnly StartDate, DateOnly EndDate);

    private static List<LeaveBalanceRow> ParseExcelLeaveBalances(IFormFile file)
    {
        using var stream = file.OpenReadStream();
        using var wb = new XLWorkbook(stream);
        var ws = wb.Worksheets.First();
        var rows = new List<LeaveBalanceRow>();

        foreach (var row in ws.RowsUsed().Skip(1))
        {
            int empId    = int.TryParse(row.Cell(1).GetString(), out var e) ? e : 0;
            int ltId     = int.TryParse(row.Cell(2).GetString(), out var l) ? l : 0;
            decimal days = decimal.TryParse(row.Cell(3).GetString(), out var d) ? d : 0;
            DateOnly sd  = DateOnly.TryParse(row.Cell(4).GetString(), out var s) ? s : default;
            DateOnly ed  = DateOnly.TryParse(row.Cell(5).GetString(), out var end) ? end : default;
            rows.Add(new(empId, ltId, days, sd, ed));
        }

        return rows;
    }

    private static List<LeaveBalanceRow> ParseCsvLeaveBalances(IFormFile file)
    {
        using var reader = new StreamReader(file.OpenReadStream());
        var rows = new List<LeaveBalanceRow>();
        string? line;
        bool first = true;

        while ((line = reader.ReadLine()) is not null)
        {
            if (first) { first = false; continue; }
            var cols = line.Split(',');
            if (cols.Length < 5) continue;
            int empId    = int.TryParse(cols[0].Trim(), out var e) ? e : 0;
            int ltId     = int.TryParse(cols[1].Trim(), out var l) ? l : 0;
            decimal days = decimal.TryParse(cols[2].Trim(), out var d) ? d : 0;
            DateOnly sd  = DateOnly.TryParse(cols[3].Trim(), out var s) ? s : default;
            DateOnly ed  = DateOnly.TryParse(cols[4].Trim(), out var end) ? end : default;
            rows.Add(new(empId, ltId, days, sd, ed));
        }

        return rows;
    }

    // ── Employee lookup by StaffNo string ────────────────────────────────────

    private async Task<Employee?> FindEmployeeByStaffNo(string staffNoStr, CancellationToken ct)
    {
        if (!int.TryParse(staffNoStr, out var sn)) return null;
        return await db.Employees.FirstOrDefaultAsync(e => e.StaffNo == sn, ct);
    }

    // ── Generic helpers ───────────────────────────────────────────────────────

    private sealed record EmployeeRow(
        int StaffNo, string FullName, string? NameWithInitials,
        CallingTitle CallingTitle, string? CallingName,
        DateOnly DateOfBirth, Gender Gender, string WorkEmail,
        DateOnly JoinedDate, int OrgUnitId, EmploymentBasis Basis,
        string? NICNo, string? MobilePhone,
        decimal BasicSalary, bool EPF, bool ETF, bool Payee,
        int DesignationId, int GradeId);

    private static List<EmployeeRow> ParseExcelEmployees(IFormFile file)
    {
        using var stream = file.OpenReadStream();
        using var wb = new XLWorkbook(stream);
        var ws = wb.Worksheets.First();
        var rows = new List<EmployeeRow>();

        foreach (var row in ws.RowsUsed().Skip(1))
        {
            string[] c = Enumerable.Range(1, 19).Select(i => row.Cell(i).GetString().Trim()).ToArray();
            rows.Add(MapEmployeeRow(c));
        }

        return rows;
    }

    private static List<EmployeeRow> ParseCsvEmployees(IFormFile file)
    {
        using var reader = new StreamReader(file.OpenReadStream());
        var rows = new List<EmployeeRow>();
        string? line; bool first = true;

        while ((line = reader.ReadLine()) is not null)
        {
            if (first) { first = false; continue; }
            var c = line.Split(',').Select(x => x.Trim()).Concat(Enumerable.Repeat("", 19)).Take(19).ToArray();
            rows.Add(MapEmployeeRow(c));
        }

        return rows;
    }

    private static EmployeeRow MapEmployeeRow(string[] c)
    {
        int.TryParse(c[0], out var staffNo);
        var title = Enum.TryParse<CallingTitle>(c[3], true, out var t) ? t : CallingTitle.Mr;
        var gender = Enum.TryParse<Gender>(c[6], true, out var g) ? g : Gender.Male;
        var basis = Enum.TryParse<EmploymentBasis>(c[10], true, out var b) ? b : EmploymentBasis.Permanent;
        DateOnly.TryParse(c[5], out var dob);
        DateOnly.TryParse(c[8], out var joined);
        int.TryParse(c[9], out var orgId);
        decimal.TryParse(c[13], out var salary);
        int.TryParse(c[17], out var desigId);
        int.TryParse(c[18], out var gradeId);

        return new(staffNo, c[1], c[2].NullIfEmpty(), title, c[4].NullIfEmpty(), dob, gender,
            c[7], joined, orgId, basis, c[11].NullIfEmpty(), c[12].NullIfEmpty(),
            salary,
            c[14].Equals("true", StringComparison.OrdinalIgnoreCase),
            c[15].Equals("true", StringComparison.OrdinalIgnoreCase),
            c[16].Equals("true", StringComparison.OrdinalIgnoreCase),
            desigId, gradeId);
    }

    private static List<string[]> ParseExcelGeneric(IFormFile file, int minCols)
    {
        using var stream = file.OpenReadStream();
        using var wb = new XLWorkbook(stream);
        var ws = wb.Worksheets.First();
        var rows = new List<string[]>();

        foreach (var row in ws.RowsUsed().Skip(1))
            rows.Add(Enumerable.Range(1, Math.Max(minCols, row.LastCellUsed()?.Address.ColumnNumber ?? minCols))
                .Select(i => row.Cell(i).GetString().Trim())
                .Concat(Enumerable.Repeat("", minCols))
                .Take(minCols)
                .ToArray());

        return rows;
    }

    private static List<string[]> ParseCsvGeneric(IFormFile file, int minCols)
    {
        using var reader = new StreamReader(file.OpenReadStream());
        var rows = new List<string[]>();
        string? line; bool first = true;

        while ((line = reader.ReadLine()) is not null)
        {
            if (first) { first = false; continue; }
            rows.Add(line.Split(',').Select(x => x.Trim())
                .Concat(Enumerable.Repeat("", minCols))
                .Take(minCols)
                .ToArray());
        }

        return rows;
    }
}

file static class StringExtensions
{
    public static string? NullIfEmpty(this string? s) =>
        string.IsNullOrWhiteSpace(s) ? null : s;
}
