namespace AltuVera.HRIS.Domain.Enums;

public enum LeaveStatus
{
    Pending = 1,
    Approved,
    Rejected,
    Cancelled
}

public enum AttendanceStatus
{
    Present = 1,
    Absent,
    HalfDay,
    OnLeave,
    Holiday,
    Weekend
}
