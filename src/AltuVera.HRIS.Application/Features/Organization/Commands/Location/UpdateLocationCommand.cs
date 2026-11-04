using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.Location;

public record UpdateLocationCommand(int Id, string Name, int CountryId) : IRequest;

public sealed class UpdateLocationCommandValidator : AbstractValidator<UpdateLocationCommand>
{
    public UpdateLocationCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.CountryId).GreaterThan(0);
    }
}

internal sealed class UpdateLocationCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateLocationCommand>
{
    public async Task Handle(UpdateLocationCommand request, CancellationToken cancellationToken)
    {
        var loc = await db.Locations.FirstOrDefaultAsync(l => l.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("Location", request.Id);
        loc.Update(request.Name, request.CountryId);
        loc.UpdatedBy = "system";
        await db.SaveChangesAsync(cancellationToken);
    }
}
