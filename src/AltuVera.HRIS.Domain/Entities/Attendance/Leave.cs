using AltuVera.HRIS.Domain.Common;
using AltuVera.HRIS.Domain.Enums;
using AltuVera.HRIS.Domain.Exceptions;

namespace AltuVera.HRIS.Domain.Entities.Attendance;

public class Leave : BaseEntity
{
    public int EmployeeId { get; private set; }
    public int LeaveTypeId { get; private set; }
    public DateOnly Date { get; private set; }
    public decimal LeaveDays { get; private set; }
    public int? CoverPersonId { get; private set; }
    public string? Reason { get; private set; }
    public LeaveStatus Status { get; private set; } = LeaveStatus.Pending;
    public string? ApprovedByUserId { get; private set; }
    public DateTime? ApprovedAt { get; private set; }
    public string? RejectionReason { get; private set; }

    public LeaveTypeMaster? LeaveType { get; private set; }

    private Leave() { }

    public static Leave Apply(int employeeId, int leaveTypeId, DateOnly date, decimal leaveDays, int? coverPersonId, string? reason) =>
        new()
        {
            EmployeeId = employeeId,
            LeaveTypeId = leaveTypeId,
            Date = date,
            LeaveDays = leaveDays,
            CoverPersonId = coverPersonId,
            Reason = reason,
        };

    public void Update(int leaveTypeId, DateOnly date, decimal leaveDays, int? coverPersonId, string? reason)
    {
        if (Status != LeaveStatus.Pending)
            throw new BusinessRuleViolationException("Only pending leave applications can be edited.");

        LeaveTypeId = leaveTypeId;
        Date = date;
        LeaveDays = leaveDays;
        CoverPersonId = coverPersonId;
        Reason = reason;
        UpdatedAt = DateTime.UtcNow;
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
}
