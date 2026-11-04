using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Commands;

public record DeleteDesignationCommand(int Id) : IRequest;

internal sealed class DeleteDesignationCommandHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteDesignationCommand>
{
    public async Task Handle(DeleteDesignationCommand request, CancellationToken cancellationToken)
    {
        var d = await db.Designations.FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException(nameof(Designation), request.Id);
        d.IsDeleted = true;
        await db.SaveChangesAsync(cancellationToken);
    }
}
