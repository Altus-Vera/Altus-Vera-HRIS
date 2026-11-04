namespace AltuVera.HRIS.Application.Features.Organization.DTOs;

public record CostCenterDto(int Id, string Code, string Name, string? Description, int? OrgUnitId, string? OrgUnitName);
