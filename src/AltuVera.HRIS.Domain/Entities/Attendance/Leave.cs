using AltuVera.HRIS.Domain.Common;
using AltuVera.HRIS.Domain.Enums;
using AltuVera.HRIS.Domain.Exceptions;

namespace AltuVera.HRIS.Domain.Entities.Attendance;

public class Leave : BaseEntity
{
    public int EmployeeId { get; private set; }
    public LeaveType LeaveType { get; private set; }
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public decimal Days { get; private set; }
    public string Reason { get; private set; } = string.Empty;
    public LeaveStatus Status { get; private set; } = LeaveStatus.Pending;
    public string? ApprovedByUserId { get; private set; }
    public DateTime? ApprovedAt { get; private set; }
    public string? RejectionReason { get; private set; }

    private Leave() { }

    public static Leave Apply(int employeeId, LeaveType leaveType, DateOnly startDate, DateOnly endDate, string reason)
    {
        if (endDate < startDate)
            throw new BusinessRuleViolationException("Leave end date cannot be before start date.");

        return new Leave
        {
            EmployeeId = employeeId,
            LeaveType = leaveType,
            StartDate = startDate,
            EndDate = endDate,
            Days = CalculateDays(startDate, endDate),
            Reason = reason
        };
    }

    public void Approve(string approvedByUserId)
    {
        if (Status != LeaveStatus.Pending)
            throw new BusinessRuleViolationException("Only pending leave applications can be approved.");

        Status = LeaveStatus.Approved;
        ApprovedByUserId = approvedByUserId;
        ApprovedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Reject(string approvedByUserId, string rejectionReason)
    {
        if (Status != LeaveStatus.Pending)
            throw new BusinessRuleViolationException("Only pending leave applications can be rejected.");

        Status = LeaveStatus.Rejected;
        ApprovedByUserId = approvedByUserId;
        RejectionReason = rejectionReason;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Cancel()
    {
        if (Status == LeaveStatus.Approved || Status == LeaveStatus.Pending)
        {
            Status = LeaveStatus.Cancelled;
            UpdatedAt = DateTime.UtcNow;
        }
    }

    private static decimal CalculateDays(DateOnly start, DateOnly end) =>
        (decimal)(end.DayNumber - start.DayNumber + 1);
}
