using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Employees.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Queries;

public record GetDesignationsQuery : IRequest<List<DesignationDto>>;

internal sealed class GetDesignationsQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetDesignationsQuery, List<DesignationDto>>
{
    public async Task<List<DesignationDto>> Handle(GetDesignationsQuery request, CancellationToken cancellationToken)
    {
        return await db.Designations
            .OrderBy(d => d.Title)
            .Select(d => new DesignationDto(
                d.Id, d.Title, d.Code, d.Description, d.OrgUnitId,
                db.OrgUnits.Where(o => o.Id == d.OrgUnitId).Select(o => o.Name).FirstOrDefault()))
            .ToListAsync(cancellationToken);
    }
}
