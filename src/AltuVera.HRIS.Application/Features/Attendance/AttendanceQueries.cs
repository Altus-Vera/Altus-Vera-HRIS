using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Attendance;

// ── DTOs ─────────────────────────────────────────────────────────────────────

public record ShiftEntryDto(int Id, string WorkingDate, string OnTime, string OffTime, decimal Duration);

public record EmployeeShiftEntryDto(int Id, int EmployeeId, string EmployeeName, string EmployeeNo, string WorkingDate, string OnTime, string OffTime, decimal DurationHours);

public record ShiftScheduleDto(
    int Id, string Name, string? Description,
    string StartDate, string EndDate,
    string StartTime, string EndTime,
    bool IncludeSaturdays, bool IncludeSundays,
    IReadOnlyList<ShiftEntryDto> Entries);

public record RosterShiftDto(int Id, string Name, string ShortCode, string? Description, string? StartTime, string? EndTime, string? ColorCode);

public record RosterEntryDto(int EmployeeId, int Day, int? RosterShiftId, string? RosterShiftCode);

public record RosterDto(int Id, string Name, string Month, int RosterShiftId, string RosterShiftName, IReadOnlyList<RosterEntryDto> Entries);
public record RosterListDto(int Id, string Name, string Month, string RosterShiftName);

public record TimeLogDto(int Id, string LogDateTime, string Direction, string? MachineNumber, string? EnrollNumber, int? EmployeeId, string? EmployeeName, bool IsIgnored);

public record CompanyHolidayDto(int Id, string Date, string? Description, bool IsStatutory, bool IsPoyaDay);

public record SpecialWorkingDayDto(int Id, string Date, string? Description, int? LocationId, string? LocationName);

public record EmployeeHolidayDto(int Id, int EmployeeId, string EmployeeName, string Date, string? Description);

public record LeaveTypeDto(int Id, string Name, string Code, bool IsShortLeave, int? ShortLeaveMinutes, bool IsActive);

public record LeaveEntitlementDto(int Id, int EmployeeId, string EmployeeName, string EmployeeNo, int LeaveTypeId, string LeaveTypeName, string StartDate, string EndDate, decimal DaysEntitled);

public record LeaveDto(
    int Id, int EmployeeId, string EmployeeName, string EmployeeNo, string? OrgUnitName,
    int LeaveTypeId, string LeaveTypeName, string Date, decimal LeaveDays,
    int? CoverPersonId, string? CoverPersonName, string? Reason,
    string Status, string EnteredDate, string? ApprovedAt);

// ── Queries ───────────────────────────────────────────────────────────────────

public record GetShiftSchedulesQuery : IRequest<IReadOnlyList<ShiftScheduleDto>>;

public class GetShiftSchedulesHandler(IApplicationDbContext db)
    : IRequestHandler<GetShiftSchedulesQuery, IReadOnlyList<ShiftScheduleDto>>
{
    public async Task<IReadOnlyList<ShiftScheduleDto>> Handle(GetShiftSchedulesQuery _, CancellationToken ct)
    {
        var list = await db.ShiftSchedules
            .Include(s => s.Entries)
            .OrderByDescending(s => s.StartDate)
            .ToListAsync(ct);

        return list.Select(s => new ShiftScheduleDto(
            s.Id, s.Name, s.Description,
            s.StartDate.ToString("yyyy-MM-dd"),
            s.EndDate.ToString("yyyy-MM-dd"),
            s.StartTime.ToString("HH:mm"),
            s.EndTime.ToString("HH:mm"),
            s.IncludeSaturdays, s.IncludeSundays,
            s.Entries.OrderBy(e => e.WorkingDate)
                .Select(e => new ShiftEntryDto(e.Id, e.WorkingDate.ToString("yyyy-MM-dd"), e.OnTime.ToString("HH:mm"), e.OffTime.ToString("HH:mm"), e.Duration))
                .ToList()
        )).ToList();
    }
}

public record GetEmployeeShiftEntriesQuery(DateOnly? From, DateOnly? To, int? EmployeeId) : IRequest<IReadOnlyList<EmployeeShiftEntryDto>>;

public class GetEmployeeShiftEntriesHandler(IApplicationDbContext db)
    : IRequestHandler<GetEmployeeShiftEntriesQuery, IReadOnlyList<EmployeeShiftEntryDto>>
{
    public async Task<IReadOnlyList<EmployeeShiftEntryDto>> Handle(GetEmployeeShiftEntriesQuery q, CancellationToken ct)
    {
        var query = db.EmployeeShiftEntries
            .Include(e => e.Employee)
            .AsQueryable();
        if (q.From.HasValue) query = query.Where(e => e.WorkingDate >= q.From.Value);
        if (q.To.HasValue) query = query.Where(e => e.WorkingDate <= q.To.Value);
        if (q.EmployeeId.HasValue) query = query.Where(e => e.EmployeeId == q.EmployeeId.Value);

        var list = await query.OrderBy(e => e.WorkingDate).ThenBy(e => e.EmployeeId).ToListAsync(ct);
        return list.Select(e => new EmployeeShiftEntryDto(
            e.Id, e.EmployeeId,
            e.Employee!.FullName,
            e.Employee!.EmployeeNumber,
            e.WorkingDate.ToString("yyyy-MM-dd"),
            e.OnTime.ToString("HH:mm"),
            e.OffTime.ToString("HH:mm"),
            e.DurationHours)).ToList();
    }
}

public record GetRosterShiftsQuery : IRequest<IReadOnlyList<RosterShiftDto>>;

public class GetRosterShiftsHandler(IApplicationDbContext db)
    : IRequestHandler<GetRosterShiftsQuery, IReadOnlyList<RosterShiftDto>>
{
    public async Task<IReadOnlyList<RosterShiftDto>> Handle(GetRosterShiftsQuery _, CancellationToken ct)
    {
        return await db.RosterShifts
            .OrderBy(r => r.Name)
            .Select(r => new RosterShiftDto(r.Id, r.Name, r.ShortCode, r.Description,
                r.StartTime.HasValue ? r.StartTime.Value.ToString("HH:mm") : null,
                r.EndTime.HasValue ? r.EndTime.Value.ToString("HH:mm") : null,
                r.ColorCode))
            .ToListAsync(ct);
    }
}

public record GetRostersQuery(int? Year, int? Month) : IRequest<IReadOnlyList<RosterListDto>>;

public class GetRostersHandler(IApplicationDbContext db)
    : IRequestHandler<GetRostersQuery, IReadOnlyList<RosterListDto>>
{
    public async Task<IReadOnlyList<RosterListDto>> Handle(GetRostersQuery q, CancellationToken ct)
    {
        var query = db.Rosters.Include(r => r.Entries).AsQueryable();
        if (q.Year.HasValue) query = query.Where(r => r.Month.Year == q.Year.Value);
        if (q.Month.HasValue) query = query.Where(r => r.Month.Month == q.Month.Value);

        var rosters = await query.OrderByDescending(r => r.Month).ToListAsync(ct);
        var shiftIds = rosters.Select(r => r.RosterShiftId).Distinct().ToList();
        var shifts = await db.RosterShifts.Where(s => shiftIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id, ct);

        return rosters.Select(r => new RosterListDto(r.Id, r.Name, r.Month.ToString("yyyy-MM-dd"), shifts.TryGetValue(r.RosterShiftId, out var s) ? s.Name : "")).ToList();
    }
}

public record GetRosterByIdQuery(int Id) : IRequest<RosterDto?>;

public class GetRosterByIdHandler(IApplicationDbContext db)
    : IRequestHandler<GetRosterByIdQuery, RosterDto?>
{
    public async Task<RosterDto?> Handle(GetRosterByIdQuery q, CancellationToken ct)
    {
        var roster = await db.Rosters.Include(r => r.Entries).FirstOrDefaultAsync(r => r.Id == q.Id, ct);
        if (roster is null) return null;

        var shift = await db.RosterShifts.FindAsync([roster.RosterShiftId], ct);
        var rosterShiftIds = roster.Entries.Where(e => e.RosterShiftId.HasValue).Select(e => e.RosterShiftId!.Value).Distinct().ToList();
        var entryShifts = await db.RosterShifts.Where(s => rosterShiftIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id, ct);

        var entries = roster.Entries.Select(e => new RosterEntryDto(
            e.EmployeeId, e.Day, e.RosterShiftId,
            e.RosterShiftId.HasValue && entryShifts.TryGetValue(e.RosterShiftId.Value, out var es) ? es.ShortCode : null
        )).ToList();

        return new RosterDto(roster.Id, roster.Name, roster.Month.ToString("yyyy-MM-dd"), roster.RosterShiftId, shift?.Name ?? "", entries);
    }
}

public record GetTimeLogsQuery(DateOnly? From, DateOnly? To, int? EmployeeId) : IRequest<IReadOnlyList<TimeLogDto>>;

public class GetTimeLogsHandler(IApplicationDbContext db)
    : IRequestHandler<GetTimeLogsQuery, IReadOnlyList<TimeLogDto>>
{
    public async Task<IReadOnlyList<TimeLogDto>> Handle(GetTimeLogsQuery q, CancellationToken ct)
    {
        var query = db.TimeLogs.AsQueryable();
        if (q.From.HasValue) query = query.Where(t => DateOnly.FromDateTime(t.LogDateTime) >= q.From.Value);
        if (q.To.HasValue) query = query.Where(t => DateOnly.FromDateTime(t.LogDateTime) <= q.To.Value);
        if (q.EmployeeId.HasValue) query = query.Where(t => t.EmployeeId == q.EmployeeId.Value);

        var logs = await query.OrderByDescending(t => t.LogDateTime).Take(500).ToListAsync(ct);
        var empIds = logs.Where(l => l.EmployeeId.HasValue).Select(l => l.EmployeeId!.Value).Distinct().ToList();
        var emps = await db.Employees.Where(e => empIds.Contains(e.Id)).ToDictionaryAsync(e => e.Id, e => e.FullName, ct);

        return logs.Select(l => new TimeLogDto(
            l.Id, l.LogDateTime.ToString("yyyy-MM-dd HH:mm:ss"),
            l.Direction, l.MachineNumber, l.EnrollNumber,
            l.EmployeeId,
            l.EmployeeId.HasValue && emps.TryGetValue(l.EmployeeId.Value, out var n) ? n : null,
            l.IsIgnored
        )).ToList();
    }
}

public record GetCompanyHolidaysQuery(int? Year) : IRequest<IReadOnlyList<CompanyHolidayDto>>;

public class GetCompanyHolidaysHandler(IApplicationDbContext db)
    : IRequestHandler<GetCompanyHolidaysQuery, IReadOnlyList<CompanyHolidayDto>>
{
    public async Task<IReadOnlyList<CompanyHolidayDto>> Handle(GetCompanyHolidaysQuery q, CancellationToken ct)
    {
        var query = db.CompanyHolidays.AsQueryable();
        if (q.Year.HasValue) query = query.Where(h => h.Date.Year == q.Year.Value);
        return await query.OrderBy(h => h.Date)
            .Select(h => new CompanyHolidayDto(h.Id, h.Date.ToString("yyyy-MM-dd"), h.Description, h.IsStatutory, h.IsPoyaDay))
            .ToListAsync(ct);
    }
}

public record GetSpecialWorkingDaysQuery(DateOnly? From, DateOnly? To) : IRequest<IReadOnlyList<SpecialWorkingDayDto>>;

public class GetSpecialWorkingDaysHandler(IApplicationDbContext db)
    : IRequestHandler<GetSpecialWorkingDaysQuery, IReadOnlyList<SpecialWorkingDayDto>>
{
    public async Task<IReadOnlyList<SpecialWorkingDayDto>> Handle(GetSpecialWorkingDaysQuery q, CancellationToken ct)
    {
        var query = db.SpecialWorkingDays.AsQueryable();
        if (q.From.HasValue) query = query.Where(s => s.Date >= q.From.Value);
        if (q.To.HasValue) query = query.Where(s => s.Date <= q.To.Value);

        var days = await query.OrderBy(s => s.Date).ToListAsync(ct);
        var locIds = days.Where(d => d.LocationId.HasValue).Select(d => d.LocationId!.Value).Distinct().ToList();
        var locs = await db.Locations.Where(l => locIds.Contains(l.Id)).ToDictionaryAsync(l => l.Id, l => l.Name, ct);

        return days.Select(d => new SpecialWorkingDayDto(
            d.Id, d.Date.ToString("yyyy-MM-dd"), d.Description, d.LocationId,
            d.LocationId.HasValue && locs.TryGetValue(d.LocationId.Value, out var n) ? n : null
        )).ToList();
    }
}

public record GetEmployeeHolidaysQuery(DateOnly? From, DateOnly? To, int? EmployeeId) : IRequest<IReadOnlyList<EmployeeHolidayDto>>;

public class GetEmployeeHolidaysHandler(IApplicationDbContext db)
    : IRequestHandler<GetEmployeeHolidaysQuery, IReadOnlyList<EmployeeHolidayDto>>
{
    public async Task<IReadOnlyList<EmployeeHolidayDto>> Handle(GetEmployeeHolidaysQuery q, CancellationToken ct)
    {
        var query = db.EmployeeHolidays.AsQueryable();
        if (q.From.HasValue) query = query.Where(h => h.Date >= q.From.Value);
        if (q.To.HasValue) query = query.Where(h => h.Date <= q.To.Value);
        if (q.EmployeeId.HasValue) query = query.Where(h => h.EmployeeId == q.EmployeeId.Value);

        var holidays = await query.OrderByDescending(h => h.Date).ToListAsync(ct);
        var empIds = holidays.Select(h => h.EmployeeId).Distinct().ToList();
        var emps = await db.Employees.Where(e => empIds.Contains(e.Id)).ToDictionaryAsync(e => e.Id, e => e.FullName, ct);

        return holidays.Select(h => new EmployeeHolidayDto(
            h.Id, h.EmployeeId,
            emps.TryGetValue(h.EmployeeId, out var n) ? n : "",
            h.Date.ToString("yyyy-MM-dd"), h.Description
        )).ToList();
    }
}

public record GetLeaveTypesQuery(bool? ActiveOnly = true) : IRequest<IReadOnlyList<LeaveTypeDto>>;

public class GetLeaveTypesHandler(IApplicationDbContext db)
    : IRequestHandler<GetLeaveTypesQuery, IReadOnlyList<LeaveTypeDto>>
{
    public async Task<IReadOnlyList<LeaveTypeDto>> Handle(GetLeaveTypesQuery q, CancellationToken ct)
    {
        var query = db.LeaveTypes.AsQueryable();
        if (q.ActiveOnly == true) query = query.Where(lt => lt.IsActive);
        return await query.OrderBy(lt => lt.Name)
            .Select(lt => new LeaveTypeDto(lt.Id, lt.Name, lt.Code, lt.IsShortLeave, lt.ShortLeaveMinutes, lt.IsActive))
            .ToListAsync(ct);
    }
}

public record GetLeaveEntitlementsQuery(int? EmployeeId, int? Year) : IRequest<IReadOnlyList<LeaveEntitlementDto>>;

public class GetLeaveEntitlementsHandler(IApplicationDbContext db)
    : IRequestHandler<GetLeaveEntitlementsQuery, IReadOnlyList<LeaveEntitlementDto>>
{
    public async Task<IReadOnlyList<LeaveEntitlementDto>> Handle(GetLeaveEntitlementsQuery q, CancellationToken ct)
    {
        var query = db.LeaveEntitlements.Include(le => le.LeaveType).AsQueryable();
        if (q.EmployeeId.HasValue) query = query.Where(le => le.EmployeeId == q.EmployeeId.Value);
        if (q.Year.HasValue) query = query.Where(le => le.StartDate.Year == q.Year.Value || le.EndDate.Year == q.Year.Value);

        var entitlements = await query.OrderBy(le => le.EmployeeId).ToListAsync(ct);
        var empIds = entitlements.Select(e => e.EmployeeId).Distinct().ToList();
        var emps = await db.Employees.Where(e => empIds.Contains(e.Id)).ToDictionaryAsync(e => e.Id, e => new { Name = e.FullName, e.EmployeeNumber }, ct);

        return entitlements.Select(le => new LeaveEntitlementDto(
            le.Id, le.EmployeeId,
            emps.TryGetValue(le.EmployeeId, out var e) ? e.Name : "",
            emps.TryGetValue(le.EmployeeId, out var e2) ? e2.EmployeeNumber : "",
            le.LeaveTypeId, le.LeaveType?.Name ?? "",
            le.StartDate.ToString("yyyy-MM-dd"), le.EndDate.ToString("yyyy-MM-dd"),
            le.DaysEntitled
        )).ToList();
    }
}

public record GetLeavesQuery(LeaveStatus? Status, int? EmployeeId, DateOnly? From, DateOnly? To) : IRequest<IReadOnlyList<LeaveDto>>;

public class GetLeavesHandler(IApplicationDbContext db)
    : IRequestHandler<GetLeavesQuery, IReadOnlyList<LeaveDto>>
{
    public async Task<IReadOnlyList<LeaveDto>> Handle(GetLeavesQuery q, CancellationToken ct)
    {
        var query = db.Leaves.Include(l => l.LeaveType).AsQueryable();
        if (q.Status.HasValue) query = query.Where(l => l.Status == q.Status.Value);
        if (q.EmployeeId.HasValue) query = query.Where(l => l.EmployeeId == q.EmployeeId.Value);
        if (q.From.HasValue) query = query.Where(l => l.Date >= q.From.Value);
        if (q.To.HasValue) query = query.Where(l => l.Date <= q.To.Value);

        var leaves = await query.OrderByDescending(l => l.Date).ToListAsync(ct);
        var empIds = leaves.Select(l => l.EmployeeId)
            .Concat(leaves.Where(l => l.CoverPersonId.HasValue).Select(l => l.CoverPersonId!.Value))
            .Distinct().ToList();
        var emps = await db.Employees
            .Where(e => empIds.Contains(e.Id))
            .ToDictionaryAsync(e => e.Id, e => new { Name = e.FullName, e.EmployeeNumber, e.OrgUnitId }, ct);
        var orgUnitIds = emps.Values.Select(e => e.OrgUnitId).Distinct().ToList();
        var orgUnits = await db.OrgUnits
            .Where(o => orgUnitIds.Contains(o.Id))
            .ToDictionaryAsync(o => o.Id, o => o.Name, ct);

        return leaves.Select(l => new LeaveDto(
            l.Id, l.EmployeeId,
            emps.TryGetValue(l.EmployeeId, out var emp) ? emp.Name : "",
            emps.TryGetValue(l.EmployeeId, out var emp2) ? emp2.EmployeeNumber : "",
            emps.TryGetValue(l.EmployeeId, out var emp3) && orgUnits.TryGetValue(emp3.OrgUnitId, out var ou) ? ou : null,
            l.LeaveTypeId, l.LeaveType?.Name ?? "",
            l.Date.ToString("yyyy-MM-dd"), l.LeaveDays,
            l.CoverPersonId,
            l.CoverPersonId.HasValue && emps.TryGetValue(l.CoverPersonId.Value, out var cp) ? cp.Name : null,
            l.Reason, l.Status.ToString(),
            l.CreatedAt.ToString("yyyy-MM-dd"),
            l.ApprovedAt?.ToString("yyyy-MM-dd")
        )).ToList();
    }
}
