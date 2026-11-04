using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Commands;

public record DeleteEmployeeCommand(int Id) : IRequest;

internal sealed class DeleteEmployeeCommandHandler(IApplicationDbContext db)
    : IRequestHandler<DeleteEmployeeCommand>
{
    public async Task Handle(DeleteEmployeeCommand request, CancellationToken cancellationToken)
    {
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException(nameof(Employee), request.Id);

        employee.IsDeleted = true;
        await db.SaveChangesAsync(cancellationToken);
    }
}
