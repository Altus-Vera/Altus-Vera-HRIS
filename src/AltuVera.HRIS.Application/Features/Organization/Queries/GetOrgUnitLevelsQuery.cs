using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Organization.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Queries;

public record GetOrgUnitLevelsQuery : IRequest<List<OrgUnitLevelDto>>;

internal sealed class GetOrgUnitLevelsQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetOrgUnitLevelsQuery, List<OrgUnitLevelDto>>
{
    public async Task<List<OrgUnitLevelDto>> Handle(GetOrgUnitLevelsQuery request, CancellationToken cancellationToken) =>
        await db.OrgUnitLevels
            .OrderBy(l => l.LevelId)
            .Select(l => new OrgUnitLevelDto(l.Id, l.Name, l.LevelId))
            .ToListAsync(cancellationToken);
}
