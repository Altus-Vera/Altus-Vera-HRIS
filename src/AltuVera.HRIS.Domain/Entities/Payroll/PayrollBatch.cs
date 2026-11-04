using AltuVera.HRIS.Domain.Common;
using AltuVera.HRIS.Domain.Enums;
using AltuVera.HRIS.Domain.Exceptions;

namespace AltuVera.HRIS.Domain.Entities.Payroll;

public class PayrollBatch : BaseEntity
{
    public string BatchNumber { get; private set; } = string.Empty;
    public int Year { get; private set; }
    public int Month { get; private set; }
    public string Period => $"{Year}-{Month:D2}";
    public PayrollStatus Status { get; private set; } = PayrollStatus.Draft;
    public DateTime? ProcessedAt { get; private set; }
    public string? ProcessedByUserId { get; private set; }
    public decimal TotalGross { get; private set; }
    public decimal TotalDeductions { get; private set; }
    public decimal TotalNet { get; private set; }

    public ICollection<PayrollEntry> Entries { get; private set; } = [];

    private PayrollBatch() { }

    public static PayrollBatch Create(string batchNumber, int year, int month) =>
        new()
        {
            BatchNumber = batchNumber,
            Year = year,
            Month = month
        };

    public void Process(string processedByUserId)
    {
        if (Status != PayrollStatus.Draft)
            throw new BusinessRuleViolationException("Only draft payroll batches can be processed.");

        Status = PayrollStatus.Processing;
        ProcessedAt = DateTime.UtcNow;
        ProcessedByUserId = processedByUserId;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Approve()
    {
        if (Status != PayrollStatus.Processed)
            throw new BusinessRuleViolationException("Only processed payroll batches can be approved.");

        Status = PayrollStatus.Approved;
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateTotals(decimal totalGross, decimal totalDeductions, decimal totalNet)
    {
        TotalGross = totalGross;
        TotalDeductions = totalDeductions;
        TotalNet = totalNet;
        Status = PayrollStatus.Processed;
        UpdatedAt = DateTime.UtcNow;
    }
}
