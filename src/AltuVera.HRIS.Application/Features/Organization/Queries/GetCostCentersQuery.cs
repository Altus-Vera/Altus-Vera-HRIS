using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Organization.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Queries;

public record GetCostCentersQuery : IRequest<List<CostCenterDto>>;

internal sealed class GetCostCentersQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetCostCentersQuery, List<CostCenterDto>>
{
    public async Task<List<CostCenterDto>> Handle(GetCostCentersQuery request, CancellationToken cancellationToken) =>
        await db.CostCenters
            .Include(c => c.OrgUnit)
            .OrderBy(c => c.Name)
            .Select(c => new CostCenterDto(c.Id, c.Code, c.Name, c.Description, c.OrgUnitId, c.OrgUnit != null ? c.OrgUnit.Name : null))
            .ToListAsync(cancellationToken);
}
