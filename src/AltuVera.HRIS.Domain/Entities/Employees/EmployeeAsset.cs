using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeAsset : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Type { get; private set; } = string.Empty;
    public string Status { get; private set; } = string.Empty;
    public DateOnly? IssuedDate { get; private set; }
    public DateOnly? ReturnedDate { get; private set; }

    private EmployeeAsset() { }

    public static EmployeeAsset Create(int employeeId, string type, string status, DateOnly? issuedDate, DateOnly? returnedDate)
        => new() { EmployeeId = employeeId, Type = type, Status = status, IssuedDate = issuedDate, ReturnedDate = returnedDate };

    public void Update(string type, string status, DateOnly? issuedDate, DateOnly? returnedDate)
    {
        Type = type; Status = status; IssuedDate = issuedDate; ReturnedDate = returnedDate;
        UpdatedAt = DateTime.UtcNow;
    }
}
