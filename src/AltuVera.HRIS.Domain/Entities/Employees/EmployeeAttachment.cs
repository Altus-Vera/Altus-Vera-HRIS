using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeAttachment : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string FilePath { get; private set; } = string.Empty;
    public string? Description { get; private set; }

    private EmployeeAttachment() { }

    public static EmployeeAttachment Create(int employeeId, string name, string filePath, string? description)
        => new() { EmployeeId = employeeId, Name = name, FilePath = filePath, Description = description };

    public void Update(string name, string? description) { Name = name; Description = description; UpdatedAt = DateTime.UtcNow; }
}
