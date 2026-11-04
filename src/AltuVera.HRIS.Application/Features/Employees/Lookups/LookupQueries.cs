using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Lookups;

// ── Employee Categories ───────────────────────────────────────────────────────
public record GetEmployeeCategoriesQuery : IRequest<List<LookupDto>>;
internal sealed class GetEmployeeCategoriesHandler(IApplicationDbContext db) : IRequestHandler<GetEmployeeCategoriesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetEmployeeCategoriesQuery _, CancellationToken ct) =>
        db.EmployeeCategories.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Races ─────────────────────────────────────────────────────────────────────
public record GetRacesQuery : IRequest<List<LookupDto>>;
internal sealed class GetRacesHandler(IApplicationDbContext db) : IRequestHandler<GetRacesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetRacesQuery _, CancellationToken ct) =>
        db.Races.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Religions ────────────────────────────────────────────────────────────────
public record GetReligionsQuery : IRequest<List<LookupDto>>;
internal sealed class GetReligionsHandler(IApplicationDbContext db) : IRequestHandler<GetReligionsQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetReligionsQuery _, CancellationToken ct) =>
        db.Religions.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Relationships ─────────────────────────────────────────────────────────────
public record GetRelationshipsQuery : IRequest<List<LookupDto>>;
internal sealed class GetRelationshipsHandler(IApplicationDbContext db) : IRequestHandler<GetRelationshipsQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetRelationshipsQuery _, CancellationToken ct) =>
        db.Relationships.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Expertise Domains ─────────────────────────────────────────────────────────
public record GetExpertiseDomainsQuery : IRequest<List<LookupDto>>;
internal sealed class GetExpertiseDomainsHandler(IApplicationDbContext db) : IRequestHandler<GetExpertiseDomainsQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetExpertiseDomainsQuery _, CancellationToken ct) =>
        db.ExpertiseDomains.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Membership Types ──────────────────────────────────────────────────────────
public record GetMembershipTypesQuery : IRequest<List<LookupDto>>;
internal sealed class GetMembershipTypesHandler(IApplicationDbContext db) : IRequestHandler<GetMembershipTypesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetMembershipTypesQuery _, CancellationToken ct) =>
        db.MembershipTypes.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Qualification Types ───────────────────────────────────────────────────────
public record GetQualificationTypesQuery : IRequest<List<LookupDto>>;
internal sealed class GetQualificationTypesHandler(IApplicationDbContext db) : IRequestHandler<GetQualificationTypesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetQualificationTypesQuery _, CancellationToken ct) =>
        db.QualificationTypes.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Qualification Statuses ────────────────────────────────────────────────────
public record GetQualificationStatusesQuery : IRequest<List<LookupDto>>;
internal sealed class GetQualificationStatusesHandler(IApplicationDbContext db) : IRequestHandler<GetQualificationStatusesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetQualificationStatusesQuery _, CancellationToken ct) =>
        db.QualificationStatuses.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Recreational Activity Categories ─────────────────────────────────────────
public record GetRecreationalActivityCategoriesQuery : IRequest<List<LookupDto>>;
internal sealed class GetRecreationalActivityCategoriesHandler(IApplicationDbContext db) : IRequestHandler<GetRecreationalActivityCategoriesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetRecreationalActivityCategoriesQuery _, CancellationToken ct) =>
        db.RecreationalActivityCategories.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Member Status Descriptions ────────────────────────────────────────────────
public record GetMemberStatusDescriptionsQuery : IRequest<List<LookupDto>>;
internal sealed class GetMemberStatusDescriptionsHandler(IApplicationDbContext db) : IRequestHandler<GetMemberStatusDescriptionsQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetMemberStatusDescriptionsQuery _, CancellationToken ct) =>
        db.MemberStatusDescriptions.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Employee Asset Types ──────────────────────────────────────────────────────
public record GetEmployeeAssetTypesQuery : IRequest<List<LookupDto>>;
internal sealed class GetEmployeeAssetTypesHandler(IApplicationDbContext db) : IRequestHandler<GetEmployeeAssetTypesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetEmployeeAssetTypesQuery _, CancellationToken ct) =>
        db.EmployeeAssetTypes.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Employee Request Types ────────────────────────────────────────────────────
public record GetEmployeeRequestTypesQuery : IRequest<List<LookupDto>>;
internal sealed class GetEmployeeRequestTypesHandler(IApplicationDbContext db) : IRequestHandler<GetEmployeeRequestTypesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetEmployeeRequestTypesQuery _, CancellationToken ct) =>
        db.EmployeeRequestTypes.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Membership Institutes ─────────────────────────────────────────────────────
public record GetMembershipInstitutesQuery : IRequest<List<LookupDto>>;
internal sealed class GetMembershipInstitutesHandler(IApplicationDbContext db) : IRequestHandler<GetMembershipInstitutesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetMembershipInstitutesQuery _, CancellationToken ct) =>
        db.MembershipInstitutes.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Tax Tables ────────────────────────────────────────────────────────────────
public record GetTaxTablesQuery : IRequest<List<LookupDto>>;
internal sealed class GetTaxTablesHandler(IApplicationDbContext db) : IRequestHandler<GetTaxTablesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetTaxTablesQuery _, CancellationToken ct) =>
        db.TaxTables.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}

// ── Currencies ────────────────────────────────────────────────────────────────
public record GetCurrenciesQuery : IRequest<List<LookupWithCodeDto>>;
internal sealed class GetCurrenciesHandler(IApplicationDbContext db) : IRequestHandler<GetCurrenciesQuery, List<LookupWithCodeDto>>
{
    public Task<List<LookupWithCodeDto>> Handle(GetCurrenciesQuery _, CancellationToken ct) =>
        db.Currencies.OrderBy(x => x.Name).Select(x => new LookupWithCodeDto(x.Id, x.Name, x.Code)).ToListAsync(ct);
}

// ── Job Tasks ─────────────────────────────────────────────────────────────────
public record GetJobTasksQuery : IRequest<List<JobTaskDto>>;
internal sealed class GetJobTasksHandler(IApplicationDbContext db) : IRequestHandler<GetJobTasksQuery, List<JobTaskDto>>
{
    public Task<List<JobTaskDto>> Handle(GetJobTasksQuery _, CancellationToken ct) =>
        db.JobTasks.OrderBy(x => x.Name).Select(x => new JobTaskDto(x.Id, x.Name, x.ShortCode)).ToListAsync(ct);
}

// ── Grades ────────────────────────────────────────────────────────────────────
public record GetGradesQuery : IRequest<List<GradeDto>>;
internal sealed class GetGradesHandler(IApplicationDbContext db) : IRequestHandler<GetGradesQuery, List<GradeDto>>
{
    public Task<List<GradeDto>> Handle(GetGradesQuery _, CancellationToken ct) =>
        db.Grades.OrderBy(x => x.RankingOrder).Select(x => new GradeDto(x.Id, x.Name, x.RankingOrder)).ToListAsync(ct);
}

// ── Occupational Grade Descriptions ──────────────────────────────────────────
public record GetOccupationalGradeDescriptionsQuery : IRequest<List<OccupationalGradeDto>>;
internal sealed class GetOccupationalGradeDescriptionsHandler(IApplicationDbContext db) : IRequestHandler<GetOccupationalGradeDescriptionsQuery, List<OccupationalGradeDto>>
{
    public Task<List<OccupationalGradeDto>> Handle(GetOccupationalGradeDescriptionsQuery _, CancellationToken ct) =>
        db.OccupationalGradeDescriptions.OrderBy(x => x.Code).Select(x => new OccupationalGradeDto(x.Id, x.Code, x.Name)).ToListAsync(ct);
}

// ── Benefit Types ─────────────────────────────────────────────────────────────
public record GetBenefitTypesQuery : IRequest<List<BenefitTypeDto>>;
internal sealed class GetBenefitTypesHandler(IApplicationDbContext db) : IRequestHandler<GetBenefitTypesQuery, List<BenefitTypeDto>>
{
    public Task<List<BenefitTypeDto>> Handle(GetBenefitTypesQuery _, CancellationToken ct) =>
        db.BenefitTypes.OrderBy(x => x.Code).Select(x => new BenefitTypeDto(x.Id, x.Code, x.Name, x.IsActive)).ToListAsync(ct);
}

// ── Recreational Activities ───────────────────────────────────────────────────
public record GetRecreationalActivitiesQuery : IRequest<List<RecreationalActivityDto>>;
internal sealed class GetRecreationalActivitiesHandler(IApplicationDbContext db) : IRequestHandler<GetRecreationalActivitiesQuery, List<RecreationalActivityDto>>
{
    public Task<List<RecreationalActivityDto>> Handle(GetRecreationalActivitiesQuery _, CancellationToken ct) =>
        db.RecreationalActivities.OrderBy(x => x.Name).Select(x => new RecreationalActivityDto(
            x.Id, x.Name, x.CategoryId,
            db.RecreationalActivityCategories.Where(c => c.Id == x.CategoryId).Select(c => c.Name).FirstOrDefault()
        )).ToListAsync(ct);
}

// ── Qualifications Master ─────────────────────────────────────────────────────
public record GetQualificationsMasterQuery : IRequest<List<QualificationMasterDto>>;
internal sealed class GetQualificationsMasterHandler(IApplicationDbContext db) : IRequestHandler<GetQualificationsMasterQuery, List<QualificationMasterDto>>
{
    public Task<List<QualificationMasterDto>> Handle(GetQualificationsMasterQuery _, CancellationToken ct) =>
        db.QualificationsMaster.OrderBy(x => x.Name).Select(x => new QualificationMasterDto(
            x.Id, x.Name, x.QualificationTypeId,
            db.QualificationTypes.Where(t => t.Id == x.QualificationTypeId).Select(t => t.Name).FirstOrDefault()
        )).ToListAsync(ct);
}

// ── Departments ───────────────────────────────────────────────────────────────
public record GetDepartmentsQuery : IRequest<List<DepartmentDto>>;
internal sealed class GetDepartmentsHandler(IApplicationDbContext db) : IRequestHandler<GetDepartmentsQuery, List<DepartmentDto>>
{
    public Task<List<DepartmentDto>> Handle(GetDepartmentsQuery _, CancellationToken ct) =>
        db.Departments.OrderBy(x => x.Name).Select(x => new DepartmentDto(
            x.Id, x.Name, x.OrgUnitId,
            db.OrgUnits.Where(o => o.Id == x.OrgUnitId).Select(o => o.Name).FirstOrDefault(),
            x.ParentDepartmentId
        )).ToListAsync(ct);
}

// ── Nationalities (re-use existing) ──────────────────────────────────────────
public record GetNationalitiesQuery : IRequest<List<LookupDto>>;
internal sealed class GetNationalitiesHandler(IApplicationDbContext db) : IRequestHandler<GetNationalitiesQuery, List<LookupDto>>
{
    public Task<List<LookupDto>> Handle(GetNationalitiesQuery _, CancellationToken ct) =>
        db.Nationalities.OrderBy(x => x.Name).Select(x => new LookupDto(x.Id, x.Name)).ToListAsync(ct);
}
