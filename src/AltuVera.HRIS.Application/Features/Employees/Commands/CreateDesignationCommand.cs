using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Entities.Employees;
using FluentValidation;
using MediatR;

namespace AltuVera.HRIS.Application.Features.Employees.Commands;

public record CreateDesignationCommand(string Title, string Code, int OrgUnitId, string? Description) : IRequest<int>;

public sealed class CreateDesignationCommandValidator : AbstractValidator<CreateDesignationCommand>
{
    public CreateDesignationCommandValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(20);
        RuleFor(x => x.OrgUnitId).GreaterThan(0);
    }
}

internal sealed class CreateDesignationCommandHandler(IApplicationDbContext db)
    : IRequestHandler<CreateDesignationCommand, int>
{
    public async Task<int> Handle(CreateDesignationCommand request, CancellationToken cancellationToken)
    {
        var d = Designation.Create(request.Title, request.Code, request.OrgUnitId, request.Description);
        db.Designations.Add(d);
        await db.SaveChangesAsync(cancellationToken);
        return d.Id;
    }
}
