using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using OrgUnitEntity = AltuVera.HRIS.Domain.Entities.Organization.OrgUnit;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.OrgUnit;

public record CreateOrgUnitCommand(
    string Name, string Abbreviation,
    int? OrgUnitLevelId, int? LocationId, int? ParentOrgUnitId,
    string? Address, string? PhoneNo, string? FaxNo, string? Email,
    bool IsActive, bool IsCompany
) : IRequest<int>;

public sealed class CreateOrgUnitCommandValidator : AbstractValidator<CreateOrgUnitCommand>
{
    public CreateOrgUnitCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Abbreviation).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrEmpty(x.Email));
    }
}

internal sealed class CreateOrgUnitCommandHandler(IApplicationDbContext db)
    : IRequestHandler<CreateOrgUnitCommand, int>
{
    public async Task<int> Handle(CreateOrgUnitCommand request, CancellationToken cancellationToken)
    {
        var unit = OrgUnitEntity.Create(
            request.Name, request.Abbreviation,
            request.OrgUnitLevelId, request.LocationId, request.ParentOrgUnitId,
            request.Address, request.PhoneNo, request.FaxNo, request.Email,
            request.IsActive, request.IsCompany);

        unit.CreatedBy = "system";
        db.OrgUnits.Add(unit);
        await db.SaveChangesAsync(cancellationToken);
        return unit.Id;
    }
}
