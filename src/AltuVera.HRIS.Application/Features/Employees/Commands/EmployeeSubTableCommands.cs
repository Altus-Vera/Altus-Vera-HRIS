using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Commands;

// ── Dependents ────────────────────────────────────────────────────────────────

public record AddDependentCommand(int EmployeeId, string Name, string Relationship, DateOnly? DateOfBirth, string? Telephone) : IRequest<int>;
internal sealed class AddDependentHandler(IApplicationDbContext db) : IRequestHandler<AddDependentCommand, int>
{
    public async Task<int> Handle(AddDependentCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var dep = EmployeeDependent.Create(emp.Id, r.Name, r.Relationship, r.DateOfBirth, r.Telephone);
        db.EmployeeDependents.Add(dep);
        await db.SaveChangesAsync(ct);
        return dep.Id;
    }
}

public record UpdateDependentCommand(int Id, int EmployeeId, string Name, string Relationship, DateOnly? DateOfBirth, string? Telephone) : IRequest;
internal sealed class UpdateDependentHandler(IApplicationDbContext db) : IRequestHandler<UpdateDependentCommand>
{
    public async Task Handle(UpdateDependentCommand r, CancellationToken ct)
    {
        var dep = await db.EmployeeDependents.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeDependent), r.Id);
        dep.Update(r.Name, r.Relationship, r.DateOfBirth, r.Telephone);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteDependentCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteDependentHandler(IApplicationDbContext db) : IRequestHandler<DeleteDependentCommand>
{
    public async Task Handle(DeleteDependentCommand r, CancellationToken ct)
    {
        var dep = await db.EmployeeDependents.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeDependent), r.Id);
        dep.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Emergency Contacts ────────────────────────────────────────────────────────

public record AddEmergencyContactCommand(int EmployeeId, string Name, string Relationship, string? MobileNo, string? HomeTelNo, int PriorityOrder) : IRequest<int>;
internal sealed class AddEmergencyContactHandler(IApplicationDbContext db) : IRequestHandler<AddEmergencyContactCommand, int>
{
    public async Task<int> Handle(AddEmergencyContactCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var ec = EmployeeEmergencyContact.Create(emp.Id, r.Name, r.Relationship, r.MobileNo, r.HomeTelNo, r.PriorityOrder);
        db.EmployeeEmergencyContacts.Add(ec);
        await db.SaveChangesAsync(ct);
        return ec.Id;
    }
}

public record UpdateEmergencyContactCommand(int Id, int EmployeeId, string Name, string Relationship, string? MobileNo, string? HomeTelNo, int PriorityOrder) : IRequest;
internal sealed class UpdateEmergencyContactHandler(IApplicationDbContext db) : IRequestHandler<UpdateEmergencyContactCommand>
{
    public async Task Handle(UpdateEmergencyContactCommand r, CancellationToken ct)
    {
        var ec = await db.EmployeeEmergencyContacts.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeEmergencyContact), r.Id);
        ec.Update(r.Name, r.Relationship, r.MobileNo, r.HomeTelNo, r.PriorityOrder);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteEmergencyContactCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteEmergencyContactHandler(IApplicationDbContext db) : IRequestHandler<DeleteEmergencyContactCommand>
{
    public async Task Handle(DeleteEmergencyContactCommand r, CancellationToken ct)
    {
        var ec = await db.EmployeeEmergencyContacts.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeEmergencyContact), r.Id);
        ec.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Bank Accounts ─────────────────────────────────────────────────────────────

public record AddBankAccountCommand(int EmployeeId, string Bank, string Branch, string AccountNo, string AccountType) : IRequest<int>;
internal sealed class AddBankAccountHandler(IApplicationDbContext db) : IRequestHandler<AddBankAccountCommand, int>
{
    public async Task<int> Handle(AddBankAccountCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var ba = EmployeeBankAccount.Create(emp.Id, r.Bank, r.Branch, r.AccountNo, r.AccountType);
        db.EmployeeBankAccounts.Add(ba);
        await db.SaveChangesAsync(ct);
        return ba.Id;
    }
}

public record UpdateBankAccountCommand(int Id, int EmployeeId, string Bank, string Branch, string AccountNo, string AccountType, bool IsActive) : IRequest;
internal sealed class UpdateBankAccountHandler(IApplicationDbContext db) : IRequestHandler<UpdateBankAccountCommand>
{
    public async Task Handle(UpdateBankAccountCommand r, CancellationToken ct)
    {
        var ba = await db.EmployeeBankAccounts.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeBankAccount), r.Id);
        ba.Update(r.Bank, r.Branch, r.AccountNo, r.AccountType, r.IsActive);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteBankAccountCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteBankAccountHandler(IApplicationDbContext db) : IRequestHandler<DeleteBankAccountCommand>
{
    public async Task Handle(DeleteBankAccountCommand r, CancellationToken ct)
    {
        var ba = await db.EmployeeBankAccounts.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeBankAccount), r.Id);
        ba.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Qualifications ────────────────────────────────────────────────────────────

public record AddQualificationCommand(int EmployeeId, string Type, string Qualification, int? Year) : IRequest<int>;
internal sealed class AddQualificationHandler(IApplicationDbContext db) : IRequestHandler<AddQualificationCommand, int>
{
    public async Task<int> Handle(AddQualificationCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var q = EmployeeQualification.Create(emp.Id, r.Type, r.Qualification, r.Year);
        db.EmployeeQualifications.Add(q);
        await db.SaveChangesAsync(ct);
        return q.Id;
    }
}

public record UpdateQualificationCommand(int Id, int EmployeeId, string Type, string Qualification, int? Year) : IRequest;
internal sealed class UpdateQualificationHandler(IApplicationDbContext db) : IRequestHandler<UpdateQualificationCommand>
{
    public async Task Handle(UpdateQualificationCommand r, CancellationToken ct)
    {
        var q = await db.EmployeeQualifications.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeQualification), r.Id);
        q.Update(r.Type, r.Qualification, r.Year);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteQualificationCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteQualificationHandler(IApplicationDbContext db) : IRequestHandler<DeleteQualificationCommand>
{
    public async Task Handle(DeleteQualificationCommand r, CancellationToken ct)
    {
        var q = await db.EmployeeQualifications.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeQualification), r.Id);
        q.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Experience ────────────────────────────────────────────────────────────────

public record AddExperienceCommand(int EmployeeId, string Type, string Company, string Designation, DateOnly? StartDate, DateOnly? EndDate) : IRequest<int>;
internal sealed class AddExperienceHandler(IApplicationDbContext db) : IRequestHandler<AddExperienceCommand, int>
{
    public async Task<int> Handle(AddExperienceCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var ex = EmployeeExperience.Create(emp.Id, r.Type, r.Company, r.Designation, r.StartDate, r.EndDate);
        db.EmployeeExperiences.Add(ex);
        await db.SaveChangesAsync(ct);
        return ex.Id;
    }
}

public record UpdateExperienceCommand(int Id, int EmployeeId, string Type, string Company, string Designation, DateOnly? StartDate, DateOnly? EndDate) : IRequest;
internal sealed class UpdateExperienceHandler(IApplicationDbContext db) : IRequestHandler<UpdateExperienceCommand>
{
    public async Task Handle(UpdateExperienceCommand r, CancellationToken ct)
    {
        var ex = await db.EmployeeExperiences.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeExperience), r.Id);
        ex.Update(r.Type, r.Company, r.Designation, r.StartDate, r.EndDate);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteExperienceCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteExperienceHandler(IApplicationDbContext db) : IRequestHandler<DeleteExperienceCommand>
{
    public async Task Handle(DeleteExperienceCommand r, CancellationToken ct)
    {
        var ex = await db.EmployeeExperiences.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeExperience), r.Id);
        ex.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Expertise ─────────────────────────────────────────────────────────────────

public record AddExpertiseCommand(int EmployeeId, string Domain, string Area, string? Description) : IRequest<int>;
internal sealed class AddExpertiseHandler(IApplicationDbContext db) : IRequestHandler<AddExpertiseCommand, int>
{
    public async Task<int> Handle(AddExpertiseCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var ex = EmployeeExpertise.Create(emp.Id, r.Domain, r.Area, r.Description);
        db.EmployeeExpertise.Add(ex);
        await db.SaveChangesAsync(ct);
        return ex.Id;
    }
}

public record UpdateExpertiseCommand(int Id, int EmployeeId, string Domain, string Area, string? Description) : IRequest;
internal sealed class UpdateExpertiseHandler(IApplicationDbContext db) : IRequestHandler<UpdateExpertiseCommand>
{
    public async Task Handle(UpdateExpertiseCommand r, CancellationToken ct)
    {
        var ex = await db.EmployeeExpertise.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeExpertise), r.Id);
        ex.Update(r.Domain, r.Area, r.Description);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteExpertiseCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteExpertiseHandler(IApplicationDbContext db) : IRequestHandler<DeleteExpertiseCommand>
{
    public async Task Handle(DeleteExpertiseCommand r, CancellationToken ct)
    {
        var ex = await db.EmployeeExpertise.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeExpertise), r.Id);
        ex.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Memberships ───────────────────────────────────────────────────────────────

public record AddMembershipCommand(int EmployeeId, string Type, string Institute, string Title) : IRequest<int>;
internal sealed class AddMembershipHandler(IApplicationDbContext db) : IRequestHandler<AddMembershipCommand, int>
{
    public async Task<int> Handle(AddMembershipCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var m = EmployeeMembership.Create(emp.Id, r.Type, r.Institute, r.Title);
        db.EmployeeMemberships.Add(m);
        await db.SaveChangesAsync(ct);
        return m.Id;
    }
}

public record UpdateMembershipCommand(int Id, int EmployeeId, string Type, string Institute, string Title) : IRequest;
internal sealed class UpdateMembershipHandler(IApplicationDbContext db) : IRequestHandler<UpdateMembershipCommand>
{
    public async Task Handle(UpdateMembershipCommand r, CancellationToken ct)
    {
        var m = await db.EmployeeMemberships.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeMembership), r.Id);
        m.Update(r.Type, r.Institute, r.Title);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteMembershipCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteMembershipHandler(IApplicationDbContext db) : IRequestHandler<DeleteMembershipCommand>
{
    public async Task Handle(DeleteMembershipCommand r, CancellationToken ct)
    {
        var m = await db.EmployeeMemberships.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeMembership), r.Id);
        m.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Assets ────────────────────────────────────────────────────────────────────

public record AddAssetCommand(int EmployeeId, string Type, string Status, DateOnly? IssuedDate, DateOnly? ReturnedDate) : IRequest<int>;
internal sealed class AddAssetHandler(IApplicationDbContext db) : IRequestHandler<AddAssetCommand, int>
{
    public async Task<int> Handle(AddAssetCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var a = EmployeeAsset.Create(emp.Id, r.Type, r.Status, r.IssuedDate, r.ReturnedDate);
        db.EmployeeAssets.Add(a);
        await db.SaveChangesAsync(ct);
        return a.Id;
    }
}

public record UpdateAssetCommand(int Id, int EmployeeId, string Type, string Status, DateOnly? IssuedDate, DateOnly? ReturnedDate) : IRequest;
internal sealed class UpdateAssetHandler(IApplicationDbContext db) : IRequestHandler<UpdateAssetCommand>
{
    public async Task Handle(UpdateAssetCommand r, CancellationToken ct)
    {
        var a = await db.EmployeeAssets.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeAsset), r.Id);
        a.Update(r.Type, r.Status, r.IssuedDate, r.ReturnedDate);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteAssetCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteAssetHandler(IApplicationDbContext db) : IRequestHandler<DeleteAssetCommand>
{
    public async Task Handle(DeleteAssetCommand r, CancellationToken ct)
    {
        var a = await db.EmployeeAssets.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeAsset), r.Id);
        a.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Attachments ───────────────────────────────────────────────────────────────

public record AddAttachmentCommand(int EmployeeId, string Name, string FilePath, string? Description) : IRequest<int>;
internal sealed class AddAttachmentHandler(IApplicationDbContext db) : IRequestHandler<AddAttachmentCommand, int>
{
    public async Task<int> Handle(AddAttachmentCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var a = EmployeeAttachment.Create(emp.Id, r.Name, r.FilePath, r.Description);
        db.EmployeeAttachments.Add(a);
        await db.SaveChangesAsync(ct);
        return a.Id;
    }
}

public record UpdateAttachmentCommand(int Id, int EmployeeId, string Name, string? Description) : IRequest;
internal sealed class UpdateAttachmentHandler(IApplicationDbContext db) : IRequestHandler<UpdateAttachmentCommand>
{
    public async Task Handle(UpdateAttachmentCommand r, CancellationToken ct)
    {
        var a = await db.EmployeeAttachments.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeAttachment), r.Id);
        a.Update(r.Name, r.Description);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteAttachmentCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteAttachmentHandler(IApplicationDbContext db) : IRequestHandler<DeleteAttachmentCommand>
{
    public async Task Handle(DeleteAttachmentCommand r, CancellationToken ct)
    {
        var a = await db.EmployeeAttachments.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeAttachment), r.Id);
        a.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Misc Activities ───────────────────────────────────────────────────────────

public record AddMiscCommand(int EmployeeId, string Activity, string? Remarks) : IRequest<int>;
internal sealed class AddMiscHandler(IApplicationDbContext db) : IRequestHandler<AddMiscCommand, int>
{
    public async Task<int> Handle(AddMiscCommand r, CancellationToken ct)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(Employee), r.EmployeeId);
        var m = EmployeeMisc.Create(emp.Id, r.Activity, r.Remarks);
        db.EmployeeMiscActivities.Add(m);
        await db.SaveChangesAsync(ct);
        return m.Id;
    }
}

public record UpdateMiscCommand(int Id, int EmployeeId, string Activity, string? Remarks) : IRequest;
internal sealed class UpdateMiscHandler(IApplicationDbContext db) : IRequestHandler<UpdateMiscCommand>
{
    public async Task Handle(UpdateMiscCommand r, CancellationToken ct)
    {
        var m = await db.EmployeeMiscActivities.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeMisc), r.Id);
        m.Update(r.Activity, r.Remarks);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteMiscCommand(int Id, int EmployeeId) : IRequest;
internal sealed class DeleteMiscHandler(IApplicationDbContext db) : IRequestHandler<DeleteMiscCommand>
{
    public async Task Handle(DeleteMiscCommand r, CancellationToken ct)
    {
        var m = await db.EmployeeMiscActivities.FirstOrDefaultAsync(x => x.Id == r.Id && x.EmployeeId == r.EmployeeId, ct)
            ?? throw new EntityNotFoundException(nameof(EmployeeMisc), r.Id);
        m.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}
