using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class EmployeeBankAccount : BaseEntity
{
    public int EmployeeId { get; private set; }
    public string Bank { get; private set; } = string.Empty;
    public string Branch { get; private set; } = string.Empty;
    public string AccountNo { get; private set; } = string.Empty;
    public string AccountType { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;

    private EmployeeBankAccount() { }

    public static EmployeeBankAccount Create(int employeeId, string bank, string branch, string accountNo, string accountType)
    {
        return new EmployeeBankAccount { EmployeeId = employeeId, Bank = bank, Branch = branch, AccountNo = accountNo, AccountType = accountType, IsActive = true };
    }

    public void Update(string bank, string branch, string accountNo, string accountType, bool isActive)
    {
        Bank = bank; Branch = branch; AccountNo = accountNo; AccountType = accountType; IsActive = isActive;
        UpdatedAt = DateTime.UtcNow;
    }
}
