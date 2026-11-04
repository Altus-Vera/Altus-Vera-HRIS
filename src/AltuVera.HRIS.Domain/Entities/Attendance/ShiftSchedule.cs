using AltuVera.HRIS.Domain.Common;
using AltuVera.HRIS.Domain.Enums;

namespace AltuVera.HRIS.Domain.Entities.Attendance;

public class ShiftSchedule : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public string Code { get; private set; } = string.Empty;
    public ShiftType ShiftType { get; private set; }
    public TimeOnly StartTime { get; private set; }
    public TimeOnly EndTime { get; private set; }
    public TimeOnly? BreakStartTime { get; private set; }
    public TimeOnly? BreakEndTime { get; private set; }
    public decimal WorkHours { get; private set; }
    public bool IsFlexible { get; private set; }
    public bool IsActive { get; private set; } = true;

    private ShiftSchedule() { }

    public static ShiftSchedule Create(
        string name, string code, ShiftType shiftType,
        TimeOnly startTime, TimeOnly endTime,
        TimeOnly? breakStart = null, TimeOnly? breakEnd = null,
        bool isFlexible = false)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        var workMinutes = (endTime - startTime).TotalMinutes;
        if (breakStart.HasValue && breakEnd.HasValue)
            workMinutes -= (breakEnd.Value - breakStart.Value).TotalMinutes;

        return new ShiftSchedule
        {
            Name = name,
            Code = code.ToUpperInvariant(),
            ShiftType = shiftType,
            StartTime = startTime,
            EndTime = endTime,
            BreakStartTime = breakStart,
            BreakEndTime = breakEnd,
            WorkHours = (decimal)(workMinutes / 60),
            IsFlexible = isFlexible
        };
    }

    public void Deactivate()
    {
        IsActive = false;
        UpdatedAt = DateTime.UtcNow;
    }
}
