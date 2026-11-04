using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Enums;
using AltuVera.HRIS.Domain.Exceptions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Employees.Commands;

public record UpdateEmployeeCommand(
    int Id,
    string? EPFNo,
    bool IsActive,
    string FullName,
    string NameWithInitials,
    CallingTitle CallingTitle,
    string CallingName,
    string? MaidenName,
    string? OtherName,
    DateOnly DateOfBirth,
    Gender Gender,
    string? NICNo,
    DateOnly? NICIssuedDate,
    BloodGroup? BloodGroup,
    int? NationalityId,
    string? Race,
    string? Religion,
    MaritalStatus MaritalStatus,
    DateOnly? MarriedDate,
    string? LivingAddress,
    string? PermanentAddress,
    string? MobilePhone,
    string? HomePhone,
    string? OfficePhone,
    string? OfficeExtNo,
    string WorkEmail,
    string? PersonalEmail,
    string? PassportNo,
    DateOnly? PassportIssuedDate,
    DateOnly? PassportExpiryDate,
    string? DrivingLicenseNo,
    DateOnly? DrivingLicenseIssuedDate,
    DateOnly? DrivingLicenseExpiryDate,
    string? TINNo,
    DateOnly? TINIssuedDate,
    DateOnly JoinedDate,
    int? GradeId,
    int? DesignationId,
    EmploymentBasis Basis,
    DateOnly? PermanentDate,
    DateOnly? ContractExpDate,
    ProbationStatus ProbationStatus,
    DateOnly? ProbationExpDate,
    DateOnly? ProbationConfirmedDate,
    int OrgUnitId,
    string? Category,
    StaffCategory StaffCategory,
    int? DepartmentId,
    int? SubDepartmentId,
    int? SupervisorId,
    int? CostCenterId,
    EmployeeShiftType ShiftType,
    int? ShiftScheduleId,
    PunchMode PunchMode,
    bool IsResigned,
    DateOnly? ResignedDate,
    EmploymentStatus Status,
    int? SalaryGradeId,
    SalaryMethod SalaryMethod,
    PaymentMethod PaymentMethod,
    bool PayOT,
    bool PayEarlyOT,
    bool HolidayOT,
    OTMethod OTMethod,
    bool CustomOTRate,
    decimal? OTRate1,
    decimal? OTRate2,
    decimal? OTRate3,
    bool DeductLate,
    bool DeductNoPay,
    bool FlexiHours,
    bool PayAsDailyWage,
    decimal? DailyWage,
    int? PayGroupId,
    decimal BasicSalary,
    int? TaxTableId,
    int? MemberStatusDescriptionId,
    int? OccupationalGradeDescriptionId,
    bool EPF,
    bool ETF,
    bool Payee,
    string? CardNo,
    bool AllowWebAccess,
    string? Username
) : IRequest;

public sealed class UpdateEmployeeCommandValidator : AbstractValidator<UpdateEmployeeCommand>
{
    public UpdateEmployeeCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameWithInitials).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CallingName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.WorkEmail).NotEmpty().EmailAddress().MaximumLength(200);
        RuleFor(x => x.OrgUnitId).GreaterThan(0);
    }
}

internal sealed class UpdateEmployeeCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateEmployeeCommand>
{
    public async Task Handle(UpdateEmployeeCommand request, CancellationToken cancellationToken)
    {
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException(nameof(Employee), request.Id);

        employee.Update(
            request.EPFNo, request.IsActive,
            request.FullName, request.NameWithInitials, request.CallingTitle, request.CallingName,
            request.MaidenName, request.OtherName,
            request.DateOfBirth, request.Gender, request.NICNo, request.NICIssuedDate,
            request.BloodGroup, request.NationalityId, request.Race, request.Religion,
            request.MaritalStatus, request.MarriedDate,
            request.LivingAddress, request.PermanentAddress,
            request.MobilePhone, request.HomePhone, request.OfficePhone, request.OfficeExtNo,
            request.WorkEmail, request.PersonalEmail,
            request.PassportNo, request.PassportIssuedDate, request.PassportExpiryDate,
            request.DrivingLicenseNo, request.DrivingLicenseIssuedDate, request.DrivingLicenseExpiryDate,
            request.TINNo, request.TINIssuedDate,
            request.JoinedDate, request.GradeId, request.DesignationId,
            request.Basis, request.PermanentDate, request.ContractExpDate,
            request.ProbationStatus, request.ProbationExpDate, request.ProbationConfirmedDate,
            request.OrgUnitId, request.Category, request.StaffCategory,
            request.DepartmentId, request.SubDepartmentId, request.SupervisorId, request.CostCenterId,
            request.ShiftType, request.ShiftScheduleId, request.PunchMode,
            request.IsResigned, request.ResignedDate, request.Status,
            request.SalaryGradeId, request.SalaryMethod, request.PaymentMethod,
            request.PayOT, request.PayEarlyOT, request.HolidayOT, request.OTMethod,
            request.CustomOTRate, request.OTRate1, request.OTRate2, request.OTRate3,
            request.DeductLate, request.DeductNoPay, request.FlexiHours, request.PayAsDailyWage,
            request.DailyWage, request.PayGroupId, request.BasicSalary,
            request.TaxTableId, request.MemberStatusDescriptionId, request.OccupationalGradeDescriptionId,
            request.EPF, request.ETF, request.Payee,
            request.CardNo, request.AllowWebAccess, request.Username);

        await db.SaveChangesAsync(cancellationToken);
    }
}
