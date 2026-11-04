using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Lifecycle;

public enum LifecycleApplicationStatus { Pending = 0, Approved = 1, Rejected = 2 }

// ── Lifecycle Reason ─────────────────────────────────────────────────────────

public class LifecycleReason : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private LifecycleReason() { }
    public static LifecycleReason Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

// ── Lifecycle Application Type ────────────────────────────────────────────────

public class LifecycleApplicationType : BaseEntity
{
    public string Name { get; private set; } = string.Empty;

    private readonly List<LifecycleApplicationTypeField> _fields = [];
    public IReadOnlyCollection<LifecycleApplicationTypeField> Fields => _fields.AsReadOnly();

    private readonly List<LifecycleApplicationTypeReason> _reasons = [];
    public IReadOnlyCollection<LifecycleApplicationTypeReason> Reasons => _reasons.AsReadOnly();

    private LifecycleApplicationType() { }

    public static LifecycleApplicationType Create(string name) => new() { Name = name };

    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }

    public LifecycleApplicationTypeField AddField(string fieldName, bool isMandatory)
    {
        var f = LifecycleApplicationTypeField.Create(Id, fieldName, isMandatory);
        _fields.Add(f);
        return f;
    }

    public LifecycleApplicationTypeReason AddReason(int reasonId)
    {
        var r = LifecycleApplicationTypeReason.Create(Id, reasonId);
        _reasons.Add(r);
        return r;
    }
}

// ── Lifecycle Application Type Field ─────────────────────────────────────────

public class LifecycleApplicationTypeField : BaseEntity
{
    public int TypeId { get; private set; }
    public string FieldName { get; private set; } = string.Empty;
    public bool IsMandatory { get; private set; }

    private LifecycleApplicationTypeField() { }

    public static LifecycleApplicationTypeField Create(int typeId, string fieldName, bool isMandatory) =>
        new() { TypeId = typeId, FieldName = fieldName, IsMandatory = isMandatory };

    public void Update(string fieldName, bool isMandatory)
    {
        FieldName = fieldName;
        IsMandatory = isMandatory;
        UpdatedAt = DateTime.UtcNow;
    }
}

// ── Lifecycle Application Type Reason ────────────────────────────────────────

public class LifecycleApplicationTypeReason : BaseEntity
{
    public int TypeId { get; private set; }
    public int ReasonId { get; private set; }
    public LifecycleReason? Reason { get; private set; }

    private LifecycleApplicationTypeReason() { }

    public static LifecycleApplicationTypeReason Create(int typeId, int reasonId) =>
        new() { TypeId = typeId, ReasonId = reasonId };
}

// ── Lifecycle Application ─────────────────────────────────────────────────────

public class LifecycleApplication : BaseEntity
{
    public int EmployeeId { get; private set; }
    public int TypeId { get; private set; }
    public int ReasonId { get; private set; }
    public DateOnly Date { get; private set; }
    public DateOnly EffectiveDate { get; private set; }
    public string? Notes { get; private set; }
    public LifecycleApplicationStatus Status { get; private set; } = LifecycleApplicationStatus.Pending;
    public string? ApprovedBy { get; private set; }
    public DateTime? ApprovedAt { get; private set; }
    public string? RejectionReason { get; private set; }

    private readonly List<LifecycleApplicationChange> _changes = [];
    public IReadOnlyCollection<LifecycleApplicationChange> Changes => _changes.AsReadOnly();

    private LifecycleApplication() { }

    public static LifecycleApplication Create(
        int employeeId, int typeId, int reasonId,
        DateOnly date, DateOnly effectiveDate, string? notes) =>
        new()
        {
            EmployeeId = employeeId,
            TypeId = typeId,
            ReasonId = reasonId,
            Date = date,
            EffectiveDate = effectiveDate,
            Notes = notes,
        };

    public void Update(int typeId, int reasonId, DateOnly date, DateOnly effectiveDate, string? notes)
    {
        TypeId = typeId;
        ReasonId = reasonId;
        Date = date;
        EffectiveDate = effectiveDate;
        Notes = notes;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Approve(string approvedBy)
    {
        Status = LifecycleApplicationStatus.Approved;
        ApprovedBy = approvedBy;
        ApprovedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Reject(string rejectionReason)
    {
        Status = LifecycleApplicationStatus.Rejected;
        RejectionReason = rejectionReason;
        UpdatedAt = DateTime.UtcNow;
    }

    public LifecycleApplicationChange AddChange(string fieldName, string? oldValue, string? newValue)
    {
        var c = LifecycleApplicationChange.Create(Id, fieldName, oldValue, newValue);
        _changes.Add(c);
        return c;
    }
}

// ── Lifecycle Application Change ──────────────────────────────────────────────

public class LifecycleApplicationChange : BaseEntity
{
    public int ApplicationId { get; private set; }
    public string FieldName { get; private set; } = string.Empty;
    public string? OldValue { get; private set; }
    public string? NewValue { get; private set; }

    private LifecycleApplicationChange() { }

    public static LifecycleApplicationChange Create(int applicationId, string fieldName, string? oldValue, string? newValue) =>
        new() { ApplicationId = applicationId, FieldName = fieldName, OldValue = oldValue, NewValue = newValue };

    public void Update(string fieldName, string? oldValue, string? newValue)
    {
        FieldName = fieldName;
        OldValue = oldValue;
        NewValue = newValue;
        UpdatedAt = DateTime.UtcNow;
    }
}
