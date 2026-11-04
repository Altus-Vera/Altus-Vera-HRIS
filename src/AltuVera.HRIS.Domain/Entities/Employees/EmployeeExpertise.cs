using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeExpertise : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Domain { get; private set; } = string.Empty;
    public string Area { get; private set; } = string.Empty;
    public string? Description { get; private set; }

    private EmployeeExpertise() { }

    public static EmployeeExpertise Create(int employeeId, string domain, string area, string? description)
        => new() { EmployeeId = employeeId, Domain = domain, Area = area, Description = description };

    public void Update(string domain, string area, string? description)
    {
        Domain = domain; Area = area; Description = description; UpdatedAt = DateTime.UtcNow;
    }
}
