using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeMisc : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Activity { get; private set; } = string.Empty;
    public string? Remarks { get; private set; }

    private EmployeeMisc() { }

    public static EmployeeMisc Create(int employeeId, string activity, string? remarks)
        => new() { EmployeeId = employeeId, Activity = activity, Remarks = remarks };

    public void Update(string activity, string? remarks) { Activity = activity; Remarks = remarks; UpdatedAt = DateTime.UtcNow; }
}
