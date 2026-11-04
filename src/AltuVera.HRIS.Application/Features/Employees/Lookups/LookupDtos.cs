namespace AltuVera.HRIS.Application.Features.Employees.Lookups;

public record LookupDto(int Id, string Name);
public record LookupWithCodeDto(int Id, string Name, string Code);
public record GradeDto(int Id, string Name, int RankingOrder);
public record JobTaskDto(int Id, string Name, string? ShortCode);
public record OccupationalGradeDto(int Id, string Code, string Name);
public record BenefitTypeDto(int Id, string Code, string Name, bool IsActive);
public record RecreationalActivityDto(int Id, string Name, int? CategoryId, string? CategoryName);
public record QualificationMasterDto(int Id, string Name, int? QualificationTypeId, string? QualificationTypeName);
public record DepartmentDto(int Id, string Name, int? OrgUnitId, string? OrgUnitName, int? ParentDepartmentId);
