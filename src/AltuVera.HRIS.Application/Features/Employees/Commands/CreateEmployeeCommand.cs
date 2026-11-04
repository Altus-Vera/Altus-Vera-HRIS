using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Enums;
using FluentValidation;
using MediatR;

namespace AltuVera.HRIS.Application.Features.Employees.Commands;

public record CreateEmployeeCommand(
    int StaffNo,
    string FullName,
    string NameWithInitials,
    CallingTitle CallingTitle,
    string CallingName,
    DateOnly DateOfBirth,
    Gender Gender,
    string WorkEmail,
    DateOnly JoinedDate,
    int OrgUnitId,
    EmploymentBasis Basis
) : IRequest<int>;

public sealed class CreateEmployeeCommandValidator : AbstractValidator<CreateEmployeeCommand>
{
    public CreateEmployeeCommandValidator()
    {
        RuleFor(x => x.StaffNo).GreaterThan(0);
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameWithInitials).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CallingName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.WorkEmail).NotEmpty().EmailAddress().MaximumLength(200);
        RuleFor(x => x.DateOfBirth).LessThan(DateOnly.FromDateTime(DateTime.Today));
        RuleFor(x => x.JoinedDate).LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.Today));
        RuleFor(x => x.OrgUnitId).GreaterThan(0);
    }
}

internal sealed class CreateEmployeeCommandHandler(IApplicationDbContext db)
    : IRequestHandler<CreateEmployeeCommand, int>
{
    public async Task<int> Handle(CreateEmployeeCommand request, CancellationToken cancellationToken)
    {
        var employee = Employee.Create(
            request.StaffNo, request.FullName, request.NameWithInitials, request.CallingTitle,
            request.CallingName, request.DateOfBirth, request.Gender, request.WorkEmail,
            request.JoinedDate, request.OrgUnitId, request.Basis);

        db.Employees.Add(employee);
        await db.SaveChangesAsync(cancellationToken);
        return employee.Id;
    }
}
