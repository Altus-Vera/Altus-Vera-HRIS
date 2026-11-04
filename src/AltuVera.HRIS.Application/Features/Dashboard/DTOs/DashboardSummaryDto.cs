namespace AltuVera.HRIS.Application.Features.Dashboard.DTOs;

public record DashboardSummaryDto(
    int TotalEmployees,
    int ActiveEmployees,
    int OnProbation,
    int Resigned,
    int NewThisMonth,
    IReadOnlyList<GenderCountDto> GenderBreakdown,
    IReadOnlyList<DeptEmployeeCountDto> DepartmentBreakdown,
    IReadOnlyList<RecentEmployeeDto> RecentJoiners
);

public record GenderCountDto(string Gender, int Count);

public record DeptEmployeeCountDto(string Department, int Total, int Male, int Female);

public record RecentEmployeeDto(
    int Id,
    string FullName,
    string Salutation,
    string WorkEmail,
    DateOnly JoinedDate,
    string Department
);
