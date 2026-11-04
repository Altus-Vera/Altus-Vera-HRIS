using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Organization.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Queries;

public record GetCountriesQuery : IRequest<List<CountryDto>>;

internal sealed class GetCountriesQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetCountriesQuery, List<CountryDto>>
{
    public async Task<List<CountryDto>> Handle(GetCountriesQuery request, CancellationToken cancellationToken) =>
        await db.Countries
            .OrderBy(c => c.Name)
            .Select(c => new CountryDto(c.Id, c.Name))
            .ToListAsync(cancellationToken);
}
