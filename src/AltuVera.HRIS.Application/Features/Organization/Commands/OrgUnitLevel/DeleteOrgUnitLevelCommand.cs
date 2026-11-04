using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.OrgUnitLevel;

public record DeleteOrgUnitLevelCommand(int Id) : IRequest;

internal sealed class DeleteOrgUnitLevelCommandHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteOrgUnitLevelCommand>
{
    public async Task Handle(DeleteOrgUnitLevelCommand request, CancellationToken cancellationToken)
    {
        var l = await db.OrgUnitLevels.FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("OrgUnitLevel", request.Id);
        l.IsDeleted = true; l.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
    }
}
