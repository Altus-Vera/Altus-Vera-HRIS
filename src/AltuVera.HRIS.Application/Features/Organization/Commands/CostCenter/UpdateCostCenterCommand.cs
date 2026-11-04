using AltuVera.HRIS.Domain.Exceptions;
using AltuVera.HRIS.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Features.Organization.Commands.CostCenter;

public record UpdateCostCenterCommand(int Id, string Code, string Name, string? Description, int? OrgUnitId) : IRequest;

public sealed class UpdateCostCenterCommandValidator : AbstractValidator<UpdateCostCenterCommand>
{
    public UpdateCostCenterCommandValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(20);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
    }
}

internal sealed class UpdateCostCenterCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateCostCenterCommand>
{
    public async Task Handle(UpdateCostCenterCommand request, CancellationToken cancellationToken)
    {
        var cc = await db.CostCenters.FirstOrDefaultAsync(c => c.Id == request.Id, cancellationToken)
            ?? throw new EntityNotFoundException("CostCenter", request.Id);
        cc.Update(request.Name, request.Description);
        cc.UpdatedBy = "system";
        await db.SaveChangesAsync(cancellationToken);
    }
}
