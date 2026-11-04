using AltuVera.HRIS.Application.Features.Employees.Commands;
using AltuVera.HRIS.Application.Features.Employees.DTOs;
using AltuVera.HRIS.Application.Features.Employees.Queries;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AltuVera.HRIS.API.Controllers.v1;

[ApiController]
[Route("api/v1/[controller]")]
[Authorize]
public sealed class EmployeesController(IMediator mediator) : ControllerBase
{
    // ── Employees ──────────────────────────────────────────────────────────

    [HttpGet]
    [ProducesResponseType(typeof(List<EmployeeListDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search = null,
        [FromQuery] int? departmentId = null,
        [FromQuery] int? subDepartmentId = null,
        [FromQuery] int? orgUnitId = null,
        [FromQuery] int? designationId = null,
        [FromQuery] bool? isActive = null,
        CancellationToken ct = default)
        => Ok(await mediator.Send(new GetEmployeesQuery(search, departmentId, subDepartmentId, orgUnitId, designationId, isActive), ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(EmployeeDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetEmployeeByIdQuery(id), ct));

    [HttpPost]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create([FromBody] CreateEmployeeCommand command, CancellationToken ct)
    {
        var id = await mediator.Send(command, ct);
        return CreatedAtAction(nameof(GetById), new { id }, id);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateEmployeeCommand command, CancellationToken ct)
    {
        if (id != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteEmployeeCommand(id), ct);
        return NoContent();
    }

    // ── Designations ───────────────────────────────────────────────────────

    [HttpGet("designations")]
    [ProducesResponseType(typeof(List<DesignationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDesignations(CancellationToken ct)
        => Ok(await mediator.Send(new GetDesignationsQuery(), ct));

    [HttpPost("designations")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateDesignation([FromBody] CreateDesignationCommand command, CancellationToken ct)
    {
        var id = await mediator.Send(command, ct);
        return Created($"designations/{id}", id);
    }

    [HttpPut("designations/{id:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateDesignation(int id, [FromBody] UpdateDesignationCommand command, CancellationToken ct)
    {
        if (id != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("designations/{id:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteDesignation(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteDesignationCommand(id), ct);
        return NoContent();
    }
}
