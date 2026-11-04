using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class Department : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public int? ParentDepartmentId { get; private set; }
    public int OrgUnitId { get; private set; }

    private Department() { }

    public static Department Create(string name, int orgUnitId, int? parentDepartmentId = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return new Department { Name = name, OrgUnitId = orgUnitId, ParentDepartmentId = parentDepartmentId };
    }

    public void Update(string name, int orgUnitId, int? parentDepartmentId)
    {
        Name = name;
        OrgUnitId = orgUnitId;
        ParentDepartmentId = parentDepartmentId;
        UpdatedAt = DateTime.UtcNow;
    }
}
