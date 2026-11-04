using AltuVera.HRIS.Application.Features.Lifecycle;
using AltuVera.HRIS.Domain.Entities.Lifecycle;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AltuVera.HRIS.API.Controllers.v1;

[Authorize]
[ApiController]
[Route("api/v1/lifecycle")]
public class LifecycleController(IMediator mediator) : ControllerBase
{
    // ── Lifecycle Reasons ─────────────────────────────────────────────────────

    [HttpGet("reasons")]
    public Task<List<LifecycleReasonDto>> GetReasons(CancellationToken ct) =>
        mediator.Send(new GetLifecycleReasonsQuery(), ct);

    [HttpPost("reasons")]
    public async Task<IActionResult> CreateReason([FromBody] NameOnlyBody body, CancellationToken ct) =>
        Ok(await mediator.Send(new CreateLifecycleReasonCommand(body.Name), ct));

    [HttpPut("reasons/{id:int}")]
    public async Task<IActionResult> UpdateReason(int id, [FromBody] NameOnlyBody body, CancellationToken ct)
    { await mediator.Send(new UpdateLifecycleReasonCommand(id, body.Name), ct); return NoContent(); }

    [HttpDelete("reasons/{id:int}")]
    public async Task<IActionResult> DeleteReason(int id, CancellationToken ct)
    { await mediator.Send(new DeleteLifecycleReasonCommand(id), ct); return NoContent(); }

    // ── Lifecycle Application Types ───────────────────────────────────────────

    [HttpGet("application-types")]
    public Task<List<LifecycleApplicationTypeDto>> GetApplicationTypes(CancellationToken ct) =>
        mediator.Send(new GetLifecycleApplicationTypesQuery(), ct);

    [HttpGet("application-types/{id:int}")]
    public async Task<IActionResult> GetApplicationTypeById(int id, CancellationToken ct)
    {
        var result = await mediator.Send(new GetLifecycleApplicationTypeByIdQuery(id), ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost("application-types")]
    public async Task<IActionResult> CreateApplicationType([FromBody] NameOnlyBody body, CancellationToken ct) =>
        Ok(await mediator.Send(new CreateLifecycleApplicationTypeCommand(body.Name), ct));

    [HttpPut("application-types/{id:int}")]
    public async Task<IActionResult> UpdateApplicationType(int id, [FromBody] NameOnlyBody body, CancellationToken ct)
    { await mediator.Send(new UpdateLifecycleApplicationTypeCommand(id, body.Name), ct); return NoContent(); }

    [HttpDelete("application-types/{id:int}")]
    public async Task<IActionResult> DeleteApplicationType(int id, CancellationToken ct)
    { await mediator.Send(new DeleteLifecycleApplicationTypeCommand(id), ct); return NoContent(); }

    // ── Application Type Fields ───────────────────────────────────────────────

    [HttpPost("application-types/{typeId:int}/fields")]
    public async Task<IActionResult> AddTypeField(int typeId, [FromBody] TypeFieldBody body, CancellationToken ct) =>
        Ok(await mediator.Send(new AddLifecycleTypeFieldCommand(typeId, body.FieldName, body.IsMandatory), ct));

    [HttpPut("application-types/{typeId:int}/fields/{id:int}")]
    public async Task<IActionResult> UpdateTypeField(int typeId, int id, [FromBody] TypeFieldBody body, CancellationToken ct)
    { await mediator.Send(new UpdateLifecycleTypeFieldCommand(id, body.FieldName, body.IsMandatory), ct); return NoContent(); }

    [HttpDelete("application-types/{typeId:int}/fields/{id:int}")]
    public async Task<IActionResult> DeleteTypeField(int typeId, int id, CancellationToken ct)
    { await mediator.Send(new DeleteLifecycleTypeFieldCommand(id), ct); return NoContent(); }

    // ── Application Type Reasons ──────────────────────────────────────────────

    [HttpPost("application-types/{typeId:int}/reasons")]
    public async Task<IActionResult> AddTypeReason(int typeId, [FromBody] TypeReasonBody body, CancellationToken ct) =>
        Ok(await mediator.Send(new AddLifecycleTypeReasonCommand(typeId, body.ReasonId), ct));

    [HttpDelete("application-types/{typeId:int}/reasons/{id:int}")]
    public async Task<IActionResult> DeleteTypeReason(int typeId, int id, CancellationToken ct)
    { await mediator.Send(new DeleteLifecycleTypeReasonCommand(id), ct); return NoContent(); }

    // ── Lifecycle Applications ─────────────────────────────────────────────────

    [HttpGet("applications")]
    public Task<List<LifecycleApplicationListDto>> GetApplications([FromQuery] string? status, CancellationToken ct)
    {
        LifecycleApplicationStatus? statusEnum = status switch
        {
            "Pending"  => LifecycleApplicationStatus.Pending,
            "Approved" => LifecycleApplicationStatus.Approved,
            "Rejected" => LifecycleApplicationStatus.Rejected,
            _          => null,
        };
        return mediator.Send(new GetLifecycleApplicationsQuery(statusEnum), ct);
    }

    [HttpGet("applications/{id:int}")]
    public async Task<IActionResult> GetApplicationById(int id, CancellationToken ct)
    {
        var result = await mediator.Send(new GetLifecycleApplicationByIdQuery(id), ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost("applications")]
    public async Task<IActionResult> CreateApplication([FromBody] CreateApplicationBody body, CancellationToken ct) =>
        Ok(await mediator.Send(new CreateLifecycleApplicationCommand(
            body.EmployeeId, body.TypeId, body.ReasonId,
            body.Date, body.EffectiveDate, body.Notes), ct));

    [HttpPut("applications/{id:int}")]
    public async Task<IActionResult> UpdateApplication(int id, [FromBody] UpdateApplicationBody body, CancellationToken ct)
    { await mediator.Send(new UpdateLifecycleApplicationCommand(id, body.TypeId, body.ReasonId, body.Date, body.EffectiveDate, body.Notes), ct); return NoContent(); }

    [HttpDelete("applications/{id:int}")]
    public async Task<IActionResult> DeleteApplication(int id, CancellationToken ct)
    { await mediator.Send(new DeleteLifecycleApplicationCommand(id), ct); return NoContent(); }

    [HttpPost("applications/{id:int}/approve")]
    public async Task<IActionResult> Approve(int id, [FromBody] ApproveBody body, CancellationToken ct)
    { await mediator.Send(new ApproveLifecycleApplicationCommand(id, body.ApprovedBy), ct); return NoContent(); }

    [HttpPost("applications/{id:int}/reject")]
    public async Task<IActionResult> Reject(int id, [FromBody] RejectBody body, CancellationToken ct)
    { await mediator.Send(new RejectLifecycleApplicationCommand(id, body.RejectionReason), ct); return NoContent(); }

    // ── Application Changes ───────────────────────────────────────────────────

    [HttpPost("applications/{applicationId:int}/changes")]
    public async Task<IActionResult> AddChange(int applicationId, [FromBody] ChangeBody body, CancellationToken ct) =>
        Ok(await mediator.Send(new AddLifecycleApplicationChangeCommand(applicationId, body.FieldName, body.OldValue, body.NewValue), ct));

    [HttpPut("applications/{applicationId:int}/changes/{id:int}")]
    public async Task<IActionResult> UpdateChange(int applicationId, int id, [FromBody] ChangeBody body, CancellationToken ct)
    { await mediator.Send(new UpdateLifecycleApplicationChangeCommand(id, body.FieldName, body.OldValue, body.NewValue), ct); return NoContent(); }

    [HttpDelete("applications/{applicationId:int}/changes/{id:int}")]
    public async Task<IActionResult> DeleteChange(int applicationId, int id, CancellationToken ct)
    { await mediator.Send(new DeleteLifecycleApplicationChangeCommand(id), ct); return NoContent(); }
}

// ── Request Bodies ─────────────────────────────────────────────────────────────
public record NameOnlyBody(string Name);
public record TypeFieldBody(string FieldName, bool IsMandatory);
public record TypeReasonBody(int ReasonId);
public record CreateApplicationBody(int EmployeeId, int TypeId, int ReasonId, DateOnly Date, DateOnly EffectiveDate, string? Notes);
public record UpdateApplicationBody(int TypeId, int ReasonId, DateOnly Date, DateOnly EffectiveDate, string? Notes);
public record ApproveBody(string ApprovedBy);
public record RejectBody(string RejectionReason);
public record ChangeBody(string FieldName, string? OldValue, string? NewValue);
