using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Exceptions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Commands;

public record UpdateDesignationCommand(int Id, string Title, string? Description) : IRequest;

public sealed class UpdateDesignationCommandValidator : AbstractValidator<UpdateDesignationCommand>
{
    public UpdateDesignationCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
    }
}

internal sealed class UpdateDesignationCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateDesignationCommand>
{
    public async Task Handle(UpdateDesignationCommand request, CancellationToken cancellationToken)
    {
        var d = await db.Designations.FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException(nameof(Designation), request.Id);
        d.Update(request.Title, request.Description);
        await db.SaveChangesAsync(cancellationToken);
    }
}
