using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

// ── Simple name-only lookups ─────────────────────────────────────────────────

public class EmployeeCategory : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private EmployeeCategory() { }
    public static EmployeeCategory Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class Race : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private Race() { }
    public static Race Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class Religion : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private Religion() { }
    public static Religion Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class Relationship : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private Relationship() { }
    public static Relationship Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class ExpertiseDomain : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private ExpertiseDomain() { }
    public static ExpertiseDomain Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class MembershipType : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private MembershipType() { }
    public static MembershipType Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class QualificationType : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private QualificationType() { }
    public static QualificationType Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class QualificationStatus : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private QualificationStatus() { }
    public static QualificationStatus Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class RecreationalActivityCategory : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private RecreationalActivityCategory() { }
    public static RecreationalActivityCategory Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class TaxTable : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private TaxTable() { }
    public static TaxTable Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class MemberStatusDescription : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private MemberStatusDescription() { }
    public static MemberStatusDescription Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class EmployeeAssetType : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private EmployeeAssetType() { }
    public static EmployeeAssetType Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class EmployeeRequestType : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private EmployeeRequestType() { }
    public static EmployeeRequestType Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class MembershipInstitute : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    private MembershipInstitute() { }
    public static MembershipInstitute Create(string name) => new() { Name = name };
    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}

// ── Lookups with Code ────────────────────────────────────────────────────────

public class Currency : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public string Code { get; private set; } = string.Empty;
    private Currency() { }
    public static Currency Create(string name, string code) => new() { Name = name, Code = code };
    public void Update(string name, string code) { Name = name; Code = code; UpdatedAt = DateTime.UtcNow; }
}

public class JobTask : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public string? ShortCode { get; private set; }
    private JobTask() { }
    public static JobTask Create(string name, string? shortCode = null) => new() { Name = name, ShortCode = shortCode };
    public void Update(string name, string? shortCode) { Name = name; ShortCode = shortCode; UpdatedAt = DateTime.UtcNow; }
}

public class OccupationalGradeDescription : BaseEntity
{
    public string Code { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    private OccupationalGradeDescription() { }
    public static OccupationalGradeDescription Create(string code, string name) => new() { Code = code, Name = name };
    public void Update(string code, string name) { Code = code; Name = name; UpdatedAt = DateTime.UtcNow; }
}

public class BenefitType : BaseEntity
{
    public string Code { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;
    private BenefitType() { }
    public static BenefitType Create(string code, string name, bool isActive = true) => new() { Code = code, Name = name, IsActive = isActive };
    public void Update(string code, string name, bool isActive) { Code = code; Name = name; IsActive = isActive; UpdatedAt = DateTime.UtcNow; }
}

// ── Relational lookups ───────────────────────────────────────────────────────

public class QualificationMaster : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public int? QualificationTypeId { get; private set; }
    private QualificationMaster() { }
    public static QualificationMaster Create(string name, int? qualificationTypeId = null) => new() { Name = name, QualificationTypeId = qualificationTypeId };
    public void Update(string name, int? qualificationTypeId) { Name = name; QualificationTypeId = qualificationTypeId; UpdatedAt = DateTime.UtcNow; }
}

public class RecreationalActivity : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public int? CategoryId { get; private set; }
    private RecreationalActivity() { }
    public static RecreationalActivity Create(string name, int? categoryId = null) => new() { Name = name, CategoryId = categoryId };
    public void Update(string name, int? categoryId) { Name = name; CategoryId = categoryId; UpdatedAt = DateTime.UtcNow; }
}
