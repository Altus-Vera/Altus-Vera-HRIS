using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeQualification : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Type { get; private set; } = string.Empty;
    public string Qualification { get; private set; } = string.Empty;
    public int? Year { get; private set; }

    private EmployeeQualification() { }

    public static EmployeeQualification Create(int employeeId, string type, string qualification, int? year)
        => new() { EmployeeId = employeeId, Type = type, Qualification = qualification, Year = year };

    public void Update(string type, string qualification, int? year)
    {
        Type = type; Qualification = qualification; Year = year; UpdatedAt = DateTime.UtcNow;
    }
}
