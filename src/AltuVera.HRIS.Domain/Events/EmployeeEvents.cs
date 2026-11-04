using AltuVera.HRIS.Domain.Common;
using AltuVera.HRIS.Domain.Entities.Employees;

namespace AltuVera.HRIS.Domain.Events;

public sealed class EmployeeCreatedEvent(Employee employee) : BaseEvent
{
    public Employee Employee { get; } = employee;
}

public sealed class EmployeeResignedEvent(int employeeId, DateOnly resignedDate) : BaseEvent
{
    public int EmployeeId { get; } = employeeId;
    public DateOnly ResignedDate { get; } = resignedDate;
}
