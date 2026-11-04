namespace AltuVera.HRIS.Application.Features.Organization.DTOs;

public record OrgUnitDto(
    int Id,
    string Name,
    string Abbreviation,
    int? OrgUnitLevelId,
    string? LevelName,
    int? LocationId,
    string? LocationName,
    int? ParentOrgUnitId,
    string? ParentName,
    string? Address,
    string? PhoneNo,
    string? FaxNo,
    string? Email,
    bool IsActive,
    bool IsCompany,
    string Path
);

public record OrgUnitTreeDto(
    int Id,
    string Name,
    string Abbreviation,
    string? LevelName,
    bool IsActive,
    List<OrgUnitTreeDto> Children
);

public record OrgUnitLookupDto(int Id, string Name, string Abbreviation);
