using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.Country;

public record UpdateCountryCommand(int Id, string Name) : IRequest;

public sealed class UpdateCountryCommandValidator : AbstractValidator<UpdateCountryCommand>
{
    public UpdateCountryCommandValidator() => RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
}

internal sealed class UpdateCountryCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateCountryCommand>
{
    public async Task Handle(UpdateCountryCommand request, CancellationToken cancellationToken)
    {
        var country = await db.Countries.FirstOrDefaultAsync(c => c.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("Country", request.Id);
        country.Update(request.Name);
        country.UpdatedBy = "system";
        await db.SaveChangesAsync(cancellationToken);
    }
}
