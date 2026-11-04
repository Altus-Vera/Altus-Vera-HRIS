using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Attendance;

public class ShiftSchedule : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public TimeOnly StartTime { get; private set; }
    public TimeOnly EndTime { get; private set; }
    public bool IncludeSaturdays { get; private set; }
    public bool IncludeSundays { get; private set; }

    private readonly List<ShiftEntry> _entries = [];
    public IReadOnlyCollection<ShiftEntry> Entries => _entries.AsReadOnly();

    private ShiftSchedule() { }

    public static ShiftSchedule Create(
        string name, string? description,
        DateOnly startDate, DateOnly endDate,
        TimeOnly startTime, TimeOnly endTime,
        bool includeSaturdays, bool includeSundays)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        var schedule = new ShiftSchedule
        {
            Name = name,
            Description = description,
            StartDate = startDate,
            EndDate = endDate,
            StartTime = startTime,
            EndTime = endTime,
            IncludeSaturdays = includeSaturdays,
            IncludeSundays = includeSundays,
        };
        schedule.GenerateEntries();
        return schedule;
    }

    public void RegenerateEntries()
    {
        _entries.RemoveAll(e => !e.IsDeleted);
        GenerateEntries();
        UpdatedAt = DateTime.UtcNow;
    }

    private void GenerateEntries()
    {
        var duration = (decimal)(EndTime - StartTime).TotalHours;
        for (var d = StartDate; d <= EndDate; d = d.AddDays(1))
        {
            if (d.DayOfWeek == DayOfWeek.Saturday && !IncludeSaturdays) continue;
            if (d.DayOfWeek == DayOfWeek.Sunday && !IncludeSundays) continue;
            _entries.Add(ShiftEntry.Create(d, StartTime, EndTime, duration));
        }
    }
}

public class ShiftEntry : BaseEntity
{
    public int ShiftScheduleId { get; private set; }
    public DateOnly WorkingDate { get; private set; }
    public TimeOnly OnTime { get; private set; }
    public TimeOnly OffTime { get; private set; }
    public decimal Duration { get; private set; }

    private ShiftEntry() { }

    internal static ShiftEntry Create(DateOnly date, TimeOnly onTime, TimeOnly offTime, decimal duration) =>
        new() { WorkingDate = date, OnTime = onTime, OffTime = offTime, Duration = duration };
}
