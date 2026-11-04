using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Organization;

public class OrgUnit : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public string Abbreviation { get; private set; } = string.Empty;
    public int? OrgUnitLevelId { get; private set; }
    public int? LocationId { get; private set; }
    public int? ParentOrgUnitId { get; private set; }
    public string? Address { get; private set; }
    public string? PhoneNo { get; private set; }
    public string? FaxNo { get; private set; }
    public string? Email { get; private set; }
    public bool IsActive { get; private set; } = true;
    public bool IsCompany { get; private set; } = false;
    public int? HeadEmployeeId { get; private set; }

    public OrgUnitLevel? Level { get; private set; }
    public Location? Location { get; private set; }
    public OrgUnit? Parent { get; private set; }
    public ICollection<OrgUnit> Children { get; private set; } = [];

    private OrgUnit() { }

    public static OrgUnit Create(
        string name, string abbreviation,
        int? orgUnitLevelId, int? locationId, int? parentOrgUnitId,
        string? address, string? phoneNo, string? faxNo, string? email,
        bool isActive, bool isCompany)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentException.ThrowIfNullOrWhiteSpace(abbreviation);

        return new OrgUnit
        {
            Name = name,
            Abbreviation = abbreviation,
            OrgUnitLevelId = orgUnitLevelId,
            LocationId = locationId,
            ParentOrgUnitId = parentOrgUnitId,
            Address = address,
            PhoneNo = phoneNo,
            FaxNo = faxNo,
            Email = email,
            IsActive = isActive,
            IsCompany = isCompany
        };
    }

    public void Update(
        string name, string abbreviation,
        int? orgUnitLevelId, int? locationId, int? parentOrgUnitId,
        string? address, string? phoneNo, string? faxNo, string? email,
        bool isActive, bool isCompany)
    {
        Name = name;
        Abbreviation = abbreviation;
        OrgUnitLevelId = orgUnitLevelId;
        LocationId = locationId;
        ParentOrgUnitId = parentOrgUnitId;
        Address = address;
        PhoneNo = phoneNo;
        FaxNo = faxNo;
        Email = email;
        IsActive = isActive;
        IsCompany = isCompany;
        UpdatedAt = DateTime.UtcNow;
    }

    public void AssignHead(int employeeId)
    {
        HeadEmployeeId = employeeId;
        UpdatedAt = DateTime.UtcNow;
    }
}
