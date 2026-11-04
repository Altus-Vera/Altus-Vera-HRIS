using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Organization.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Queries;

public record GetOrgUnitsQuery : IRequest<List<OrgUnitDto>>;

internal sealed class GetOrgUnitsQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetOrgUnitsQuery, List<OrgUnitDto>>
{
    public async Task<List<OrgUnitDto>> Handle(GetOrgUnitsQuery request, CancellationToken cancellationToken)
    {
        var units = await db.OrgUnits
            .Include(o => o.Level)
            .Include(o => o.Location)
            .Include(o => o.Parent)
            .OrderBy(o => o.Level!.LevelId).ThenBy(o => o.Name)
            .ToListAsync(cancellationToken);

        string BuildPath(int id)
        {
            var parts = new List<string>();
            var current = units.FirstOrDefault(u => u.Id == id);
            while (current != null)
            {
                parts.Insert(0, current.Name);
                current = current.ParentOrgUnitId.HasValue
                    ? units.FirstOrDefault(u => u.Id == current.ParentOrgUnitId.Value)
                    : null;
            }
            return string.Join(" > ", parts);
        }

        return units.Select(o => new OrgUnitDto(
            o.Id, o.Name, o.Abbreviation,
            o.OrgUnitLevelId, o.Level?.Name,
            o.LocationId, o.Location?.Name,
            o.ParentOrgUnitId, o.Parent?.Name,
            o.Address, o.PhoneNo, o.FaxNo, o.Email,
            o.IsActive, o.IsCompany,
            BuildPath(o.Id)
        )).ToList();
    }
}
