using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Organization.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Queries;

public record GetLocationsQuery : IRequest<List<LocationDto>>;

internal sealed class GetLocationsQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetLocationsQuery, List<LocationDto>>
{
    public async Task<List<LocationDto>> Handle(GetLocationsQuery request, CancellationToken cancellationToken) =>
        await db.Locations
            .Include(l => l.Country)
            .OrderBy(l => l.Name)
            .Select(l => new LocationDto(l.Id, l.Name, l.CountryId, l.Country!.Name))
            .ToListAsync(cancellationToken);
}
