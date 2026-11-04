using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Organization;

public class Location : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public int CountryId { get; private set; }

    public Country? Country { get; private set; }
    public ICollection<OrgUnit> OrgUnits { get; private set; } = [];

    private Location() { }

    public static Location Create(string name, int countryId)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return new Location { Name = name, CountryId = countryId };
    }

    public void Update(string name, int countryId)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        Name = name;
        CountryId = countryId;
        UpdatedAt = DateTime.UtcNow;
    }
}
