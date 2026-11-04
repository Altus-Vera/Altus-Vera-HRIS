using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Organization.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Queries;

public record GetOrgUnitTreeQuery : IRequest<List<OrgUnitTreeDto>>;

internal sealed class GetOrgUnitTreeQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetOrgUnitTreeQuery, List<OrgUnitTreeDto>>
{
    public async Task<List<OrgUnitTreeDto>> Handle(GetOrgUnitTreeQuery request, CancellationToken cancellationToken)
    {
        var all = await db.OrgUnits
            .Include(o => o.Level)
            .OrderBy(o => o.Level!.LevelId).ThenBy(o => o.Name)
            .ToListAsync(cancellationToken);

        List<OrgUnitTreeDto> BuildChildren(int? parentId) =>
            all.Where(o => o.ParentOrgUnitId == parentId)
               .Select(o => new OrgUnitTreeDto(
                   o.Id, o.Name, o.Abbreviation, o.Level?.Name, o.IsActive,
                   BuildChildren(o.Id)
               )).ToList();

        return BuildChildren(null);
    }
}
