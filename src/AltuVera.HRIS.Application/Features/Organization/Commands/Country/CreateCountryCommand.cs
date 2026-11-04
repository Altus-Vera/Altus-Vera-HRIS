using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using CountryEntity = AltuVera.HRIS.Domain.Entities.Organization.Country;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.Country;

public record CreateCountryCommand(string Name) : IRequest<int>;

public sealed class CreateCountryCommandValidator : AbstractValidator<CreateCountryCommand>
{
    public CreateCountryCommandValidator() => RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
}

internal sealed class CreateCountryCommandHandler(IApplicationDbContext db)
    : IRequestHandler<CreateCountryCommand, int>
{
    public async Task<int> Handle(CreateCountryCommand request, CancellationToken cancellationToken)
    {
        var country = CountryEntity.Create(request.Name);
        country.CreatedBy = "system";
        db.Countries.Add(country);
        await db.SaveChangesAsync(cancellationToken);
        return country.Id;
    }
}
