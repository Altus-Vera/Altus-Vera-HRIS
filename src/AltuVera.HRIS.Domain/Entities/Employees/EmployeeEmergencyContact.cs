using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeEmergencyContact : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Relationship { get; private set; } = string.Empty;
    public string? MobileNo { get; private set; }
    public string? HomeTelNo { get; private set; }
    public int PriorityOrder { get; private set; }

    private EmployeeEmergencyContact() { }

    public static EmployeeEmergencyContact Create(int employeeId, string name, string relationship, string? mobileNo, string? homeTelNo, int priorityOrder)
    {
        return new EmployeeEmergencyContact
        {
            EmployeeId = employeeId, Name = name, Relationship = relationship,
            MobileNo = mobileNo, HomeTelNo = homeTelNo, PriorityOrder = priorityOrder
        };
    }

    public void Update(string name, string relationship, string? mobileNo, string? homeTelNo, int priorityOrder)
    {
        Name = name; Relationship = relationship; MobileNo = mobileNo; HomeTelNo = homeTelNo; PriorityOrder = priorityOrder;
        UpdatedAt = DateTime.UtcNow;
    }
}
