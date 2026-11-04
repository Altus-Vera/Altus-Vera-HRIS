using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Organization;

public class CostCenter : BaseEntity
{
    public string Code { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public int? OrgUnitId { get; private set; }

    public OrgUnit? OrgUnit { get; private set; }

    private CostCenter() { }

    public static CostCenter Create(string code, string name, int? orgUnitId = null, string? description = null) =>
        new()
        {
            Code = code.ToUpperInvariant(),
            Name = name,
            OrgUnitId = orgUnitId,
            Description = description
        };

    public void Update(string name, string? description)
    {
        Name = name;
        Description = description;
        UpdatedAt = DateTime.UtcNow;
    }
}
