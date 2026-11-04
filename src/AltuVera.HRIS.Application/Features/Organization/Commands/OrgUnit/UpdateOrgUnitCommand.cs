using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.OrgUnit;

public record UpdateOrgUnitCommand(
    int Id,
    string Name, string Abbreviation,
    int? OrgUnitLevelId, int? LocationId, int? ParentOrgUnitId,
    string? Address, string? PhoneNo, string? FaxNo, string? Email,
    bool IsActive, bool IsCompany
) : IRequest;

public sealed class UpdateOrgUnitCommandValidator : AbstractValidator<UpdateOrgUnitCommand>
{
    public UpdateOrgUnitCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Abbreviation).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrEmpty(x.Email));
    }
}

internal sealed class UpdateOrgUnitCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateOrgUnitCommand>
{
    public async Task Handle(UpdateOrgUnitCommand request, CancellationToken cancellationToken)
    {
        var unit = await db.OrgUnits.FirstOrDefaultAsync(o => o.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("OrgUnit", request.Id);

        unit.Update(
            request.Name, request.Abbreviation,
            request.OrgUnitLevelId, request.LocationId, request.ParentOrgUnitId,
            request.Address, request.PhoneNo, request.FaxNo, request.Email,
            request.IsActive, request.IsCompany);

        unit.UpdatedBy = "system";
        await db.SaveChangesAsync(cancellationToken);
    }
}
