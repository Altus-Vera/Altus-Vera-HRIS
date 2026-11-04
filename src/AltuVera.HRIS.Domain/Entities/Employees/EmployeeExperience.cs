using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeExperience : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Type { get; private set; } = string.Empty;
    public string Company { get; private set; } = string.Empty;
    public string Designation { get; private set; } = string.Empty;
    public DateOnly? StartDate { get; private set; }
    public DateOnly? EndDate { get; private set; }

    private EmployeeExperience() { }

    public static EmployeeExperience Create(int employeeId, string type, string company, string designation, DateOnly? startDate, DateOnly? endDate)
        => new() { EmployeeId = employeeId, Type = type, Company = company, Designation = designation, StartDate = startDate, EndDate = endDate };

    public void Update(string type, string company, string designation, DateOnly? startDate, DateOnly? endDate)
    {
        Type = type; Company = company; Designation = designation; StartDate = startDate; EndDate = endDate;
        UpdatedAt = DateTime.UtcNow;
    }
}
