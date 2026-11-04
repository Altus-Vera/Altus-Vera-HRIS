using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using OrgUnitLevelEntity = AltuVera.HRIS.Domain.Entities.Organization.OrgUnitLevel;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.OrgUnitLevel;

public record CreateOrgUnitLevelCommand(string Name, int LevelId) : IRequest<int>;

public sealed class CreateOrgUnitLevelCommandValidator : AbstractValidator<CreateOrgUnitLevelCommand>
{
    public CreateOrgUnitLevelCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LevelId).GreaterThan(0);
    }
}

internal sealed class CreateOrgUnitLevelCommandHandler(IApplicationDbContext db)
    : IRequestHandler<CreateOrgUnitLevelCommand, int>
{
    public async Task<int> Handle(CreateOrgUnitLevelCommand request, CancellationToken cancellationToken)
    {
        var level = OrgUnitLevelEntity.Create(request.Name, request.LevelId);
        level.CreatedBy = "system";
        db.OrgUnitLevels.Add(level);
        await db.SaveChangesAsync(cancellationToken);
        return level.Id;
    }
}
