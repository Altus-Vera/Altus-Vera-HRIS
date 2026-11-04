using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.OrgUnitLevel;

public record UpdateOrgUnitLevelCommand(int Id, string Name, int LevelId) : IRequest;

public sealed class UpdateOrgUnitLevelCommandValidator : AbstractValidator<UpdateOrgUnitLevelCommand>
{
    public UpdateOrgUnitLevelCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LevelId).GreaterThan(0);
    }
}

internal sealed class UpdateOrgUnitLevelCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateOrgUnitLevelCommand>
{
    public async Task Handle(UpdateOrgUnitLevelCommand request, CancellationToken cancellationToken)
    {
        var level = await db.OrgUnitLevels.FirstOrDefaultAsync(l => l.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("OrgUnitLevel", request.Id);
        level.Update(request.Name, request.LevelId);
        level.UpdatedBy = "system";
        await db.SaveChangesAsync(cancellationToken);
    }
}
