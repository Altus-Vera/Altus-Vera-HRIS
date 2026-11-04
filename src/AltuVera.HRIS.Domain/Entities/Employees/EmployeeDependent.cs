using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeDependent : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Relationship { get; private set; } = string.Empty;
    public DateOnly? DateOfBirth { get; private set; }
    public string? Telephone { get; private set; }

    private EmployeeDependent() { }

    public static EmployeeDependent Create(int employeeId, string name, string relationship, DateOnly? dob, string? telephone)
    {
        return new EmployeeDependent
        {
            EmployeeId = employeeId,
            Name = name,
            Relationship = relationship,
            DateOfBirth = dob,
            Telephone = telephone
        };
    }

    public void Update(string name, string relationship, DateOnly? dob, string? telephone)
    {
        Name = name; Relationship = relationship; DateOfBirth = dob; Telephone = telephone;
        UpdatedAt = DateTime.UtcNow;
    }
}
