using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.OrgUnit;

public record DeleteOrgUnitCommand(int Id) : IRequest;

internal sealed class DeleteOrgUnitCommandHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteOrgUnitCommand>
{
    public async Task Handle(DeleteOrgUnitCommand request, CancellationToken cancellationToken)
    {
        var unit = await db.OrgUnits.FirstOrDefaultAsync(o => o.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("OrgUnit", request.Id);

        unit.IsDeleted = true;
        unit.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
    }
}
