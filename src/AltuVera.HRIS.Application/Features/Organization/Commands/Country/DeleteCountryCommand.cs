using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.Country;

public record DeleteCountryCommand(int Id) : IRequest;

internal sealed class DeleteCountryCommandHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteCountryCommand>
{
    public async Task Handle(DeleteCountryCommand request, CancellationToken cancellationToken)
    {
        var c = await db.Countries.FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("Country", request.Id);
        c.IsDeleted = true; c.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
    }
}
