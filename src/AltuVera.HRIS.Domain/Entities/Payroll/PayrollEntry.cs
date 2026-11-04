using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Payroll;

public class PayrollEntry : BaseEntity
{
    public int PayrollBatchId { get; private set; }
    public int EmployeeId { get; private set; }
    public decimal BasicSalary { get; private set; }
    public decimal TotalAllowances { get; private set; }
    public decimal GrossSalary { get; private set; }
    public decimal TotalDeductions { get; private set; }
    public decimal NetSalary { get; private set; }
    public decimal EPFEmployee { get; private set; }
    public decimal EPFEmployer { get; private set; }
    public decimal ETF { get; private set; }
    public decimal IncomeTax { get; private set; }
    public decimal OvertimePay { get; private set; }
    public decimal NoPayDeduction { get; private set; }
    public decimal LoanDeduction { get; private set; }
    public decimal AdvanceDeduction { get; private set; }

    public PayrollBatch PayrollBatch { get; private set; } = null!;

    private PayrollEntry() { }

    public static PayrollEntry Create(
        int payrollBatchId, int employeeId,
        decimal basicSalary, decimal totalAllowances,
        decimal epfEmployee, decimal epfEmployer, decimal etf,
        decimal incomeTax, decimal overtimePay, decimal noPayDeduction,
        decimal loanDeduction, decimal advanceDeduction)
    {
        var grossSalary = basicSalary + totalAllowances + overtimePay;
        var totalDeductions = epfEmployee + incomeTax + noPayDeduction + loanDeduction + advanceDeduction;
        var netSalary = grossSalary - totalDeductions;

        return new PayrollEntry
        {
            PayrollBatchId = payrollBatchId,
            EmployeeId = employeeId,
            BasicSalary = basicSalary,
            TotalAllowances = totalAllowances,
            GrossSalary = grossSalary,
            EPFEmployee = epfEmployee,
            EPFEmployer = epfEmployer,
            ETF = etf,
            IncomeTax = incomeTax,
            OvertimePay = overtimePay,
            NoPayDeduction = noPayDeduction,
            LoanDeduction = loanDeduction,
            AdvanceDeduction = advanceDeduction,
            TotalDeductions = totalDeductions,
            NetSalary = netSalary
        };
    }
}
