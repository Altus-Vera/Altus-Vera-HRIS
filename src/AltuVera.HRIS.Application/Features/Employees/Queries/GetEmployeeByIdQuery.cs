using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Employees.DTOs;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Queries;

public record GetEmployeeByIdQuery(int Id) : IRequest<EmployeeDto>;

internal sealed class GetEmployeeByIdQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetEmployeeByIdQuery, EmployeeDto>
{
    public async Task<EmployeeDto> Handle(GetEmployeeByIdQuery request, CancellationToken cancellationToken)
    {
        var e = await db.Employees.FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException(nameof(Employee), request.Id);

        var nationalityName = e.NationalityId.HasValue
            ? await db.Nationalities.Where(n => n.Id == e.NationalityId).Select(n => n.Name).FirstOrDefaultAsync(cancellationToken)
            : null;
        var gradeCode = e.GradeId.HasValue
            ? await db.Grades.Where(g => g.Id == e.GradeId).Select(g => g.Name).FirstOrDefaultAsync(cancellationToken)
            : null;
        var designationTitle = e.DesignationId.HasValue
            ? await db.Designations.Where(d => d.Id == e.DesignationId).Select(d => d.Title).FirstOrDefaultAsync(cancellationToken)
            : null;
        var orgUnitName = await db.OrgUnits.Where(o => o.Id == e.OrgUnitId).Select(o => o.Name).FirstOrDefaultAsync(cancellationToken);
        var departmentName = e.DepartmentId.HasValue
            ? await db.Departments.Where(d => d.Id == e.DepartmentId).Select(d => d.Name).FirstOrDefaultAsync(cancellationToken)
            : null;
        var supervisorName = e.SupervisorId.HasValue
            ? await db.Employees.Where(x => x.Id == e.SupervisorId).Select(x => x.FullName).FirstOrDefaultAsync(cancellationToken)
            : null;
        var costCenterName = e.CostCenterId.HasValue
            ? await db.CostCenters.Where(c => c.Id == e.CostCenterId).Select(c => c.Name).FirstOrDefaultAsync(cancellationToken)
            : null;
        var taxTableName = e.TaxTableId.HasValue
            ? await db.TaxTables.Where(t => t.Id == e.TaxTableId).Select(t => t.Name).FirstOrDefaultAsync(cancellationToken)
            : null;
        var memberStatusName = e.MemberStatusDescriptionId.HasValue
            ? await db.MemberStatusDescriptions.Where(m => m.Id == e.MemberStatusDescriptionId).Select(m => m.Name).FirstOrDefaultAsync(cancellationToken)
            : null;
        var occupationalGradeName = e.OccupationalGradeDescriptionId.HasValue
            ? await db.OccupationalGradeDescriptions.Where(o => o.Id == e.OccupationalGradeDescriptionId).Select(o => o.Name).FirstOrDefaultAsync(cancellationToken)
            : null;

        return new EmployeeDto(
            e.Id, e.StaffNo, e.EPFNo, e.IsActive,
            e.FullName, e.NameWithInitials, e.CallingTitle, e.CallingName, e.MaidenName, e.OtherName, e.ProfilePhotoPath,
            e.DateOfBirth, e.Gender, e.NICNo, e.NICIssuedDate, e.BloodGroup, e.NationalityId, nationalityName,
            e.Race, e.Religion, e.MaritalStatus, e.MarriedDate, e.LivingAddress, e.PermanentAddress,
            e.MobilePhone, e.HomePhone, e.OfficePhone, e.OfficeExtNo, e.WorkEmail, e.PersonalEmail,
            e.PassportNo, e.PassportIssuedDate, e.PassportExpiryDate,
            e.DrivingLicenseNo, e.DrivingLicenseIssuedDate, e.DrivingLicenseExpiryDate,
            e.TINNo, e.TINIssuedDate,
            e.JoinedDate, e.GradeId, gradeCode, e.DesignationId, designationTitle,
            e.Basis, e.PermanentDate, e.ContractExpDate,
            e.ProbationStatus, e.ProbationExpDate, e.ProbationConfirmedDate,
            e.OrgUnitId, orgUnitName, e.Category, e.StaffCategory,
            e.DepartmentId, departmentName, e.SubDepartmentId,
            e.SupervisorId, supervisorName, e.CostCenterId, costCenterName,
            e.ShiftType, e.ShiftScheduleId, e.PunchMode,
            e.IsResigned, e.ResignedDate, e.Status,
            e.SalaryGradeId, e.SalaryMethod, e.PaymentMethod,
            e.PayOT, e.PayEarlyOT, e.HolidayOT, e.OTMethod,
            e.CustomOTRate, e.OTRate1, e.OTRate2, e.OTRate3,
            e.DeductLate, e.DeductNoPay, e.FlexiHours, e.PayAsDailyWage,
            e.DailyWage, e.PayGroupId, e.BasicSalary,
            e.TaxTableId, taxTableName, e.MemberStatusDescriptionId, memberStatusName,
            e.OccupationalGradeDescriptionId, occupationalGradeName,
            e.EPF, e.ETF, e.Payee,
            e.CardNo, e.AllowWebAccess, e.Username);
    }
}
