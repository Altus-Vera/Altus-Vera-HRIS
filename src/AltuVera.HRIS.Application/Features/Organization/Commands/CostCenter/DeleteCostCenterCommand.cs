using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.CostCenter;

public record DeleteCostCenterCommand(int Id) : IRequest;

internal sealed class DeleteCostCenterCommandHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteCostCenterCommand>
{
    public async Task Handle(DeleteCostCenterCommand request, CancellationToken cancellationToken)
    {
        var cc = await db.CostCenters.FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("CostCenter", request.Id);
        cc.IsDeleted = true; cc.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
    }
}
