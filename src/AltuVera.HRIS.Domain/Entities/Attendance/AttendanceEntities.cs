using AltuVera.HRIS.Domain.Common;
using AltuVera.HRIS.Domain.Enums;

namespace AltuVera.HRIS.Domain.Entities.Attendance;

// ── Roster Shift (lookup) ────────────────────────────────────────────────────
public class RosterShift : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public string ShortCode { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public TimeOnly? StartTime { get; private set; }
    public TimeOnly? EndTime { get; private set; }
    public string? ColorCode { get; private set; }

    private RosterShift() { }

    public static RosterShift Create(string name, string shortCode, string? description = null, TimeOnly? startTime = null, TimeOnly? endTime = null, string? colorCode = null) =>
        new() { Name = name, ShortCode = shortCode.ToUpperInvariant(), Description = description, StartTime = startTime, EndTime = endTime, ColorCode = colorCode };

    public void Update(string name, string shortCode, string? description, TimeOnly? startTime, TimeOnly? endTime, string? colorCode)
    {
        Name = name;
        ShortCode = shortCode.ToUpperInvariant();
        Description = description;
        StartTime = startTime;
        EndTime = endTime;
        ColorCode = colorCode;
        UpdatedAt = DateTime.UtcNow;
    }
}

// ── Roster + entries ─────────────────────────────────────────────────────────
public class Roster : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public DateOnly Month { get; private set; }
    public int RosterShiftId { get; private set; }

    private readonly List<RosterEntry> _entries = [];
    public IReadOnlyCollection<RosterEntry> Entries => _entries.AsReadOnly();

    private Roster() { }

    public static Roster Create(string name, DateOnly month, int rosterShiftId) =>
        new() { Name = name, Month = month, RosterShiftId = rosterShiftId };

    public void Update(string name, DateOnly month, int rosterShiftId)
    {
        Name = name;
        Month = month;
        RosterShiftId = rosterShiftId;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetEntry(int employeeId, int day, int? rosterShiftId)
    {
        var existing = _entries.FirstOrDefault(e => e.EmployeeId == employeeId && e.Day == day);
        if (existing is not null)
        {
            existing.SetShift(rosterShiftId);
        }
        else
        {
            _entries.Add(RosterEntry.Create(employeeId, day, rosterShiftId));
        }
        UpdatedAt = DateTime.UtcNow;
    }
}

public class RosterEntry : BaseEntity
{
    public int RosterId { get; private set; }
    public int EmployeeId { get; private set; }
    public int Day { get; private set; }
    public int? RosterShiftId { get; private set; }

    private RosterEntry() { }

    internal static RosterEntry Create(int employeeId, int day, int? rosterShiftId) =>
        new() { EmployeeId = employeeId, Day = day, RosterShiftId = rosterShiftId };

    internal void SetShift(int? rosterShiftId)
    {
        RosterShiftId = rosterShiftId;
        UpdatedAt = DateTime.UtcNow;
    }
}

// ── Time Log (biometric) ─────────────────────────────────────────────────────
public class TimeLog : BaseEntity
{
    public int? EmployeeId { get; private set; }
    public DateTime LogDateTime { get; private set; }
    public string Direction { get; private set; } = string.Empty;
    public string? MachineNumber { get; private set; }
    public string? EnrollNumber { get; private set; }
    public bool IsIgnored { get; private set; }

    private TimeLog() { }

    public static TimeLog Create(DateTime logDateTime, string direction, string? machineNumber, string? enrollNumber, int? employeeId = null) =>
        new() { LogDateTime = logDateTime, Direction = direction, MachineNumber = machineNumber, EnrollNumber = enrollNumber, EmployeeId = employeeId };

    public void SetIgnored(bool ignored) { IsIgnored = ignored; UpdatedAt = DateTime.UtcNow; }
    public void LinkEmployee(int employeeId) { EmployeeId = employeeId; UpdatedAt = DateTime.UtcNow; }
}

// ── Company Holiday ──────────────────────────────────────────────────────────
public class CompanyHoliday : BaseEntity
{
    public DateOnly Date { get; private set; }
    public string? Description { get; private set; }
    public bool IsStatutory { get; private set; }
    public bool IsPoyaDay { get; private set; }

    private CompanyHoliday() { }

    public static CompanyHoliday Create(DateOnly date, string? description, bool isStatutory, bool isPoyaDay) =>
        new() { Date = date, Description = description, IsStatutory = isStatutory, IsPoyaDay = isPoyaDay };

    public void Update(DateOnly date, string? description, bool isStatutory, bool isPoyaDay)
    {
        Date = date;
        Description = description;
        IsStatutory = isStatutory;
        IsPoyaDay = isPoyaDay;
        UpdatedAt = DateTime.UtcNow;
    }
}

// ── Special Working Day ──────────────────────────────────────────────────────
public class SpecialWorkingDay : BaseEntity
{
    public DateOnly Date { get; private set; }
    public string? Description { get; private set; }
    public int? LocationId { get; private set; }

    private SpecialWorkingDay() { }

    public static SpecialWorkingDay Create(DateOnly date, string? description, int? locationId = null) =>
        new() { Date = date, Description = description, LocationId = locationId };

    public void Update(DateOnly date, string? description, int? locationId)
    {
        Date = date;
        Description = description;
        LocationId = locationId;
        UpdatedAt = DateTime.UtcNow;
    }
}

// ── Employee Holiday (personal off day) ──────────────────────────────────────
public class EmployeeHoliday : BaseEntity
{
    public int EmployeeId { get; private set; }
    public DateOnly Date { get; private set; }
    public string? Description { get; private set; }

    private EmployeeHoliday() { }

    public static EmployeeHoliday Create(int employeeId, DateOnly date, string? description) =>
        new() { EmployeeId = employeeId, Date = date, Description = description };

    public void Update(DateOnly date, string? description)
    {
        Date = date;
        Description = description;
        UpdatedAt = DateTime.UtcNow;
    }
}

// ── Employee Shift Entry ──────────────────────────────────────────────────────
public class EmployeeShiftEntry : BaseEntity
{
    public int EmployeeId { get; private set; }
    public DateOnly WorkingDate { get; private set; }
    public TimeOnly OnTime { get; private set; }
    public TimeOnly OffTime { get; private set; }
    public decimal DurationHours { get; private set; }

    public AltuVera.HRIS.Domain.Entities.Employees.Employee? Employee { get; private set; }

    private EmployeeShiftEntry() { }

    public static EmployeeShiftEntry Create(int employeeId, DateOnly workingDate, TimeOnly onTime, TimeOnly offTime, decimal durationHours) =>
        new() { EmployeeId = employeeId, WorkingDate = workingDate, OnTime = onTime, OffTime = offTime, DurationHours = durationHours };

    public void Update(DateOnly workingDate, TimeOnly onTime, TimeOnly offTime, decimal durationHours)
    {
        WorkingDate = workingDate;
        OnTime = onTime;
        OffTime = offTime;
        DurationHours = durationHours;
        UpdatedAt = DateTime.UtcNow;
    }
}

// ── Leave Type (configurable) ────────────────────────────────────────────────
public class LeaveTypeMaster : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public string Code { get; private set; } = string.Empty;
    public bool IsShortLeave { get; private set; }
    public int? ShortLeaveMinutes { get; private set; }
    public bool IsActive { get; private set; } = true;

    private LeaveTypeMaster() { }

    public static LeaveTypeMaster Create(string name, string code, bool isShortLeave, int? shortLeaveMinutes) =>
        new() { Name = name, Code = code.ToUpperInvariant(), IsShortLeave = isShortLeave, ShortLeaveMinutes = isShortLeave ? shortLeaveMinutes : null };

    public void Update(string name, string code, bool isShortLeave, int? shortLeaveMinutes, bool isActive)
    {
        Name = name;
        Code = code.ToUpperInvariant();
        IsShortLeave = isShortLeave;
        ShortLeaveMinutes = isShortLeave ? shortLeaveMinutes : null;
        IsActive = isActive;
        UpdatedAt = DateTime.UtcNow;
    }
}

// ── Leave Entitlement ────────────────────────────────────────────────────────
public class LeaveEntitlement : BaseEntity
{
    public int EmployeeId { get; private set; }
    public int LeaveTypeId { get; private set; }
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public decimal DaysEntitled { get; private set; }

    public LeaveTypeMaster? LeaveType { get; private set; }

    private LeaveEntitlement() { }

    public static LeaveEntitlement Create(int employeeId, int leaveTypeId, DateOnly startDate, DateOnly endDate, decimal daysEntitled) =>
        new() { EmployeeId = employeeId, LeaveTypeId = leaveTypeId, StartDate = startDate, EndDate = endDate, DaysEntitled = daysEntitled };

    public void Update(int leaveTypeId, DateOnly startDate, DateOnly endDate, decimal daysEntitled)
    {
        LeaveTypeId = leaveTypeId;
        StartDate = startDate;
        EndDate = endDate;
        DaysEntitled = daysEntitled;
        UpdatedAt = DateTime.UtcNow;
    }
}
