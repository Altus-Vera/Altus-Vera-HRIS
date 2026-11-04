using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Queries;

// ── Shared DTOs ───────────────────────────────────────────────────────────────

public record DependentDto(int Id, string Name, string Relationship, DateOnly? DateOfBirth, string? Telephone);
public record EmergencyContactDto(int Id, string Name, string Relationship, string? MobileNo, string? HomeTelNo, int PriorityOrder);
public record BankAccountDto(int Id, string Bank, string Branch, string AccountNo, string AccountType, bool IsActive);
public record QualificationDto(int Id, string Type, string Qualification, int? Year);
public record ExperienceDto(int Id, string Type, string Company, string Designation, DateOnly? StartDate, DateOnly? EndDate);
public record ExpertiseDto(int Id, string Domain, string Area, string? Description);
public record MembershipDto(int Id, string Type, string Institute, string Title);
public record AssetDto(int Id, string Type, string Status, DateOnly? IssuedDate, DateOnly? ReturnedDate);
public record AttachmentDto(int Id, string Name, string FilePath, string? Description);
public record MiscDto(int Id, string Activity, string? Remarks);

// ── Dependents ────────────────────────────────────────────────────────────────

public record GetDependentsQuery(int EmployeeId) : IRequest<List<DependentDto>>;
internal sealed class GetDependentsHandler(IApplicationDbContext db) : IRequestHandler<GetDependentsQuery, List<DependentDto>>
{
    public Task<List<DependentDto>> Handle(GetDependentsQuery r, CancellationToken ct) =>
        db.EmployeeDependents
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderBy(x => x.Name)
            .Select(x => new DependentDto(x.Id, x.Name, x.Relationship, x.DateOfBirth, x.Telephone))
            .ToListAsync(ct);
}

// ── Emergency Contacts ────────────────────────────────────────────────────────

public record GetEmergencyContactsQuery(int EmployeeId) : IRequest<List<EmergencyContactDto>>;
internal sealed class GetEmergencyContactsHandler(IApplicationDbContext db) : IRequestHandler<GetEmergencyContactsQuery, List<EmergencyContactDto>>
{
    public Task<List<EmergencyContactDto>> Handle(GetEmergencyContactsQuery r, CancellationToken ct) =>
        db.EmployeeEmergencyContacts
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderBy(x => x.PriorityOrder)
            .Select(x => new EmergencyContactDto(x.Id, x.Name, x.Relationship, x.MobileNo, x.HomeTelNo, x.PriorityOrder))
            .ToListAsync(ct);
}

// ── Bank Accounts ─────────────────────────────────────────────────────────────

public record GetBankAccountsQuery(int EmployeeId) : IRequest<List<BankAccountDto>>;
internal sealed class GetBankAccountsHandler(IApplicationDbContext db) : IRequestHandler<GetBankAccountsQuery, List<BankAccountDto>>
{
    public Task<List<BankAccountDto>> Handle(GetBankAccountsQuery r, CancellationToken ct) =>
        db.EmployeeBankAccounts
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderBy(x => x.Bank)
            .Select(x => new BankAccountDto(x.Id, x.Bank, x.Branch, x.AccountNo, x.AccountType, x.IsActive))
            .ToListAsync(ct);
}

// ── Qualifications ────────────────────────────────────────────────────────────

public record GetQualificationsQuery(int EmployeeId) : IRequest<List<QualificationDto>>;
internal sealed class GetQualificationsHandler(IApplicationDbContext db) : IRequestHandler<GetQualificationsQuery, List<QualificationDto>>
{
    public Task<List<QualificationDto>> Handle(GetQualificationsQuery r, CancellationToken ct) =>
        db.EmployeeQualifications
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderByDescending(x => x.Year)
            .Select(x => new QualificationDto(x.Id, x.Type, x.Qualification, x.Year))
            .ToListAsync(ct);
}

// ── Experience ────────────────────────────────────────────────────────────────

public record GetExperiencesQuery(int EmployeeId) : IRequest<List<ExperienceDto>>;
internal sealed class GetExperiencesHandler(IApplicationDbContext db) : IRequestHandler<GetExperiencesQuery, List<ExperienceDto>>
{
    public Task<List<ExperienceDto>> Handle(GetExperiencesQuery r, CancellationToken ct) =>
        db.EmployeeExperiences
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderByDescending(x => x.StartDate)
            .Select(x => new ExperienceDto(x.Id, x.Type, x.Company, x.Designation, x.StartDate, x.EndDate))
            .ToListAsync(ct);
}

// ── Expertise ─────────────────────────────────────────────────────────────────

public record GetExpertiseQuery(int EmployeeId) : IRequest<List<ExpertiseDto>>;
internal sealed class GetExpertiseHandler(IApplicationDbContext db) : IRequestHandler<GetExpertiseQuery, List<ExpertiseDto>>
{
    public Task<List<ExpertiseDto>> Handle(GetExpertiseQuery r, CancellationToken ct) =>
        db.EmployeeExpertise
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderBy(x => x.Domain)
            .Select(x => new ExpertiseDto(x.Id, x.Domain, x.Area, x.Description))
            .ToListAsync(ct);
}

// ── Memberships ───────────────────────────────────────────────────────────────

public record GetMembershipsQuery(int EmployeeId) : IRequest<List<MembershipDto>>;
internal sealed class GetMembershipsHandler(IApplicationDbContext db) : IRequestHandler<GetMembershipsQuery, List<MembershipDto>>
{
    public Task<List<MembershipDto>> Handle(GetMembershipsQuery r, CancellationToken ct) =>
        db.EmployeeMemberships
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderBy(x => x.Institute)
            .Select(x => new MembershipDto(x.Id, x.Type, x.Institute, x.Title))
            .ToListAsync(ct);
}

// ── Assets ────────────────────────────────────────────────────────────────────

public record GetAssetsQuery(int EmployeeId) : IRequest<List<AssetDto>>;
internal sealed class GetAssetsHandler(IApplicationDbContext db) : IRequestHandler<GetAssetsQuery, List<AssetDto>>
{
    public Task<List<AssetDto>> Handle(GetAssetsQuery r, CancellationToken ct) =>
        db.EmployeeAssets
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderByDescending(x => x.IssuedDate)
            .Select(x => new AssetDto(x.Id, x.Type, x.Status, x.IssuedDate, x.ReturnedDate))
            .ToListAsync(ct);
}

// ── Attachments ───────────────────────────────────────────────────────────────

public record GetAttachmentsQuery(int EmployeeId) : IRequest<List<AttachmentDto>>;
internal sealed class GetAttachmentsHandler(IApplicationDbContext db) : IRequestHandler<GetAttachmentsQuery, List<AttachmentDto>>
{
    public Task<List<AttachmentDto>> Handle(GetAttachmentsQuery r, CancellationToken ct) =>
        db.EmployeeAttachments
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderBy(x => x.Name)
            .Select(x => new AttachmentDto(x.Id, x.Name, x.FilePath, x.Description))
            .ToListAsync(ct);
}

// ── Misc Activities ───────────────────────────────────────────────────────────

public record GetMiscActivitiesQuery(int EmployeeId) : IRequest<List<MiscDto>>;
internal sealed class GetMiscActivitiesHandler(IApplicationDbContext db) : IRequestHandler<GetMiscActivitiesQuery, List<MiscDto>>
{
    public Task<List<MiscDto>> Handle(GetMiscActivitiesQuery r, CancellationToken ct) =>
        db.EmployeeMiscActivities
            .Where(x => x.EmployeeId == r.EmployeeId)
            .OrderBy(x => x.Activity)
            .Select(x => new MiscDto(x.Id, x.Activity, x.Remarks))
            .ToListAsync(ct);
}
