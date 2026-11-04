using AltuVera.HRIS.Application.Features.Attendance;
using AltuVera.HRIS.Domain.Enums;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AltuVera.HRIS.API.Controllers.v1;

[Authorize]
[ApiController]
[Route("api/v1/attendance")]
public class AttendanceController(IMediator mediator) : ControllerBase
{
    // ── Shift Schedules ───────────────────────────────────────────────────────

    [HttpGet("shifts")]
    public async Task<IActionResult> GetShifts(CancellationToken ct) =>
        Ok(await mediator.Send(new GetShiftSchedulesQuery(), ct));

    [HttpPost("shifts")]
    public async Task<IActionResult> CreateShift([FromBody] CreateShiftBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateShiftScheduleCommand(
            b.Name, b.Description,
            DateOnly.Parse(b.StartDate), DateOnly.Parse(b.EndDate),
            TimeOnly.Parse(b.StartTime), TimeOnly.Parse(b.EndTime),
            b.IncludeSaturdays, b.IncludeSundays), ct);
        return Ok(new { id });
    }

    [HttpDelete("shifts/{id:int}")]
    public async Task<IActionResult> DeleteShift(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteShiftScheduleCommand(id), ct);
        return NoContent();
    }

    // ── Roster Shifts ─────────────────────────────────────────────────────────

    [HttpGet("roster-shifts")]
    public async Task<IActionResult> GetRosterShifts(CancellationToken ct) =>
        Ok(await mediator.Send(new GetRosterShiftsQuery(), ct));

    [HttpPost("roster-shifts")]
    public async Task<IActionResult> CreateRosterShift([FromBody] RosterShiftBody b, CancellationToken ct)
    {
        var startTime = b.StartTime is not null ? TimeOnly.Parse(b.StartTime) : (TimeOnly?)null;
        var endTime = b.EndTime is not null ? TimeOnly.Parse(b.EndTime) : (TimeOnly?)null;
        var id = await mediator.Send(new CreateRosterShiftCommand(b.Name, b.Code, b.Description, startTime, endTime, b.ColorCode), ct);
        return Ok(new { id });
    }

    [HttpPut("roster-shifts/{id:int}")]
    public async Task<IActionResult> UpdateRosterShift(int id, [FromBody] RosterShiftBody b, CancellationToken ct)
    {
        var startTime = b.StartTime is not null ? TimeOnly.Parse(b.StartTime) : (TimeOnly?)null;
        var endTime = b.EndTime is not null ? TimeOnly.Parse(b.EndTime) : (TimeOnly?)null;
        await mediator.Send(new UpdateRosterShiftCommand(id, b.Name, b.Code, b.Description, startTime, endTime, b.ColorCode), ct);
        return NoContent();
    }

    [HttpDelete("roster-shifts/{id:int}")]
    public async Task<IActionResult> DeleteRosterShift(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteRosterShiftCommand(id), ct);
        return NoContent();
    }

    // ── Rosters ───────────────────────────────────────────────────────────────

    [HttpGet("rosters")]
    public async Task<IActionResult> GetRosters([FromQuery] int? year, [FromQuery] int? month, CancellationToken ct) =>
        Ok(await mediator.Send(new GetRostersQuery(year, month), ct));

    [HttpGet("rosters/{id:int}")]
    public async Task<IActionResult> GetRoster(int id, CancellationToken ct)
    {
        var result = await mediator.Send(new GetRosterByIdQuery(id), ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost("rosters")]
    public async Task<IActionResult> CreateRoster([FromBody] CreateRosterBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateRosterCommand(b.Name, DateOnly.Parse(b.Month), b.RosterShiftId), ct);
        return Ok(new { id });
    }

    [HttpPost("rosters/{id:int}/entries")]
    public async Task<IActionResult> SetRosterEntry(int id, [FromBody] RosterEntryBody b, CancellationToken ct)
    {
        await mediator.Send(new SetRosterEntryCommand(id, b.EmployeeId, b.Day, b.RosterShiftId), ct);
        return NoContent();
    }

    [HttpDelete("rosters/{id:int}")]
    public async Task<IActionResult> DeleteRoster(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteRosterCommand(id), ct);
        return NoContent();
    }

    // ── Employee Shift Entries ────────────────────────────────────────────────

    [HttpGet("shift-entries")]
    public async Task<IActionResult> GetShiftEntries([FromQuery] string? from, [FromQuery] string? to, [FromQuery] int? employeeId, CancellationToken ct) =>
        Ok(await mediator.Send(new GetEmployeeShiftEntriesQuery(
            from is not null ? DateOnly.Parse(from) : null,
            to is not null ? DateOnly.Parse(to) : null,
            employeeId), ct));

    [HttpPost("shift-entries")]
    public async Task<IActionResult> CreateShiftEntry([FromBody] ShiftEntryBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateEmployeeShiftEntryCommand(
            b.EmployeeId,
            DateOnly.Parse(b.WorkingDate),
            TimeOnly.Parse(b.OnTime),
            TimeOnly.Parse(b.OffTime),
            b.DurationHours), ct);
        return Ok(new { id });
    }

    [HttpPut("shift-entries/{id:int}")]
    public async Task<IActionResult> UpdateShiftEntry(int id, [FromBody] UpdateShiftEntryBody b, CancellationToken ct)
    {
        await mediator.Send(new UpdateEmployeeShiftEntryCommand(id, DateOnly.Parse(b.WorkingDate), TimeOnly.Parse(b.OnTime), TimeOnly.Parse(b.OffTime), b.DurationHours), ct);
        return NoContent();
    }

    [HttpDelete("shift-entries/{id:int}")]
    public async Task<IActionResult> DeleteShiftEntry(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteEmployeeShiftEntryCommand(id), ct);
        return NoContent();
    }

    // ── Time Logs ─────────────────────────────────────────────────────────────

    [HttpGet("time-logs")]
    public async Task<IActionResult> GetTimeLogs([FromQuery] string? from, [FromQuery] string? to, [FromQuery] int? employeeId, CancellationToken ct) =>
        Ok(await mediator.Send(new GetTimeLogsQuery(
            from is not null ? DateOnly.Parse(from) : null,
            to is not null ? DateOnly.Parse(to) : null,
            employeeId), ct));

    [HttpPost("time-logs")]
    public async Task<IActionResult> CreateTimeLog([FromBody] CreateTimeLogBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateTimeLogCommand(DateTime.Parse(b.LogDateTime), b.Direction, b.MachineNumber, b.EnrollNumber, b.EmployeeId), ct);
        return Ok(new { id });
    }

    [HttpPatch("time-logs/{id:int}/ignored")]
    public async Task<IActionResult> ToggleIgnored(int id, [FromBody] ToggleIgnoredBody b, CancellationToken ct)
    {
        await mediator.Send(new ToggleTimeLogIgnoredCommand(id, b.IsIgnored), ct);
        return NoContent();
    }

    // ── Company Holidays ──────────────────────────────────────────────────────

    [HttpGet("company-holidays")]
    public async Task<IActionResult> GetCompanyHolidays([FromQuery] int? year, CancellationToken ct) =>
        Ok(await mediator.Send(new GetCompanyHolidaysQuery(year), ct));

    [HttpPost("company-holidays")]
    public async Task<IActionResult> CreateCompanyHoliday([FromBody] HolidayBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateCompanyHolidayCommand(DateOnly.Parse(b.Date), b.Description, b.IsStatutory, b.IsPoyaDay), ct);
        return Ok(new { id });
    }

    [HttpPut("company-holidays/{id:int}")]
    public async Task<IActionResult> UpdateCompanyHoliday(int id, [FromBody] HolidayBody b, CancellationToken ct)
    {
        await mediator.Send(new UpdateCompanyHolidayCommand(id, DateOnly.Parse(b.Date), b.Description, b.IsStatutory, b.IsPoyaDay), ct);
        return NoContent();
    }

    [HttpDelete("company-holidays/{id:int}")]
    public async Task<IActionResult> DeleteCompanyHoliday(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteCompanyHolidayCommand(id), ct);
        return NoContent();
    }

    // ── Special Working Days ──────────────────────────────────────────────────

    [HttpGet("special-working-days")]
    public async Task<IActionResult> GetSpecialWorkingDays([FromQuery] string? from, [FromQuery] string? to, CancellationToken ct) =>
        Ok(await mediator.Send(new GetSpecialWorkingDaysQuery(
            from is not null ? DateOnly.Parse(from) : null,
            to is not null ? DateOnly.Parse(to) : null), ct));

    [HttpPost("special-working-days")]
    public async Task<IActionResult> CreateSpecialWorkingDay([FromBody] SpecialWorkingDayBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateSpecialWorkingDayCommand(DateOnly.Parse(b.Date), b.Description, b.LocationId), ct);
        return Ok(new { id });
    }

    [HttpPut("special-working-days/{id:int}")]
    public async Task<IActionResult> UpdateSpecialWorkingDay(int id, [FromBody] SpecialWorkingDayBody b, CancellationToken ct)
    {
        await mediator.Send(new UpdateSpecialWorkingDayCommand(id, DateOnly.Parse(b.Date), b.Description, b.LocationId), ct);
        return NoContent();
    }

    [HttpDelete("special-working-days/{id:int}")]
    public async Task<IActionResult> DeleteSpecialWorkingDay(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteSpecialWorkingDayCommand(id), ct);
        return NoContent();
    }

    // ── Employee Holidays ─────────────────────────────────────────────────────

    [HttpGet("employee-holidays")]
    public async Task<IActionResult> GetEmployeeHolidays([FromQuery] string? from, [FromQuery] string? to, [FromQuery] int? employeeId, CancellationToken ct) =>
        Ok(await mediator.Send(new GetEmployeeHolidaysQuery(
            from is not null ? DateOnly.Parse(from) : null,
            to is not null ? DateOnly.Parse(to) : null,
            employeeId), ct));

    [HttpPost("employee-holidays")]
    public async Task<IActionResult> CreateEmployeeHoliday([FromBody] EmployeeHolidayBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateEmployeeHolidayCommand(b.EmployeeId, DateOnly.Parse(b.Date), b.Description), ct);
        return Ok(new { id });
    }

    [HttpPut("employee-holidays/{id:int}")]
    public async Task<IActionResult> UpdateEmployeeHoliday(int id, [FromBody] UpdateEmployeeHolidayBody b, CancellationToken ct)
    {
        await mediator.Send(new UpdateEmployeeHolidayCommand(id, DateOnly.Parse(b.Date), b.Description), ct);
        return NoContent();
    }

    [HttpDelete("employee-holidays/{id:int}")]
    public async Task<IActionResult> DeleteEmployeeHoliday(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteEmployeeHolidayCommand(id), ct);
        return NoContent();
    }

    // ── Leave Types ───────────────────────────────────────────────────────────

    [HttpGet("leave-types")]
    public async Task<IActionResult> GetLeaveTypes([FromQuery] bool? activeOnly, CancellationToken ct) =>
        Ok(await mediator.Send(new GetLeaveTypesQuery(activeOnly ?? true), ct));

    [HttpPost("leave-types")]
    public async Task<IActionResult> CreateLeaveType([FromBody] LeaveTypeBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateLeaveTypeCommand(b.Name, b.Code, b.IsShortLeave, b.ShortLeaveMinutes), ct);
        return Ok(new { id });
    }

    [HttpPut("leave-types/{id:int}")]
    public async Task<IActionResult> UpdateLeaveType(int id, [FromBody] UpdateLeaveTypeBody b, CancellationToken ct)
    {
        await mediator.Send(new UpdateLeaveTypeCommand(id, b.Name, b.Code, b.IsShortLeave, b.ShortLeaveMinutes, b.IsActive), ct);
        return NoContent();
    }

    [HttpDelete("leave-types/{id:int}")]
    public async Task<IActionResult> DeleteLeaveType(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteLeaveTypeCommand(id), ct);
        return NoContent();
    }

    // ── Leave Entitlements ────────────────────────────────────────────────────

    [HttpGet("leave-entitlements")]
    public async Task<IActionResult> GetLeaveEntitlements([FromQuery] int? employeeId, [FromQuery] int? year, CancellationToken ct) =>
        Ok(await mediator.Send(new GetLeaveEntitlementsQuery(employeeId, year), ct));

    [HttpPost("leave-entitlements")]
    public async Task<IActionResult> CreateLeaveEntitlement([FromBody] LeaveEntitlementBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new CreateLeaveEntitlementCommand(b.EmployeeId, b.LeaveTypeId, DateOnly.Parse(b.StartDate), DateOnly.Parse(b.EndDate), b.DaysEntitled), ct);
        return Ok(new { id });
    }

    [HttpPut("leave-entitlements/{id:int}")]
    public async Task<IActionResult> UpdateLeaveEntitlement(int id, [FromBody] UpdateLeaveEntitlementBody b, CancellationToken ct)
    {
        await mediator.Send(new UpdateLeaveEntitlementCommand(id, b.LeaveTypeId, DateOnly.Parse(b.StartDate), DateOnly.Parse(b.EndDate), b.DaysEntitled), ct);
        return NoContent();
    }

    [HttpDelete("leave-entitlements/{id:int}")]
    public async Task<IActionResult> DeleteLeaveEntitlement(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteLeaveEntitlementCommand(id), ct);
        return NoContent();
    }

    // ── Leaves ────────────────────────────────────────────────────────────────

    [HttpGet("leaves")]
    public async Task<IActionResult> GetLeaves([FromQuery] string? status, [FromQuery] int? employeeId, [FromQuery] string? from, [FromQuery] string? to, CancellationToken ct)
    {
        LeaveStatus? leaveStatus = status is not null && Enum.TryParse<LeaveStatus>(status, true, out var s) ? s : null;
        return Ok(await mediator.Send(new GetLeavesQuery(leaveStatus, employeeId,
            from is not null ? DateOnly.Parse(from) : null,
            to is not null ? DateOnly.Parse(to) : null), ct));
    }

    [HttpPost("leaves")]
    public async Task<IActionResult> ApplyLeave([FromBody] ApplyLeaveBody b, CancellationToken ct)
    {
        var id = await mediator.Send(new ApplyLeaveCommand(b.EmployeeId, b.LeaveTypeId, DateOnly.Parse(b.Date), b.LeaveDays, b.CoverPersonId, b.Reason), ct);
        return Ok(new { id });
    }

    [HttpPut("leaves/{id:int}")]
    public async Task<IActionResult> UpdateLeave(int id, [FromBody] ApplyLeaveBody b, CancellationToken ct)
    {
        await mediator.Send(new UpdateLeaveCommand(id, b.LeaveTypeId, DateOnly.Parse(b.Date), b.LeaveDays, b.CoverPersonId, b.Reason), ct);
        return NoContent();
    }

    [HttpPost("leaves/{id:int}/approve")]
    public async Task<IActionResult> ApproveLeave(int id, CancellationToken ct)
    {
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? "system";
        await mediator.Send(new ApproveLeaveCommand(id, userId), ct);
        return NoContent();
    }

    [HttpPost("leaves/{id:int}/reject")]
    public async Task<IActionResult> RejectLeave(int id, [FromBody] LeaveRejectBody b, CancellationToken ct)
    {
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? "system";
        await mediator.Send(new RejectLeaveCommand(id, userId, b.Reason), ct);
        return NoContent();
    }

    [HttpPost("leaves/{id:int}/cancel")]
    public async Task<IActionResult> CancelLeave(int id, CancellationToken ct)
    {
        await mediator.Send(new CancelLeaveCommand(id), ct);
        return NoContent();
    }

    [HttpDelete("leaves/{id:int}")]
    public async Task<IActionResult> DeleteLeave(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteLeaveCommand(id), ct);
        return NoContent();
    }
}

// ── Request body records ──────────────────────────────────────────────────────
public record CreateShiftBody(string Name, string? Description, string StartDate, string EndDate, string StartTime, string EndTime, bool IncludeSaturdays, bool IncludeSundays);
public record NameCodeBody(string Name, string Code);
public record RosterShiftBody(string Name, string Code, string? Description, string? StartTime, string? EndTime, string? ColorCode);
public record CreateRosterBody(string Name, string Month, int RosterShiftId);
public record RosterEntryBody(int EmployeeId, int Day, int? RosterShiftId);
public record CreateTimeLogBody(string LogDateTime, string Direction, string? MachineNumber, string? EnrollNumber, int? EmployeeId);
public record ToggleIgnoredBody(bool IsIgnored);
public record HolidayBody(string Date, string? Description, bool IsStatutory, bool IsPoyaDay);
public record SpecialWorkingDayBody(string Date, string? Description, int? LocationId);
public record EmployeeHolidayBody(int EmployeeId, string Date, string? Description);
public record UpdateEmployeeHolidayBody(string Date, string? Description);
public record LeaveTypeBody(string Name, string Code, bool IsShortLeave, int? ShortLeaveMinutes);
public record UpdateLeaveTypeBody(string Name, string Code, bool IsShortLeave, int? ShortLeaveMinutes, bool IsActive);
public record LeaveEntitlementBody(int EmployeeId, int LeaveTypeId, string StartDate, string EndDate, decimal DaysEntitled);
public record UpdateLeaveEntitlementBody(int LeaveTypeId, string StartDate, string EndDate, decimal DaysEntitled);
public record ApplyLeaveBody(int EmployeeId, int LeaveTypeId, string Date, decimal LeaveDays, int? CoverPersonId, string? Reason);
public record LeaveRejectBody(string Reason);
public record ShiftEntryBody(int EmployeeId, string WorkingDate, string OnTime, string OffTime, decimal DurationHours);
public record UpdateShiftEntryBody(string WorkingDate, string OnTime, string OffTime, decimal DurationHours);
