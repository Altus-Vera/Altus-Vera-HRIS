using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using CostCenterEntity = AltuVera.HRIS.Domain.Entities.Organization.CostCenter;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.CostCenter;

public record CreateCostCenterCommand(string Code, string Name, string? Description, int? OrgUnitId) : IRequest<int>;

public sealed class CreateCostCenterCommandValidator : AbstractValidator<CreateCostCenterCommand>
{
    public CreateCostCenterCommandValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(20);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
    }
}

internal sealed class CreateCostCenterCommandHandler(IApplicationDbContext db)
    : IRequestHandler<CreateCostCenterCommand, int>
{
    public async Task<int> Handle(CreateCostCenterCommand request, CancellationToken cancellationToken)
    {
        var cc = CostCenterEntity.Create(request.Code, request.Name, request.OrgUnitId, request.Description);
        cc.CreatedBy = "system";
        db.CostCenters.Add(cc);
        await db.SaveChangesAsync(cancellationToken);
        return cc.Id;
    }
}
