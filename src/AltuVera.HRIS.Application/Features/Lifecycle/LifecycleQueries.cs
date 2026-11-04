using AltuVera.HRIS.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using AltuVera.HRIS.Domain.Entities.Lifecycle;

namespace AltuVera.HRIS.Application.Features.Lifecycle;

// ── DTOs ──────────────────────────────────────────────────────────────────────

public record LifecycleReasonDto(int Id, string Name);

public record LifecycleApplicationTypeFieldDto(int Id, string FieldName, bool IsMandatory);
public record LifecycleApplicationTypeReasonDto(int Id, int ReasonId, string ReasonName);
public record LifecycleApplicationTypeDto(int Id, string Name);
public record LifecycleApplicationTypeDetailDto(
    int Id, string Name,
    List<LifecycleApplicationTypeFieldDto> Fields,
    List<LifecycleApplicationTypeReasonDto> Reasons);

public record LifecycleApplicationChangeDto(int Id, string FieldName, string? OldValue, string? NewValue);
public record LifecycleApplicationListDto(
    int Id, int EmployeeId, string EmployeeName,
    int TypeId, string TypeName,
    int ReasonId, string ReasonName,
    DateOnly Date, DateOnly EffectiveDate,
    string Status);
public record LifecycleApplicationDetailDto(
    int Id, int EmployeeId, string EmployeeName,
    int TypeId, string TypeName,
    int ReasonId, string ReasonName,
    DateOnly Date, DateOnly EffectiveDate,
    string? Notes, string Status,
    string? ApprovedBy, DateTime? ApprovedAt, string? RejectionReason,
    List<LifecycleApplicationChangeDto> Changes);

// ── Lifecycle Reasons ─────────────────────────────────────────────────────────

public record GetLifecycleReasonsQuery : IRequest<List<LifecycleReasonDto>>;
internal sealed class GetLifecycleReasonsHandler(IApplicationDbContext db)
    : IRequestHandler<GetLifecycleReasonsQuery, List<LifecycleReasonDto>>
{
    public Task<List<LifecycleReasonDto>> Handle(GetLifecycleReasonsQuery _, CancellationToken ct) =>
        db.LifecycleReasons.OrderBy(x => x.Name)
            .Select(x => new LifecycleReasonDto(x.Id, x.Name))
            .ToListAsync(ct);
}

// ── Lifecycle Application Types ───────────────────────────────────────────────

public record GetLifecycleApplicationTypesQuery : IRequest<List<LifecycleApplicationTypeDto>>;
internal sealed class GetLifecycleApplicationTypesHandler(IApplicationDbContext db)
    : IRequestHandler<GetLifecycleApplicationTypesQuery, List<LifecycleApplicationTypeDto>>
{
    public Task<List<LifecycleApplicationTypeDto>> Handle(GetLifecycleApplicationTypesQuery _, CancellationToken ct) =>
        db.LifecycleApplicationTypes.OrderBy(x => x.Name)
            .Select(x => new LifecycleApplicationTypeDto(x.Id, x.Name))
            .ToListAsync(ct);
}

public record GetLifecycleApplicationTypeByIdQuery(int Id) : IRequest<LifecycleApplicationTypeDetailDto?>;
internal sealed class GetLifecycleApplicationTypeByIdHandler(IApplicationDbContext db)
    : IRequestHandler<GetLifecycleApplicationTypeByIdQuery, LifecycleApplicationTypeDetailDto?>
{
    public async Task<LifecycleApplicationTypeDetailDto?> Handle(GetLifecycleApplicationTypeByIdQuery r, CancellationToken ct)
    {
        var t = await db.LifecycleApplicationTypes
            .Include(x => x.Fields)
            .Include(x => x.Reasons).ThenInclude(x => x.Reason)
            .FirstOrDefaultAsync(x => x.Id == r.Id, ct);
        if (t is null) return null;
        return new LifecycleApplicationTypeDetailDto(
            t.Id, t.Name,
            t.Fields.Select(f => new LifecycleApplicationTypeFieldDto(f.Id, f.FieldName, f.IsMandatory)).ToList(),
            t.Reasons.Select(r2 => new LifecycleApplicationTypeReasonDto(r2.Id, r2.ReasonId, r2.Reason?.Name ?? "")).ToList());
    }
}

// ── Lifecycle Applications ────────────────────────────────────────────────────

public record GetLifecycleApplicationsQuery(LifecycleApplicationStatus? Status = null) : IRequest<List<LifecycleApplicationListDto>>;
internal sealed class GetLifecycleApplicationsHandler(IApplicationDbContext db)
    : IRequestHandler<GetLifecycleApplicationsQuery, List<LifecycleApplicationListDto>>
{
    public async Task<List<LifecycleApplicationListDto>> Handle(GetLifecycleApplicationsQuery r, CancellationToken ct)
    {
        var q = db.LifecycleApplications.AsQueryable();
        if (r.Status.HasValue) q = q.Where(x => x.Status == r.Status.Value);
        return await q
            .OrderByDescending(x => x.Date)
            .Select(x => new LifecycleApplicationListDto(
                x.Id,
                x.EmployeeId,
                db.Employees.Where(e => e.Id == x.EmployeeId).Select(e => e.FullName).FirstOrDefault() ?? "",
                x.TypeId,
                db.LifecycleApplicationTypes.Where(t => t.Id == x.TypeId).Select(t => t.Name).FirstOrDefault() ?? "",
                x.ReasonId,
                db.LifecycleReasons.Where(re => re.Id == x.ReasonId).Select(re => re.Name).FirstOrDefault() ?? "",
                x.Date, x.EffectiveDate,
                x.Status.ToString()))
            .ToListAsync(ct);
    }
}

public record GetLifecycleApplicationByIdQuery(int Id) : IRequest<LifecycleApplicationDetailDto?>;
internal sealed class GetLifecycleApplicationByIdHandler(IApplicationDbContext db)
    : IRequestHandler<GetLifecycleApplicationByIdQuery, LifecycleApplicationDetailDto?>
{
    public async Task<LifecycleApplicationDetailDto?> Handle(GetLifecycleApplicationByIdQuery r, CancellationToken ct)
    {
        var app = await db.LifecycleApplications
            .Include(x => x.Changes)
            .FirstOrDefaultAsync(x => x.Id == r.Id, ct);
        if (app is null) return null;

        var empName = await db.Employees.Where(e => e.Id == app.EmployeeId).Select(e => e.FullName).FirstOrDefaultAsync(ct) ?? "";
        var typeName = await db.LifecycleApplicationTypes.Where(t => t.Id == app.TypeId).Select(t => t.Name).FirstOrDefaultAsync(ct) ?? "";
        var reasonName = await db.LifecycleReasons.Where(re => re.Id == app.ReasonId).Select(re => re.Name).FirstOrDefaultAsync(ct) ?? "";

        return new LifecycleApplicationDetailDto(
            app.Id, app.EmployeeId, empName,
            app.TypeId, typeName,
            app.ReasonId, reasonName,
            app.Date, app.EffectiveDate,
            app.Notes, app.Status.ToString(),
            app.ApprovedBy, app.ApprovedAt, app.RejectionReason,
            app.Changes.Select(c => new LifecycleApplicationChangeDto(c.Id, c.FieldName, c.OldValue, c.NewValue)).ToList());
    }
}
