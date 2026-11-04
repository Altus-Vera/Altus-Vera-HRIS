using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using LocationEntity = AltuVera.HRIS.Domain.Entities.Organization.Location;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.Location;

public record CreateLocationCommand(string Name, int CountryId) : IRequest<int>;

public sealed class CreateLocationCommandValidator : AbstractValidator<CreateLocationCommand>
{
    public CreateLocationCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.CountryId).GreaterThan(0);
    }
}

internal sealed class CreateLocationCommandHandler(IApplicationDbContext db)
    : IRequestHandler<CreateLocationCommand, int>
{
    public async Task<int> Handle(CreateLocationCommand request, CancellationToken cancellationToken)
    {
        var loc = LocationEntity.Create(request.Name, request.CountryId);
        loc.CreatedBy = "system";
        db.Locations.Add(loc);
        await db.SaveChangesAsync(cancellationToken);
        return loc.Id;
    }
}
