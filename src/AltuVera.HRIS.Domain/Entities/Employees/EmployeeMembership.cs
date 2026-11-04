using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeMembership : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Type { get; private set; } = string.Empty;
    public string Institute { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;

    private EmployeeMembership() { }

    public static EmployeeMembership Create(int employeeId, string type, string institute, string title)
        => new() { EmployeeId = employeeId, Type = type, Institute = institute, Title = title };

    public void Update(string type, string institute, string title)
    {
        Type = type; Institute = institute; Title = title; UpdatedAt = DateTime.UtcNow;
    }
}
