namespace AltuVera.HRIS.Domain.Enums;

public enum LeaveStatus
{
    Pending = 1,
    Approved,
    Rejected,
    Cancelled
}

public enum LeaveType
{
    Annual = 1,
    Casual,
    Medical,
    Maternity,
    Paternity,
    NoPay,
    Other
}

public enum ShiftType
{
    Morning = 1,
    Evening,
    Night,
    Flexible,
    Custom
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
