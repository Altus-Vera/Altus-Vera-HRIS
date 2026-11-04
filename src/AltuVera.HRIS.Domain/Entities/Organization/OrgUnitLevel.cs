using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Organization;

public class OrgUnitLevel : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public int LevelId { get; private set; }

    public ICollection<OrgUnit> OrgUnits { get; private set; } = [];

    private OrgUnitLevel() { }

    public static OrgUnitLevel Create(string name, int levelId)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return new OrgUnitLevel { Name = name, LevelId = levelId };
    }

    public void Update(string name, int levelId)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        Name = name;
        LevelId = levelId;
        UpdatedAt = DateTime.UtcNow;
    }
}
