using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Employees.DTOs;
using AltuVera.HRIS.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Queries;

public record GetEmployeesQuery(
    string? Search = null,
    int? DepartmentId = null,
    int? SubDepartmentId = null,
    int? OrgUnitId = null,
    int? DesignationId = null,
    bool? IsActive = null
) : IRequest<List<EmployeeListDto>>;

internal sealed class GetEmployeesQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetEmployeesQuery, List<EmployeeListDto>>
{
    public async Task<List<EmployeeListDto>> Handle(
        GetEmployeesQuery request, CancellationToken cancellationToken)
    {
        var query = db.Employees.AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.ToLower();
            query = query.Where(e =>
                e.FullName.ToLower().Contains(s) ||
                e.NameWithInitials.ToLower().Contains(s) ||
                e.StaffNo.ToString().Contains(s) ||
                (e.EPFNo != null && e.EPFNo.ToLower().Contains(s)) ||
                e.WorkEmail.ToLower().Contains(s));
        }

        if (request.DepartmentId.HasValue)
            query = query.Where(e => e.DepartmentId == request.DepartmentId.Value);

        if (request.SubDepartmentId.HasValue)
            query = query.Where(e => e.SubDepartmentId == request.SubDepartmentId.Value);

        if (request.OrgUnitId.HasValue)
            query = query.Where(e => e.OrgUnitId == request.OrgUnitId.Value);

        if (request.DesignationId.HasValue)
            query = query.Where(e => e.DesignationId == request.DesignationId.Value);

        if (request.IsActive.HasValue)
            query = query.Where(e => e.IsActive == request.IsActive.Value);

        return await query
            .OrderBy(e => e.StaffNo)
            .Select(e => new EmployeeListDto(
                e.Id,
                e.StaffNo,
                e.EPFNo,
                e.NameWithInitials,
                e.FullName,
                db.Designations.Where(d => d.Id == e.DesignationId).Select(d => d.Title).FirstOrDefault(),
                db.OrgUnits.Where(o => o.Id == e.OrgUnitId).Select(o => o.Name).FirstOrDefault(),
                db.Departments.Where(d => d.Id == e.DepartmentId).Select(d => d.Name).FirstOrDefault(),
                e.IsActive
            ))
            .ToListAsync(cancellationToken);
    }
}
