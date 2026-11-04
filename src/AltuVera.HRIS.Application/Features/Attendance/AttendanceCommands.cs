using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Attendance;
using AltuVera.HRIS.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Attendance;

// ── Shift Schedule ───────────────────────────────────────────────────────────

public record CreateShiftScheduleCommand(
    string Name, string? Description,
    DateOnly StartDate, DateOnly EndDate,
    TimeOnly StartTime, TimeOnly EndTime,
    bool IncludeSaturdays, bool IncludeSundays) : IRequest<int>;

public class CreateShiftScheduleHandler(IApplicationDbContext db)
    : IRequestHandler<CreateShiftScheduleCommand, int>
{
    public async Task<int> Handle(CreateShiftScheduleCommand c, CancellationToken ct)
    {
        var schedule = ShiftSchedule.Create(c.Name, c.Description, c.StartDate, c.EndDate, c.StartTime, c.EndTime, c.IncludeSaturdays, c.IncludeSundays);
        db.ShiftSchedules.Add(schedule);
        await db.SaveChangesAsync(ct);
        return schedule.Id;
    }
}

public record DeleteShiftScheduleCommand(int Id) : IRequest;

public class DeleteShiftScheduleHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteShiftScheduleCommand>
{
    public async Task Handle(DeleteShiftScheduleCommand c, CancellationToken ct)
    {
        var schedule = await db.ShiftSchedules.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"ShiftSchedule {c.Id} not found");
        schedule.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Roster Shift ─────────────────────────────────────────────────────────────

public record CreateRosterShiftCommand(string Name, string ShortCode, string? Description, TimeOnly? StartTime, TimeOnly? EndTime, string? ColorCode) : IRequest<int>;

public class CreateRosterShiftHandler(IApplicationDbContext db)
    : IRequestHandler<CreateRosterShiftCommand, int>
{
    public async Task<int> Handle(CreateRosterShiftCommand c, CancellationToken ct)
    {
        var shift = RosterShift.Create(c.Name, c.ShortCode, c.Description, c.StartTime, c.EndTime, c.ColorCode);
        db.RosterShifts.Add(shift);
        await db.SaveChangesAsync(ct);
        return shift.Id;
    }
}

public record UpdateRosterShiftCommand(int Id, string Name, string ShortCode, string? Description, TimeOnly? StartTime, TimeOnly? EndTime, string? ColorCode) : IRequest;

public class UpdateRosterShiftHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateRosterShiftCommand>
{
    public async Task Handle(UpdateRosterShiftCommand c, CancellationToken ct)
    {
        var shift = await db.RosterShifts.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"RosterShift {c.Id} not found");
        shift.Update(c.Name, c.ShortCode, c.Description, c.StartTime, c.EndTime, c.ColorCode);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteRosterShiftCommand(int Id) : IRequest;

public class DeleteRosterShiftHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteRosterShiftCommand>
{
    public async Task Handle(DeleteRosterShiftCommand c, CancellationToken ct)
    {
        var shift = await db.RosterShifts.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"RosterShift {c.Id} not found");
        shift.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Roster ───────────────────────────────────────────────────────────────────

public record CreateRosterCommand(string Name, DateOnly Month, int RosterShiftId) : IRequest<int>;

public class CreateRosterHandler(IApplicationDbContext db)
    : IRequestHandler<CreateRosterCommand, int>
{
    public async Task<int> Handle(CreateRosterCommand c, CancellationToken ct)
    {
        var roster = Roster.Create(c.Name, c.Month, c.RosterShiftId);
        db.Rosters.Add(roster);
        await db.SaveChangesAsync(ct);
        return roster.Id;
    }
}

public record SetRosterEntryCommand(int RosterId, int EmployeeId, int Day, int? RosterShiftId) : IRequest;

public class SetRosterEntryHandler(IApplicationDbContext db)
    : IRequestHandler<SetRosterEntryCommand>
{
    public async Task Handle(SetRosterEntryCommand c, CancellationToken ct)
    {
        var roster = await db.Rosters.Include(r => r.Entries).FirstOrDefaultAsync(r => r.Id == c.RosterId, ct)
            ?? throw new KeyNotFoundException($"Roster {c.RosterId} not found");
        roster.SetEntry(c.EmployeeId, c.Day, c.RosterShiftId);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteRosterCommand(int Id) : IRequest;

public class DeleteRosterHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteRosterCommand>
{
    public async Task Handle(DeleteRosterCommand c, CancellationToken ct)
    {
        var roster = await db.Rosters.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"Roster {c.Id} not found");
        roster.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Time Log ─────────────────────────────────────────────────────────────────

public record CreateTimeLogCommand(DateTime LogDateTime, string Direction, string? MachineNumber, string? EnrollNumber, int? EmployeeId) : IRequest<int>;

public class CreateTimeLogHandler(IApplicationDbContext db)
    : IRequestHandler<CreateTimeLogCommand, int>
{
    public async Task<int> Handle(CreateTimeLogCommand c, CancellationToken ct)
    {
        var log = TimeLog.Create(c.LogDateTime, c.Direction, c.MachineNumber, c.EnrollNumber, c.EmployeeId);
        db.TimeLogs.Add(log);
        await db.SaveChangesAsync(ct);
        return log.Id;
    }
}

public record ToggleTimeLogIgnoredCommand(int Id, bool IsIgnored) : IRequest;

public class ToggleTimeLogIgnoredHandler(IApplicationDbContext db)
    : IRequestHandler<ToggleTimeLogIgnoredCommand>
{
    public async Task Handle(ToggleTimeLogIgnoredCommand c, CancellationToken ct)
    {
        var log = await db.TimeLogs.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"TimeLog {c.Id} not found");
        log.SetIgnored(c.IsIgnored);
        await db.SaveChangesAsync(ct);
    }
}

// ── Company Holiday ──────────────────────────────────────────────────────────

public record CreateCompanyHolidayCommand(DateOnly Date, string? Description, bool IsStatutory, bool IsPoyaDay) : IRequest<int>;

public class CreateCompanyHolidayHandler(IApplicationDbContext db)
    : IRequestHandler<CreateCompanyHolidayCommand, int>
{
    public async Task<int> Handle(CreateCompanyHolidayCommand c, CancellationToken ct)
    {
        var holiday = CompanyHoliday.Create(c.Date, c.Description, c.IsStatutory, c.IsPoyaDay);
        db.CompanyHolidays.Add(holiday);
        await db.SaveChangesAsync(ct);
        return holiday.Id;
    }
}

public record UpdateCompanyHolidayCommand(int Id, DateOnly Date, string? Description, bool IsStatutory, bool IsPoyaDay) : IRequest;

public class UpdateCompanyHolidayHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateCompanyHolidayCommand>
{
    public async Task Handle(UpdateCompanyHolidayCommand c, CancellationToken ct)
    {
        var holiday = await db.CompanyHolidays.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"CompanyHoliday {c.Id} not found");
        holiday.Update(c.Date, c.Description, c.IsStatutory, c.IsPoyaDay);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteCompanyHolidayCommand(int Id) : IRequest;

public class DeleteCompanyHolidayHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteCompanyHolidayCommand>
{
    public async Task Handle(DeleteCompanyHolidayCommand c, CancellationToken ct)
    {
        var holiday = await db.CompanyHolidays.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"CompanyHoliday {c.Id} not found");
        holiday.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Special Working Day ──────────────────────────────────────────────────────

public record CreateSpecialWorkingDayCommand(DateOnly Date, string? Description, int? LocationId) : IRequest<int>;

public class CreateSpecialWorkingDayHandler(IApplicationDbContext db)
    : IRequestHandler<CreateSpecialWorkingDayCommand, int>
{
    public async Task<int> Handle(CreateSpecialWorkingDayCommand c, CancellationToken ct)
    {
        var day = SpecialWorkingDay.Create(c.Date, c.Description, c.LocationId);
        db.SpecialWorkingDays.Add(day);
        await db.SaveChangesAsync(ct);
        return day.Id;
    }
}

public record UpdateSpecialWorkingDayCommand(int Id, DateOnly Date, string? Description, int? LocationId) : IRequest;

public class UpdateSpecialWorkingDayHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateSpecialWorkingDayCommand>
{
    public async Task Handle(UpdateSpecialWorkingDayCommand c, CancellationToken ct)
    {
        var day = await db.SpecialWorkingDays.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"SpecialWorkingDay {c.Id} not found");
        day.Update(c.Date, c.Description, c.LocationId);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteSpecialWorkingDayCommand(int Id) : IRequest;

public class DeleteSpecialWorkingDayHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteSpecialWorkingDayCommand>
{
    public async Task Handle(DeleteSpecialWorkingDayCommand c, CancellationToken ct)
    {
        var day = await db.SpecialWorkingDays.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"SpecialWorkingDay {c.Id} not found");
        day.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Employee Holiday ─────────────────────────────────────────────────────────

public record CreateEmployeeHolidayCommand(int EmployeeId, DateOnly Date, string? Description) : IRequest<int>;

public class CreateEmployeeHolidayHandler(IApplicationDbContext db)
    : IRequestHandler<CreateEmployeeHolidayCommand, int>
{
    public async Task<int> Handle(CreateEmployeeHolidayCommand c, CancellationToken ct)
    {
        var holiday = EmployeeHoliday.Create(c.EmployeeId, c.Date, c.Description);
        db.EmployeeHolidays.Add(holiday);
        await db.SaveChangesAsync(ct);
        return holiday.Id;
    }
}

public record UpdateEmployeeHolidayCommand(int Id, DateOnly Date, string? Description) : IRequest;

public class UpdateEmployeeHolidayHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateEmployeeHolidayCommand>
{
    public async Task Handle(UpdateEmployeeHolidayCommand c, CancellationToken ct)
    {
        var holiday = await db.EmployeeHolidays.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"EmployeeHoliday {c.Id} not found");
        holiday.Update(c.Date, c.Description);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteEmployeeHolidayCommand(int Id) : IRequest;

public class DeleteEmployeeHolidayHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteEmployeeHolidayCommand>
{
    public async Task Handle(DeleteEmployeeHolidayCommand c, CancellationToken ct)
    {
        var holiday = await db.EmployeeHolidays.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"EmployeeHoliday {c.Id} not found");
        holiday.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Leave Type ───────────────────────────────────────────────────────────────

public record CreateLeaveTypeCommand(string Name, string Code, bool IsShortLeave, int? ShortLeaveMinutes) : IRequest<int>;

public class CreateLeaveTypeHandler(IApplicationDbContext db)
    : IRequestHandler<CreateLeaveTypeCommand, int>
{
    public async Task<int> Handle(CreateLeaveTypeCommand c, CancellationToken ct)
    {
        var lt = LeaveTypeMaster.Create(c.Name, c.Code, c.IsShortLeave, c.ShortLeaveMinutes);
        db.LeaveTypes.Add(lt);
        await db.SaveChangesAsync(ct);
        return lt.Id;
    }
}

public record UpdateLeaveTypeCommand(int Id, string Name, string Code, bool IsShortLeave, int? ShortLeaveMinutes, bool IsActive) : IRequest;

public class UpdateLeaveTypeHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateLeaveTypeCommand>
{
    public async Task Handle(UpdateLeaveTypeCommand c, CancellationToken ct)
    {
        var lt = await db.LeaveTypes.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"LeaveTypeMaster {c.Id} not found");
        lt.Update(c.Name, c.Code, c.IsShortLeave, c.ShortLeaveMinutes, c.IsActive);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteLeaveTypeCommand(int Id) : IRequest;

public class DeleteLeaveTypeHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteLeaveTypeCommand>
{
    public async Task Handle(DeleteLeaveTypeCommand c, CancellationToken ct)
    {
        var lt = await db.LeaveTypes.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"LeaveTypeMaster {c.Id} not found");
        lt.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Leave Entitlement ────────────────────────────────────────────────────────

public record CreateLeaveEntitlementCommand(int EmployeeId, int LeaveTypeId, DateOnly StartDate, DateOnly EndDate, decimal DaysEntitled) : IRequest<int>;

public class CreateLeaveEntitlementHandler(IApplicationDbContext db)
    : IRequestHandler<CreateLeaveEntitlementCommand, int>
{
    public async Task<int> Handle(CreateLeaveEntitlementCommand c, CancellationToken ct)
    {
        var entitlement = LeaveEntitlement.Create(c.EmployeeId, c.LeaveTypeId, c.StartDate, c.EndDate, c.DaysEntitled);
        db.LeaveEntitlements.Add(entitlement);
        await db.SaveChangesAsync(ct);
        return entitlement.Id;
    }
}

public record UpdateLeaveEntitlementCommand(int Id, int LeaveTypeId, DateOnly StartDate, DateOnly EndDate, decimal DaysEntitled) : IRequest;

public class UpdateLeaveEntitlementHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateLeaveEntitlementCommand>
{
    public async Task Handle(UpdateLeaveEntitlementCommand c, CancellationToken ct)
    {
        var entitlement = await db.LeaveEntitlements.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"LeaveEntitlement {c.Id} not found");
        entitlement.Update(c.LeaveTypeId, c.StartDate, c.EndDate, c.DaysEntitled);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteLeaveEntitlementCommand(int Id) : IRequest;

public class DeleteLeaveEntitlementHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteLeaveEntitlementCommand>
{
    public async Task Handle(DeleteLeaveEntitlementCommand c, CancellationToken ct)
    {
        var entitlement = await db.LeaveEntitlements.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"LeaveEntitlement {c.Id} not found");
        entitlement.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Leave ────────────────────────────────────────────────────────────────────

public record ApplyLeaveCommand(int EmployeeId, int LeaveTypeId, DateOnly Date, decimal LeaveDays, int? CoverPersonId, string? Reason) : IRequest<int>;

public class ApplyLeaveHandler(IApplicationDbContext db)
    : IRequestHandler<ApplyLeaveCommand, int>
{
    public async Task<int> Handle(ApplyLeaveCommand c, CancellationToken ct)
    {
        var leave = Leave.Apply(c.EmployeeId, c.LeaveTypeId, c.Date, c.LeaveDays, c.CoverPersonId, c.Reason);
        db.Leaves.Add(leave);
        await db.SaveChangesAsync(ct);
        return leave.Id;
    }
}

public record UpdateLeaveCommand(int Id, int LeaveTypeId, DateOnly Date, decimal LeaveDays, int? CoverPersonId, string? Reason) : IRequest;

public class UpdateLeaveHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateLeaveCommand>
{
    public async Task Handle(UpdateLeaveCommand c, CancellationToken ct)
    {
        var leave = await db.Leaves.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"Leave {c.Id} not found");
        leave.Update(c.LeaveTypeId, c.Date, c.LeaveDays, c.CoverPersonId, c.Reason);
        await db.SaveChangesAsync(ct);
    }
}

public record ApproveLeaveCommand(int Id, string ApprovedByUserId) : IRequest;

public class ApproveLeaveHandler(IApplicationDbContext db)
    : IRequestHandler<ApproveLeaveCommand>
{
    public async Task Handle(ApproveLeaveCommand c, CancellationToken ct)
    {
        var leave = await db.Leaves.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"Leave {c.Id} not found");
        leave.Approve(c.ApprovedByUserId);
        await db.SaveChangesAsync(ct);
    }
}

public record RejectLeaveCommand(int Id, string ApprovedByUserId, string RejectionReason) : IRequest;

public class RejectLeaveHandler(IApplicationDbContext db)
    : IRequestHandler<RejectLeaveCommand>
{
    public async Task Handle(RejectLeaveCommand c, CancellationToken ct)
    {
        var leave = await db.Leaves.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"Leave {c.Id} not found");
        leave.Reject(c.ApprovedByUserId, c.RejectionReason);
        await db.SaveChangesAsync(ct);
    }
}

public record CancelLeaveCommand(int Id) : IRequest;

public class CancelLeaveHandler(IApplicationDbContext db)
    : IRequestHandler<CancelLeaveCommand>
{
    public async Task Handle(CancelLeaveCommand c, CancellationToken ct)
    {
        var leave = await db.Leaves.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"Leave {c.Id} not found");
        leave.Cancel();
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteLeaveCommand(int Id) : IRequest;

public class DeleteLeaveHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteLeaveCommand>
{
    public async Task Handle(DeleteLeaveCommand c, CancellationToken ct)
    {
        var leave = await db.Leaves.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"Leave {c.Id} not found");
        leave.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}

// ── Employee Shift Entry ─────────────────────────────────────────────────────

public record CreateEmployeeShiftEntryCommand(int EmployeeId, DateOnly WorkingDate, TimeOnly OnTime, TimeOnly OffTime, decimal DurationHours) : IRequest<int>;

public class CreateEmployeeShiftEntryHandler(IApplicationDbContext db)
    : IRequestHandler<CreateEmployeeShiftEntryCommand, int>
{
    public async Task<int> Handle(CreateEmployeeShiftEntryCommand c, CancellationToken ct)
    {
        var entry = Domain.Entities.Attendance.EmployeeShiftEntry.Create(c.EmployeeId, c.WorkingDate, c.OnTime, c.OffTime, c.DurationHours);
        db.EmployeeShiftEntries.Add(entry);
        await db.SaveChangesAsync(ct);
        return entry.Id;
    }
}

public record UpdateEmployeeShiftEntryCommand(int Id, DateOnly WorkingDate, TimeOnly OnTime, TimeOnly OffTime, decimal DurationHours) : IRequest;

public class UpdateEmployeeShiftEntryHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateEmployeeShiftEntryCommand>
{
    public async Task Handle(UpdateEmployeeShiftEntryCommand c, CancellationToken ct)
    {
        var entry = await db.EmployeeShiftEntries.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"EmployeeShiftEntry {c.Id} not found");
        entry.Update(c.WorkingDate, c.OnTime, c.OffTime, c.DurationHours);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteEmployeeShiftEntryCommand(int Id) : IRequest;

public class DeleteEmployeeShiftEntryHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteEmployeeShiftEntryCommand>
{
    public async Task Handle(DeleteEmployeeShiftEntryCommand c, CancellationToken ct)
    {
        var entry = await db.EmployeeShiftEntries.FindAsync([c.Id], ct)
            ?? throw new KeyNotFoundException($"EmployeeShiftEntry {c.Id} not found");
        entry.SoftDelete();
        await db.SaveChangesAsync(ct);
    }
}
