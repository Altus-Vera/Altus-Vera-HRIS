using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Organization;

public class Country : BaseEntity
{
    public string Name { get; private set; } = string.Empty;

    public ICollection<Location> Locations { get; private set; } = [];

    private Country() { }

    public static Country Create(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return new Country { Name = name };
    }

    public void Update(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        Name = name;
        UpdatedAt = DateTime.UtcNow;
    }
}
