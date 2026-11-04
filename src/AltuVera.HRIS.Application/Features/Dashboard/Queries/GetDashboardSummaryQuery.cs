using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Dashboard.DTOs;
using AltuVera.HRIS.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Dashboard.Queries;

public record GetDashboardSummaryQuery : IRequest<DashboardSummaryDto>;

internal sealed class GetDashboardSummaryQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetDashboardSummaryQuery, DashboardSummaryDto>
{
    public async Task<DashboardSummaryDto> Handle(
        GetDashboardSummaryQuery request, CancellationToken cancellationToken)
    {
        var employees = await db.Employees
            .AsNoTracking()
            .Select(e => new
            {
                e.Status,
                e.Gender,
                e.OrgUnitId,
                e.JoinedDate,
                e.DesignationId
            })
            .ToListAsync(cancellationToken);

        var orgUnits = await db.OrgUnits
            .AsNoTracking()
            .Select(o => new { o.Id, o.Name })
            .ToListAsync(cancellationToken);

        var orgUnitMap = orgUnits.ToDictionary(o => o.Id, o => o.Name);

        var totalEmployees    = employees.Count;
        var activeEmployees   = employees.Count(e => e.Status == EmploymentStatus.Active);
        var onProbation       = employees.Count(e => e.Status == EmploymentStatus.Probation);
        var resigned          = employees.Count(e => e.Status == EmploymentStatus.Resigned);

        var thisMonth = DateOnly.FromDateTime(DateTime.Today);
        var newThisMonth = employees.Count(e =>
            e.JoinedDate.Year == thisMonth.Year && e.JoinedDate.Month == thisMonth.Month);

        var genderBreakdown = employees
            .GroupBy(e => e.Gender)
            .Select(g => new GenderCountDto(g.Key.ToString(), g.Count()))
            .ToList();

        var deptEmployeeCount = employees
            .GroupBy(e => e.OrgUnitId)
            .Select(g => new DeptEmployeeCountDto(
                orgUnitMap.GetValueOrDefault(g.Key, "Unknown"),
                g.Count(),
                g.Count(e => e.Gender == Gender.Male),
                g.Count(e => e.Gender == Gender.Female)
            ))
            .OrderByDescending(d => d.Total)
            .ToList();

        var recentJoiners = await db.Employees
            .AsNoTracking()
            .Where(e => e.JoinedDate >= DateOnly.FromDateTime(DateTime.Today.AddDays(-30)))
            .OrderByDescending(e => e.JoinedDate)
            .Take(5)
            .Select(e => new RecentEmployeeDto(
                e.Id, e.FullName, e.CallingName, e.WorkEmail,
                e.JoinedDate, e.OrgUnitId.ToString()))
            .ToListAsync(cancellationToken);

        return new DashboardSummaryDto(
            totalEmployees,
            activeEmployees,
            onProbation,
            resigned,
            newThisMonth,
            genderBreakdown,
            deptEmployeeCount,
            recentJoiners
        );
    }
}
