using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Lookups;

// ── Generic helpers ───────────────────────────────────────────────────────────

file static class AuditHelper
{
    public static string By => "system";
}

// ── Employee Category ─────────────────────────────────────────────────────────
public record CreateEmployeeCategoryCommand(string Name) : IRequest<int>;
internal sealed class CreateEmployeeCategoryHandler(IApplicationDbContext db) : IRequestHandler<CreateEmployeeCategoryCommand, int>
{
    public async Task<int> Handle(CreateEmployeeCategoryCommand r, CancellationToken ct)
    {
        var e = EmployeeCategory.Create(r.Name);
        db.EmployeeCategories.Add(e); await db.SaveChangesAsync(ct); return e.Id;
    }
}
public record UpdateEmployeeCategoryCommand(int Id, string Name) : IRequest;
internal sealed class UpdateEmployeeCategoryHandler(IApplicationDbContext db) : IRequestHandler<UpdateEmployeeCategoryCommand>
{
    public async Task Handle(UpdateEmployeeCategoryCommand r, CancellationToken ct)
    {
        var e = await db.EmployeeCategories.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(EmployeeCategory), r.Id);
        e.Update(r.Name); await db.SaveChangesAsync(ct);
    }
}
public record DeleteEmployeeCategoryCommand(int Id) : IRequest;
internal sealed class DeleteEmployeeCategoryHandler(IApplicationDbContext db) : IRequestHandler<DeleteEmployeeCategoryCommand>
{
    public async Task Handle(DeleteEmployeeCategoryCommand r, CancellationToken ct)
    {
        var e = await db.EmployeeCategories.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(EmployeeCategory), r.Id);
        e.IsDeleted = true; await db.SaveChangesAsync(ct);
    }
}

// ── Race ──────────────────────────────────────────────────────────────────────
public record CreateRaceCommand(string Name) : IRequest<int>;
internal sealed class CreateRaceHandler(IApplicationDbContext db) : IRequestHandler<CreateRaceCommand, int>
{
    public async Task<int> Handle(CreateRaceCommand r, CancellationToken ct)
    { var e = Race.Create(r.Name); db.Races.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateRaceCommand(int Id, string Name) : IRequest;
internal sealed class UpdateRaceHandler(IApplicationDbContext db) : IRequestHandler<UpdateRaceCommand>
{
    public async Task Handle(UpdateRaceCommand r, CancellationToken ct)
    { var e = await db.Races.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Race), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteRaceCommand(int Id) : IRequest;
internal sealed class DeleteRaceHandler(IApplicationDbContext db) : IRequestHandler<DeleteRaceCommand>
{
    public async Task Handle(DeleteRaceCommand r, CancellationToken ct)
    { var e = await db.Races.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Race), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Religion ──────────────────────────────────────────────────────────────────
public record CreateReligionCommand(string Name) : IRequest<int>;
internal sealed class CreateReligionHandler(IApplicationDbContext db) : IRequestHandler<CreateReligionCommand, int>
{
    public async Task<int> Handle(CreateReligionCommand r, CancellationToken ct)
    { var e = Religion.Create(r.Name); db.Religions.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateReligionCommand(int Id, string Name) : IRequest;
internal sealed class UpdateReligionHandler(IApplicationDbContext db) : IRequestHandler<UpdateReligionCommand>
{
    public async Task Handle(UpdateReligionCommand r, CancellationToken ct)
    { var e = await db.Religions.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Religion), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteReligionCommand(int Id) : IRequest;
internal sealed class DeleteReligionHandler(IApplicationDbContext db) : IRequestHandler<DeleteReligionCommand>
{
    public async Task Handle(DeleteReligionCommand r, CancellationToken ct)
    { var e = await db.Religions.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Religion), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Relationship ──────────────────────────────────────────────────────────────
public record CreateRelationshipCommand(string Name) : IRequest<int>;
internal sealed class CreateRelationshipHandler(IApplicationDbContext db) : IRequestHandler<CreateRelationshipCommand, int>
{
    public async Task<int> Handle(CreateRelationshipCommand r, CancellationToken ct)
    { var e = Relationship.Create(r.Name); db.Relationships.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateRelationshipCommand(int Id, string Name) : IRequest;
internal sealed class UpdateRelationshipHandler(IApplicationDbContext db) : IRequestHandler<UpdateRelationshipCommand>
{
    public async Task Handle(UpdateRelationshipCommand r, CancellationToken ct)
    { var e = await db.Relationships.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Relationship), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteRelationshipCommand(int Id) : IRequest;
internal sealed class DeleteRelationshipHandler(IApplicationDbContext db) : IRequestHandler<DeleteRelationshipCommand>
{
    public async Task Handle(DeleteRelationshipCommand r, CancellationToken ct)
    { var e = await db.Relationships.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Relationship), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Expertise Domain ──────────────────────────────────────────────────────────
public record CreateExpertiseDomainCommand(string Name) : IRequest<int>;
internal sealed class CreateExpertiseDomainHandler(IApplicationDbContext db) : IRequestHandler<CreateExpertiseDomainCommand, int>
{
    public async Task<int> Handle(CreateExpertiseDomainCommand r, CancellationToken ct)
    { var e = ExpertiseDomain.Create(r.Name); db.ExpertiseDomains.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateExpertiseDomainCommand(int Id, string Name) : IRequest;
internal sealed class UpdateExpertiseDomainHandler(IApplicationDbContext db) : IRequestHandler<UpdateExpertiseDomainCommand>
{
    public async Task Handle(UpdateExpertiseDomainCommand r, CancellationToken ct)
    { var e = await db.ExpertiseDomains.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(ExpertiseDomain), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteExpertiseDomainCommand(int Id) : IRequest;
internal sealed class DeleteExpertiseDomainHandler(IApplicationDbContext db) : IRequestHandler<DeleteExpertiseDomainCommand>
{
    public async Task Handle(DeleteExpertiseDomainCommand r, CancellationToken ct)
    { var e = await db.ExpertiseDomains.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(ExpertiseDomain), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Membership Type ───────────────────────────────────────────────────────────
public record CreateMembershipTypeCommand(string Name) : IRequest<int>;
internal sealed class CreateMembershipTypeHandler(IApplicationDbContext db) : IRequestHandler<CreateMembershipTypeCommand, int>
{
    public async Task<int> Handle(CreateMembershipTypeCommand r, CancellationToken ct)
    { var e = MembershipType.Create(r.Name); db.MembershipTypes.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateMembershipTypeCommand(int Id, string Name) : IRequest;
internal sealed class UpdateMembershipTypeHandler(IApplicationDbContext db) : IRequestHandler<UpdateMembershipTypeCommand>
{
    public async Task Handle(UpdateMembershipTypeCommand r, CancellationToken ct)
    { var e = await db.MembershipTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(MembershipType), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteMembershipTypeCommand(int Id) : IRequest;
internal sealed class DeleteMembershipTypeHandler(IApplicationDbContext db) : IRequestHandler<DeleteMembershipTypeCommand>
{
    public async Task Handle(DeleteMembershipTypeCommand r, CancellationToken ct)
    { var e = await db.MembershipTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(MembershipType), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Qualification Type ────────────────────────────────────────────────────────
public record CreateQualificationTypeCommand(string Name) : IRequest<int>;
internal sealed class CreateQualificationTypeHandler(IApplicationDbContext db) : IRequestHandler<CreateQualificationTypeCommand, int>
{
    public async Task<int> Handle(CreateQualificationTypeCommand r, CancellationToken ct)
    { var e = QualificationType.Create(r.Name); db.QualificationTypes.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateQualificationTypeCommand(int Id, string Name) : IRequest;
internal sealed class UpdateQualificationTypeHandler(IApplicationDbContext db) : IRequestHandler<UpdateQualificationTypeCommand>
{
    public async Task Handle(UpdateQualificationTypeCommand r, CancellationToken ct)
    { var e = await db.QualificationTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(QualificationType), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteQualificationTypeCommand(int Id) : IRequest;
internal sealed class DeleteQualificationTypeHandler(IApplicationDbContext db) : IRequestHandler<DeleteQualificationTypeCommand>
{
    public async Task Handle(DeleteQualificationTypeCommand r, CancellationToken ct)
    { var e = await db.QualificationTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(QualificationType), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Qualification Status ──────────────────────────────────────────────────────
public record CreateQualificationStatusCommand(string Name) : IRequest<int>;
internal sealed class CreateQualificationStatusHandler(IApplicationDbContext db) : IRequestHandler<CreateQualificationStatusCommand, int>
{
    public async Task<int> Handle(CreateQualificationStatusCommand r, CancellationToken ct)
    { var e = QualificationStatus.Create(r.Name); db.QualificationStatuses.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateQualificationStatusCommand(int Id, string Name) : IRequest;
internal sealed class UpdateQualificationStatusHandler(IApplicationDbContext db) : IRequestHandler<UpdateQualificationStatusCommand>
{
    public async Task Handle(UpdateQualificationStatusCommand r, CancellationToken ct)
    { var e = await db.QualificationStatuses.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(QualificationStatus), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteQualificationStatusCommand(int Id) : IRequest;
internal sealed class DeleteQualificationStatusHandler(IApplicationDbContext db) : IRequestHandler<DeleteQualificationStatusCommand>
{
    public async Task Handle(DeleteQualificationStatusCommand r, CancellationToken ct)
    { var e = await db.QualificationStatuses.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(QualificationStatus), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Recreational Activity Category ────────────────────────────────────────────
public record CreateRecreationalActivityCategoryCommand(string Name) : IRequest<int>;
internal sealed class CreateRecreationalActivityCategoryHandler(IApplicationDbContext db) : IRequestHandler<CreateRecreationalActivityCategoryCommand, int>
{
    public async Task<int> Handle(CreateRecreationalActivityCategoryCommand r, CancellationToken ct)
    { var e = RecreationalActivityCategory.Create(r.Name); db.RecreationalActivityCategories.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateRecreationalActivityCategoryCommand(int Id, string Name) : IRequest;
internal sealed class UpdateRecreationalActivityCategoryHandler(IApplicationDbContext db) : IRequestHandler<UpdateRecreationalActivityCategoryCommand>
{
    public async Task Handle(UpdateRecreationalActivityCategoryCommand r, CancellationToken ct)
    { var e = await db.RecreationalActivityCategories.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(RecreationalActivityCategory), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteRecreationalActivityCategoryCommand(int Id) : IRequest;
internal sealed class DeleteRecreationalActivityCategoryHandler(IApplicationDbContext db) : IRequestHandler<DeleteRecreationalActivityCategoryCommand>
{
    public async Task Handle(DeleteRecreationalActivityCategoryCommand r, CancellationToken ct)
    { var e = await db.RecreationalActivityCategories.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(RecreationalActivityCategory), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Member Status Description ─────────────────────────────────────────────────
public record CreateMemberStatusDescriptionCommand(string Name) : IRequest<int>;
internal sealed class CreateMemberStatusDescriptionHandler(IApplicationDbContext db) : IRequestHandler<CreateMemberStatusDescriptionCommand, int>
{
    public async Task<int> Handle(CreateMemberStatusDescriptionCommand r, CancellationToken ct)
    { var e = MemberStatusDescription.Create(r.Name); db.MemberStatusDescriptions.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateMemberStatusDescriptionCommand(int Id, string Name) : IRequest;
internal sealed class UpdateMemberStatusDescriptionHandler(IApplicationDbContext db) : IRequestHandler<UpdateMemberStatusDescriptionCommand>
{
    public async Task Handle(UpdateMemberStatusDescriptionCommand r, CancellationToken ct)
    { var e = await db.MemberStatusDescriptions.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(MemberStatusDescription), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteMemberStatusDescriptionCommand(int Id) : IRequest;
internal sealed class DeleteMemberStatusDescriptionHandler(IApplicationDbContext db) : IRequestHandler<DeleteMemberStatusDescriptionCommand>
{
    public async Task Handle(DeleteMemberStatusDescriptionCommand r, CancellationToken ct)
    { var e = await db.MemberStatusDescriptions.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(MemberStatusDescription), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Employee Asset Type ───────────────────────────────────────────────────────
public record CreateEmployeeAssetTypeCommand(string Name) : IRequest<int>;
internal sealed class CreateEmployeeAssetTypeHandler(IApplicationDbContext db) : IRequestHandler<CreateEmployeeAssetTypeCommand, int>
{
    public async Task<int> Handle(CreateEmployeeAssetTypeCommand r, CancellationToken ct)
    { var e = EmployeeAssetType.Create(r.Name); db.EmployeeAssetTypes.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateEmployeeAssetTypeCommand(int Id, string Name) : IRequest;
internal sealed class UpdateEmployeeAssetTypeHandler(IApplicationDbContext db) : IRequestHandler<UpdateEmployeeAssetTypeCommand>
{
    public async Task Handle(UpdateEmployeeAssetTypeCommand r, CancellationToken ct)
    { var e = await db.EmployeeAssetTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(EmployeeAssetType), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteEmployeeAssetTypeCommand(int Id) : IRequest;
internal sealed class DeleteEmployeeAssetTypeHandler(IApplicationDbContext db) : IRequestHandler<DeleteEmployeeAssetTypeCommand>
{
    public async Task Handle(DeleteEmployeeAssetTypeCommand r, CancellationToken ct)
    { var e = await db.EmployeeAssetTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(EmployeeAssetType), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Employee Request Type ─────────────────────────────────────────────────────
public record CreateEmployeeRequestTypeCommand(string Name) : IRequest<int>;
internal sealed class CreateEmployeeRequestTypeHandler(IApplicationDbContext db) : IRequestHandler<CreateEmployeeRequestTypeCommand, int>
{
    public async Task<int> Handle(CreateEmployeeRequestTypeCommand r, CancellationToken ct)
    { var e = EmployeeRequestType.Create(r.Name); db.EmployeeRequestTypes.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateEmployeeRequestTypeCommand(int Id, string Name) : IRequest;
internal sealed class UpdateEmployeeRequestTypeHandler(IApplicationDbContext db) : IRequestHandler<UpdateEmployeeRequestTypeCommand>
{
    public async Task Handle(UpdateEmployeeRequestTypeCommand r, CancellationToken ct)
    { var e = await db.EmployeeRequestTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(EmployeeRequestType), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteEmployeeRequestTypeCommand(int Id) : IRequest;
internal sealed class DeleteEmployeeRequestTypeHandler(IApplicationDbContext db) : IRequestHandler<DeleteEmployeeRequestTypeCommand>
{
    public async Task Handle(DeleteEmployeeRequestTypeCommand r, CancellationToken ct)
    { var e = await db.EmployeeRequestTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(EmployeeRequestType), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Membership Institute ──────────────────────────────────────────────────────
public record CreateMembershipInstituteCommand(string Name) : IRequest<int>;
internal sealed class CreateMembershipInstituteHandler(IApplicationDbContext db) : IRequestHandler<CreateMembershipInstituteCommand, int>
{
    public async Task<int> Handle(CreateMembershipInstituteCommand r, CancellationToken ct)
    { var e = MembershipInstitute.Create(r.Name); db.MembershipInstitutes.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateMembershipInstituteCommand(int Id, string Name) : IRequest;
internal sealed class UpdateMembershipInstituteHandler(IApplicationDbContext db) : IRequestHandler<UpdateMembershipInstituteCommand>
{
    public async Task Handle(UpdateMembershipInstituteCommand r, CancellationToken ct)
    { var e = await db.MembershipInstitutes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(MembershipInstitute), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteMembershipInstituteCommand(int Id) : IRequest;
internal sealed class DeleteMembershipInstituteHandler(IApplicationDbContext db) : IRequestHandler<DeleteMembershipInstituteCommand>
{
    public async Task Handle(DeleteMembershipInstituteCommand r, CancellationToken ct)
    { var e = await db.MembershipInstitutes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(MembershipInstitute), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Tax Table ─────────────────────────────────────────────────────────────────
public record CreateTaxTableCommand(string Name) : IRequest<int>;
internal sealed class CreateTaxTableHandler(IApplicationDbContext db) : IRequestHandler<CreateTaxTableCommand, int>
{
    public async Task<int> Handle(CreateTaxTableCommand r, CancellationToken ct)
    { var e = TaxTable.Create(r.Name); db.TaxTables.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateTaxTableCommand(int Id, string Name) : IRequest;
internal sealed class UpdateTaxTableHandler(IApplicationDbContext db) : IRequestHandler<UpdateTaxTableCommand>
{
    public async Task Handle(UpdateTaxTableCommand r, CancellationToken ct)
    { var e = await db.TaxTables.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(TaxTable), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteTaxTableCommand(int Id) : IRequest;
internal sealed class DeleteTaxTableHandler(IApplicationDbContext db) : IRequestHandler<DeleteTaxTableCommand>
{
    public async Task Handle(DeleteTaxTableCommand r, CancellationToken ct)
    { var e = await db.TaxTables.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(TaxTable), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Nationality ───────────────────────────────────────────────────────────────
public record CreateNationalityCommand(string Name) : IRequest<int>;
internal sealed class CreateNationalityHandler(IApplicationDbContext db) : IRequestHandler<CreateNationalityCommand, int>
{
    public async Task<int> Handle(CreateNationalityCommand r, CancellationToken ct)
    { var e = Nationality.Create(r.Name); db.Nationalities.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateNationalityCommand(int Id, string Name) : IRequest;
internal sealed class UpdateNationalityHandler(IApplicationDbContext db) : IRequestHandler<UpdateNationalityCommand>
{
    public async Task Handle(UpdateNationalityCommand r, CancellationToken ct)
    { var e = await db.Nationalities.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Nationality), r.Id); e.Update(r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteNationalityCommand(int Id) : IRequest;
internal sealed class DeleteNationalityHandler(IApplicationDbContext db) : IRequestHandler<DeleteNationalityCommand>
{
    public async Task Handle(DeleteNationalityCommand r, CancellationToken ct)
    { var e = await db.Nationalities.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Nationality), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Currency ──────────────────────────────────────────────────────────────────
public record CreateCurrencyCommand(string Name, string Code) : IRequest<int>;
internal sealed class CreateCurrencyHandler(IApplicationDbContext db) : IRequestHandler<CreateCurrencyCommand, int>
{
    public async Task<int> Handle(CreateCurrencyCommand r, CancellationToken ct)
    { var e = Currency.Create(r.Name, r.Code); db.Currencies.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateCurrencyCommand(int Id, string Name, string Code) : IRequest;
internal sealed class UpdateCurrencyHandler(IApplicationDbContext db) : IRequestHandler<UpdateCurrencyCommand>
{
    public async Task Handle(UpdateCurrencyCommand r, CancellationToken ct)
    { var e = await db.Currencies.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Currency), r.Id); e.Update(r.Name, r.Code); await db.SaveChangesAsync(ct); }
}
public record DeleteCurrencyCommand(int Id) : IRequest;
internal sealed class DeleteCurrencyHandler(IApplicationDbContext db) : IRequestHandler<DeleteCurrencyCommand>
{
    public async Task Handle(DeleteCurrencyCommand r, CancellationToken ct)
    { var e = await db.Currencies.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Currency), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Job Task ──────────────────────────────────────────────────────────────────
public record CreateJobTaskCommand(string Name, string? ShortCode) : IRequest<int>;
internal sealed class CreateJobTaskHandler(IApplicationDbContext db) : IRequestHandler<CreateJobTaskCommand, int>
{
    public async Task<int> Handle(CreateJobTaskCommand r, CancellationToken ct)
    { var e = JobTask.Create(r.Name, r.ShortCode); db.JobTasks.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateJobTaskCommand(int Id, string Name, string? ShortCode) : IRequest;
internal sealed class UpdateJobTaskHandler(IApplicationDbContext db) : IRequestHandler<UpdateJobTaskCommand>
{
    public async Task Handle(UpdateJobTaskCommand r, CancellationToken ct)
    { var e = await db.JobTasks.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(JobTask), r.Id); e.Update(r.Name, r.ShortCode); await db.SaveChangesAsync(ct); }
}
public record DeleteJobTaskCommand(int Id) : IRequest;
internal sealed class DeleteJobTaskHandler(IApplicationDbContext db) : IRequestHandler<DeleteJobTaskCommand>
{
    public async Task Handle(DeleteJobTaskCommand r, CancellationToken ct)
    { var e = await db.JobTasks.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(JobTask), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Grade ─────────────────────────────────────────────────────────────────────
public record CreateGradeCommand(string Name, int RankingOrder) : IRequest<int>;
internal sealed class CreateGradeHandler(IApplicationDbContext db) : IRequestHandler<CreateGradeCommand, int>
{
    public async Task<int> Handle(CreateGradeCommand r, CancellationToken ct)
    { var e = Grade.Create(r.Name, r.RankingOrder); db.Grades.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateGradeCommand(int Id, string Name, int RankingOrder) : IRequest;
internal sealed class UpdateGradeHandler(IApplicationDbContext db) : IRequestHandler<UpdateGradeCommand>
{
    public async Task Handle(UpdateGradeCommand r, CancellationToken ct)
    { var e = await db.Grades.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Grade), r.Id); e.Update(r.Name, r.RankingOrder); await db.SaveChangesAsync(ct); }
}
public record DeleteGradeCommand(int Id) : IRequest;
internal sealed class DeleteGradeHandler(IApplicationDbContext db) : IRequestHandler<DeleteGradeCommand>
{
    public async Task Handle(DeleteGradeCommand r, CancellationToken ct)
    { var e = await db.Grades.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Grade), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Occupational Grade Description ────────────────────────────────────────────
public record CreateOccupationalGradeDescriptionCommand(string Code, string Name) : IRequest<int>;
internal sealed class CreateOccupationalGradeDescriptionHandler(IApplicationDbContext db) : IRequestHandler<CreateOccupationalGradeDescriptionCommand, int>
{
    public async Task<int> Handle(CreateOccupationalGradeDescriptionCommand r, CancellationToken ct)
    { var e = OccupationalGradeDescription.Create(r.Code, r.Name); db.OccupationalGradeDescriptions.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateOccupationalGradeDescriptionCommand(int Id, string Code, string Name) : IRequest;
internal sealed class UpdateOccupationalGradeDescriptionHandler(IApplicationDbContext db) : IRequestHandler<UpdateOccupationalGradeDescriptionCommand>
{
    public async Task Handle(UpdateOccupationalGradeDescriptionCommand r, CancellationToken ct)
    { var e = await db.OccupationalGradeDescriptions.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(OccupationalGradeDescription), r.Id); e.Update(r.Code, r.Name); await db.SaveChangesAsync(ct); }
}
public record DeleteOccupationalGradeDescriptionCommand(int Id) : IRequest;
internal sealed class DeleteOccupationalGradeDescriptionHandler(IApplicationDbContext db) : IRequestHandler<DeleteOccupationalGradeDescriptionCommand>
{
    public async Task Handle(DeleteOccupationalGradeDescriptionCommand r, CancellationToken ct)
    { var e = await db.OccupationalGradeDescriptions.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(OccupationalGradeDescription), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Benefit Type ──────────────────────────────────────────────────────────────
public record CreateBenefitTypeCommand(string Code, string Name, bool IsActive) : IRequest<int>;
internal sealed class CreateBenefitTypeHandler(IApplicationDbContext db) : IRequestHandler<CreateBenefitTypeCommand, int>
{
    public async Task<int> Handle(CreateBenefitTypeCommand r, CancellationToken ct)
    { var e = BenefitType.Create(r.Code, r.Name, r.IsActive); db.BenefitTypes.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateBenefitTypeCommand(int Id, string Code, string Name, bool IsActive) : IRequest;
internal sealed class UpdateBenefitTypeHandler(IApplicationDbContext db) : IRequestHandler<UpdateBenefitTypeCommand>
{
    public async Task Handle(UpdateBenefitTypeCommand r, CancellationToken ct)
    { var e = await db.BenefitTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(BenefitType), r.Id); e.Update(r.Code, r.Name, r.IsActive); await db.SaveChangesAsync(ct); }
}
public record DeleteBenefitTypeCommand(int Id) : IRequest;
internal sealed class DeleteBenefitTypeHandler(IApplicationDbContext db) : IRequestHandler<DeleteBenefitTypeCommand>
{
    public async Task Handle(DeleteBenefitTypeCommand r, CancellationToken ct)
    { var e = await db.BenefitTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(BenefitType), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Recreational Activity ─────────────────────────────────────────────────────
public record CreateRecreationalActivityCommand(string Name, int? CategoryId) : IRequest<int>;
internal sealed class CreateRecreationalActivityHandler(IApplicationDbContext db) : IRequestHandler<CreateRecreationalActivityCommand, int>
{
    public async Task<int> Handle(CreateRecreationalActivityCommand r, CancellationToken ct)
    { var e = RecreationalActivity.Create(r.Name, r.CategoryId); db.RecreationalActivities.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateRecreationalActivityCommand(int Id, string Name, int? CategoryId) : IRequest;
internal sealed class UpdateRecreationalActivityHandler(IApplicationDbContext db) : IRequestHandler<UpdateRecreationalActivityCommand>
{
    public async Task Handle(UpdateRecreationalActivityCommand r, CancellationToken ct)
    { var e = await db.RecreationalActivities.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(RecreationalActivity), r.Id); e.Update(r.Name, r.CategoryId); await db.SaveChangesAsync(ct); }
}
public record DeleteRecreationalActivityCommand(int Id) : IRequest;
internal sealed class DeleteRecreationalActivityHandler(IApplicationDbContext db) : IRequestHandler<DeleteRecreationalActivityCommand>
{
    public async Task Handle(DeleteRecreationalActivityCommand r, CancellationToken ct)
    { var e = await db.RecreationalActivities.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(RecreationalActivity), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Qualification Master ──────────────────────────────────────────────────────
public record CreateQualificationMasterCommand(string Name, int? QualificationTypeId) : IRequest<int>;
internal sealed class CreateQualificationMasterHandler(IApplicationDbContext db) : IRequestHandler<CreateQualificationMasterCommand, int>
{
    public async Task<int> Handle(CreateQualificationMasterCommand r, CancellationToken ct)
    { var e = QualificationMaster.Create(r.Name, r.QualificationTypeId); db.QualificationsMaster.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateQualificationMasterCommand(int Id, string Name, int? QualificationTypeId) : IRequest;
internal sealed class UpdateQualificationMasterHandler(IApplicationDbContext db) : IRequestHandler<UpdateQualificationMasterCommand>
{
    public async Task Handle(UpdateQualificationMasterCommand r, CancellationToken ct)
    { var e = await db.QualificationsMaster.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(QualificationMaster), r.Id); e.Update(r.Name, r.QualificationTypeId); await db.SaveChangesAsync(ct); }
}
public record DeleteQualificationMasterCommand(int Id) : IRequest;
internal sealed class DeleteQualificationMasterHandler(IApplicationDbContext db) : IRequestHandler<DeleteQualificationMasterCommand>
{
    public async Task Handle(DeleteQualificationMasterCommand r, CancellationToken ct)
    { var e = await db.QualificationsMaster.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(QualificationMaster), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}

// ── Department ────────────────────────────────────────────────────────────────
public record CreateDepartmentCommand(string Name, int? OrgUnitId, int? ParentDepartmentId) : IRequest<int>;
internal sealed class CreateDepartmentHandler(IApplicationDbContext db) : IRequestHandler<CreateDepartmentCommand, int>
{
    public async Task<int> Handle(CreateDepartmentCommand r, CancellationToken ct)
    { var e = Department.Create(r.Name, r.OrgUnitId ?? 0, r.ParentDepartmentId); db.Departments.Add(e); await db.SaveChangesAsync(ct); return e.Id; }
}
public record UpdateDepartmentCommand(int Id, string Name, int? OrgUnitId, int? ParentDepartmentId) : IRequest;
internal sealed class UpdateDepartmentHandler(IApplicationDbContext db) : IRequestHandler<UpdateDepartmentCommand>
{
    public async Task Handle(UpdateDepartmentCommand r, CancellationToken ct)
    { var e = await db.Departments.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Department), r.Id); e.Update(r.Name, r.OrgUnitId ?? e.OrgUnitId, r.ParentDepartmentId); await db.SaveChangesAsync(ct); }
}
public record DeleteDepartmentCommand(int Id) : IRequest;
internal sealed class DeleteDepartmentHandler(IApplicationDbContext db) : IRequestHandler<DeleteDepartmentCommand>
{
    public async Task Handle(DeleteDepartmentCommand r, CancellationToken ct)
    { var e = await db.Departments.FirstOrDefaultAsync(x => x.Id == r.Id, ct) ?? throw new EntityNotFoundException(nameof(Department), r.Id); e.IsDeleted = true; await db.SaveChangesAsync(ct); }
}
