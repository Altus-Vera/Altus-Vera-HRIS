using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Lifecycle;
using AltuVera.HRIS.Domain.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Lifecycle;

// ── Lifecycle Reasons ─────────────────────────────────────────────────────────

public record CreateLifecycleReasonCommand(string Name) : IRequest<int>;
internal sealed class CreateLifecycleReasonHandler(IApplicationDbContext db) : IRequestHandler<CreateLifecycleReasonCommand, int>
{
    public async Task<int> Handle(CreateLifecycleReasonCommand r, CancellationToken ct)
    {
        var entity = LifecycleReason.Create(r.Name);
        db.LifecycleReasons.Add(entity);
        await db.SaveChangesAsync(ct);
        return entity.Id;
    }
}

public record UpdateLifecycleReasonCommand(int Id, string Name) : IRequest;
internal sealed class UpdateLifecycleReasonHandler(IApplicationDbContext db) : IRequestHandler<UpdateLifecycleReasonCommand>
{
    public async Task Handle(UpdateLifecycleReasonCommand r, CancellationToken ct)
    {
        var entity = await db.LifecycleReasons.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleReason), r.Id);
        entity.Update(r.Name);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteLifecycleReasonCommand(int Id) : IRequest;
internal sealed class DeleteLifecycleReasonHandler(IApplicationDbContext db) : IRequestHandler<DeleteLifecycleReasonCommand>
{
    public async Task Handle(DeleteLifecycleReasonCommand r, CancellationToken ct)
    {
        var entity = await db.LifecycleReasons.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleReason), r.Id);
        entity.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Lifecycle Application Types ───────────────────────────────────────────────

public record CreateLifecycleApplicationTypeCommand(string Name) : IRequest<int>;
internal sealed class CreateLifecycleApplicationTypeHandler(IApplicationDbContext db) : IRequestHandler<CreateLifecycleApplicationTypeCommand, int>
{
    public async Task<int> Handle(CreateLifecycleApplicationTypeCommand r, CancellationToken ct)
    {
        var entity = LifecycleApplicationType.Create(r.Name);
        db.LifecycleApplicationTypes.Add(entity);
        await db.SaveChangesAsync(ct);
        return entity.Id;
    }
}

public record UpdateLifecycleApplicationTypeCommand(int Id, string Name) : IRequest;
internal sealed class UpdateLifecycleApplicationTypeHandler(IApplicationDbContext db) : IRequestHandler<UpdateLifecycleApplicationTypeCommand>
{
    public async Task Handle(UpdateLifecycleApplicationTypeCommand r, CancellationToken ct)
    {
        var entity = await db.LifecycleApplicationTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplicationType), r.Id);
        entity.Update(r.Name);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteLifecycleApplicationTypeCommand(int Id) : IRequest;
internal sealed class DeleteLifecycleApplicationTypeHandler(IApplicationDbContext db) : IRequestHandler<DeleteLifecycleApplicationTypeCommand>
{
    public async Task Handle(DeleteLifecycleApplicationTypeCommand r, CancellationToken ct)
    {
        var entity = await db.LifecycleApplicationTypes.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplicationType), r.Id);
        entity.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Lifecycle Application Type Fields ─────────────────────────────────────────

public record AddLifecycleTypeFieldCommand(int TypeId, string FieldName, bool IsMandatory) : IRequest<int>;
internal sealed class AddLifecycleTypeFieldHandler(IApplicationDbContext db) : IRequestHandler<AddLifecycleTypeFieldCommand, int>
{
    public async Task<int> Handle(AddLifecycleTypeFieldCommand r, CancellationToken ct)
    {
        var type = await db.LifecycleApplicationTypes.FirstOrDefaultAsync(x => x.Id == r.TypeId, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplicationType), r.TypeId);
        var field = LifecycleApplicationTypeField.Create(r.TypeId, r.FieldName, r.IsMandatory);
        db.LifecycleApplicationTypeFields.Add(field);
        await db.SaveChangesAsync(ct);
        return field.Id;
    }
}

public record UpdateLifecycleTypeFieldCommand(int Id, string FieldName, bool IsMandatory) : IRequest;
internal sealed class UpdateLifecycleTypeFieldHandler(IApplicationDbContext db) : IRequestHandler<UpdateLifecycleTypeFieldCommand>
{
    public async Task Handle(UpdateLifecycleTypeFieldCommand r, CancellationToken ct)
    {
        var field = await db.LifecycleApplicationTypeFields.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplicationTypeField), r.Id);
        field.Update(r.FieldName, r.IsMandatory);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteLifecycleTypeFieldCommand(int Id) : IRequest;
internal sealed class DeleteLifecycleTypeFieldHandler(IApplicationDbContext db) : IRequestHandler<DeleteLifecycleTypeFieldCommand>
{
    public async Task Handle(DeleteLifecycleTypeFieldCommand r, CancellationToken ct)
    {
        var field = await db.LifecycleApplicationTypeFields.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplicationTypeField), r.Id);
        field.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Lifecycle Application Type Reasons ────────────────────────────────────────

public record AddLifecycleTypeReasonCommand(int TypeId, int ReasonId) : IRequest<int>;
internal sealed class AddLifecycleTypeReasonHandler(IApplicationDbContext db) : IRequestHandler<AddLifecycleTypeReasonCommand, int>
{
    public async Task<int> Handle(AddLifecycleTypeReasonCommand r, CancellationToken ct)
    {
        var link = LifecycleApplicationTypeReason.Create(r.TypeId, r.ReasonId);
        db.LifecycleApplicationTypeReasons.Add(link);
        await db.SaveChangesAsync(ct);
        return link.Id;
    }
}

public record DeleteLifecycleTypeReasonCommand(int Id) : IRequest;
internal sealed class DeleteLifecycleTypeReasonHandler(IApplicationDbContext db) : IRequestHandler<DeleteLifecycleTypeReasonCommand>
{
    public async Task Handle(DeleteLifecycleTypeReasonCommand r, CancellationToken ct)
    {
        var link = await db.LifecycleApplicationTypeReasons.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplicationTypeReason), r.Id);
        link.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

// ── Lifecycle Applications ─────────────────────────────────────────────────────

public record CreateLifecycleApplicationCommand(
    int EmployeeId, int TypeId, int ReasonId,
    DateOnly Date, DateOnly EffectiveDate, string? Notes) : IRequest<int>;
internal sealed class CreateLifecycleApplicationHandler(IApplicationDbContext db) : IRequestHandler<CreateLifecycleApplicationCommand, int>
{
    public async Task<int> Handle(CreateLifecycleApplicationCommand r, CancellationToken ct)
    {
        var app = LifecycleApplication.Create(r.EmployeeId, r.TypeId, r.ReasonId, r.Date, r.EffectiveDate, r.Notes);
        db.LifecycleApplications.Add(app);
        await db.SaveChangesAsync(ct);
        return app.Id;
    }
}

public record UpdateLifecycleApplicationCommand(
    int Id, int TypeId, int ReasonId,
    DateOnly Date, DateOnly EffectiveDate, string? Notes) : IRequest;
internal sealed class UpdateLifecycleApplicationHandler(IApplicationDbContext db) : IRequestHandler<UpdateLifecycleApplicationCommand>
{
    public async Task Handle(UpdateLifecycleApplicationCommand r, CancellationToken ct)
    {
        var app = await db.LifecycleApplications.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplication), r.Id);
        app.Update(r.TypeId, r.ReasonId, r.Date, r.EffectiveDate, r.Notes);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteLifecycleApplicationCommand(int Id) : IRequest;
internal sealed class DeleteLifecycleApplicationHandler(IApplicationDbContext db) : IRequestHandler<DeleteLifecycleApplicationCommand>
{
    public async Task Handle(DeleteLifecycleApplicationCommand r, CancellationToken ct)
    {
        var app = await db.LifecycleApplications.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplication), r.Id);
        app.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}

public record ApproveLifecycleApplicationCommand(int Id, string ApprovedBy) : IRequest;
internal sealed class ApproveLifecycleApplicationHandler(IApplicationDbContext db) : IRequestHandler<ApproveLifecycleApplicationCommand>
{
    public async Task Handle(ApproveLifecycleApplicationCommand r, CancellationToken ct)
    {
        var app = await db.LifecycleApplications.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplication), r.Id);
        app.Approve(r.ApprovedBy);
        await db.SaveChangesAsync(ct);
    }
}

public record RejectLifecycleApplicationCommand(int Id, string RejectionReason) : IRequest;
internal sealed class RejectLifecycleApplicationHandler(IApplicationDbContext db) : IRequestHandler<RejectLifecycleApplicationCommand>
{
    public async Task Handle(RejectLifecycleApplicationCommand r, CancellationToken ct)
    {
        var app = await db.LifecycleApplications.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplication), r.Id);
        app.Reject(r.RejectionReason);
        await db.SaveChangesAsync(ct);
    }
}

// ── Application Changes ───────────────────────────────────────────────────────

public record AddLifecycleApplicationChangeCommand(int ApplicationId, string FieldName, string? OldValue, string? NewValue) : IRequest<int>;
internal sealed class AddLifecycleApplicationChangeHandler(IApplicationDbContext db) : IRequestHandler<AddLifecycleApplicationChangeCommand, int>
{
    public async Task<int> Handle(AddLifecycleApplicationChangeCommand r, CancellationToken ct)
    {
        var change = LifecycleApplicationChange.Create(r.ApplicationId, r.FieldName, r.OldValue, r.NewValue);
        db.LifecycleApplicationChanges.Add(change);
        await db.SaveChangesAsync(ct);
        return change.Id;
    }
}

public record UpdateLifecycleApplicationChangeCommand(int Id, string FieldName, string? OldValue, string? NewValue) : IRequest;
internal sealed class UpdateLifecycleApplicationChangeHandler(IApplicationDbContext db) : IRequestHandler<UpdateLifecycleApplicationChangeCommand>
{
    public async Task Handle(UpdateLifecycleApplicationChangeCommand r, CancellationToken ct)
    {
        var change = await db.LifecycleApplicationChanges.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplicationChange), r.Id);
        change.Update(r.FieldName, r.OldValue, r.NewValue);
        await db.SaveChangesAsync(ct);
    }
}

public record DeleteLifecycleApplicationChangeCommand(int Id) : IRequest;
internal sealed class DeleteLifecycleApplicationChangeHandler(IApplicationDbContext db) : IRequestHandler<DeleteLifecycleApplicationChangeCommand>
{
    public async Task Handle(DeleteLifecycleApplicationChangeCommand r, CancellationToken ct)
    {
        var change = await db.LifecycleApplicationChanges.FirstOrDefaultAsync(x => x.Id == r.Id, ct)
            ?? throw new EntityNotFoundException(nameof(LifecycleApplicationChange), r.Id);
        change.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }
}
