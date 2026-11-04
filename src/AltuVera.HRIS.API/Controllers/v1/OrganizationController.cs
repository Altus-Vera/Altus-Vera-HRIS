using AltuVera.HRIS.Application.Features.Organization.Commands.CostCenter;
using AltuVera.HRIS.Application.Features.Organization.Commands.Country;
using AltuVera.HRIS.Application.Features.Organization.Commands.Location;
using AltuVera.HRIS.Application.Features.Organization.Commands.OrgUnit;
using AltuVera.HRIS.Application.Features.Organization.Commands.OrgUnitLevel;
using AltuVera.HRIS.Application.Features.Organization.DTOs;
using AltuVera.HRIS.Application.Features.Organization.Queries;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AltuVera.HRIS.API.Controllers.v1;

[ApiController]
[Route("api/v1/organization")]
[Authorize]
public sealed class OrganizationController(IMediator mediator) : ControllerBase
{
    // ── Org Units ────────────────────────────────────────────────────────────
    [HttpGet("org-units")]
    public async Task<ActionResult<List<OrgUnitDto>>> GetOrgUnits(CancellationToken ct) =>
        Ok(await mediator.Send(new GetOrgUnitsQuery(), ct));

    [HttpGet("org-units/tree")]
    public async Task<ActionResult<List<OrgUnitTreeDto>>> GetOrgUnitTree(CancellationToken ct) =>
        Ok(await mediator.Send(new GetOrgUnitTreeQuery(), ct));

    [HttpPost("org-units")]
    public async Task<ActionResult<int>> CreateOrgUnit([FromBody] CreateOrgUnitCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("org-units/{id:int}")]
    public async Task<IActionResult> UpdateOrgUnit(int id, [FromBody] UpdateOrgUnitCommand cmd, CancellationToken ct)
    {
        await mediator.Send(cmd with { Id = id }, ct);
        return NoContent();
    }

    [HttpDelete("org-units/{id:int}")]
    public async Task<IActionResult> DeleteOrgUnit(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteOrgUnitCommand(id), ct);
        return NoContent();
    }

    // ── Cost Centers ─────────────────────────────────────────────────────────
    [HttpGet("cost-centers")]
    public async Task<ActionResult<List<CostCenterDto>>> GetCostCenters(CancellationToken ct) =>
        Ok(await mediator.Send(new GetCostCentersQuery(), ct));

    [HttpPost("cost-centers")]
    public async Task<ActionResult<int>> CreateCostCenter([FromBody] CreateCostCenterCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("cost-centers/{id:int}")]
    public async Task<IActionResult> UpdateCostCenter(int id, [FromBody] UpdateCostCenterCommand cmd, CancellationToken ct)
    {
        await mediator.Send(cmd with { Id = id }, ct);
        return NoContent();
    }

    [HttpDelete("cost-centers/{id:int}")]
    public async Task<IActionResult> DeleteCostCenter(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteCostCenterCommand(id), ct);
        return NoContent();
    }

    // ── Countries ────────────────────────────────────────────────────────────
    [HttpGet("countries")]
    public async Task<ActionResult<List<CountryDto>>> GetCountries(CancellationToken ct) =>
        Ok(await mediator.Send(new GetCountriesQuery(), ct));

    [HttpPost("countries")]
    public async Task<ActionResult<int>> CreateCountry([FromBody] CreateCountryCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("countries/{id:int}")]
    public async Task<IActionResult> UpdateCountry(int id, [FromBody] UpdateCountryCommand cmd, CancellationToken ct)
    {
        await mediator.Send(cmd with { Id = id }, ct);
        return NoContent();
    }

    [HttpDelete("countries/{id:int}")]
    public async Task<IActionResult> DeleteCountry(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteCountryCommand(id), ct);
        return NoContent();
    }

    // ── Locations ────────────────────────────────────────────────────────────
    [HttpGet("locations")]
    public async Task<ActionResult<List<LocationDto>>> GetLocations(CancellationToken ct) =>
        Ok(await mediator.Send(new GetLocationsQuery(), ct));

    [HttpPost("locations")]
    public async Task<ActionResult<int>> CreateLocation([FromBody] CreateLocationCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("locations/{id:int}")]
    public async Task<IActionResult> UpdateLocation(int id, [FromBody] UpdateLocationCommand cmd, CancellationToken ct)
    {
        await mediator.Send(cmd with { Id = id }, ct);
        return NoContent();
    }

    [HttpDelete("locations/{id:int}")]
    public async Task<IActionResult> DeleteLocation(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteLocationCommand(id), ct);
        return NoContent();
    }

    // ── Levels ───────────────────────────────────────────────────────────────
    [HttpGet("levels")]
    public async Task<ActionResult<List<OrgUnitLevelDto>>> GetLevels(CancellationToken ct) =>
        Ok(await mediator.Send(new GetOrgUnitLevelsQuery(), ct));

    [HttpPost("levels")]
    public async Task<ActionResult<int>> CreateLevel([FromBody] CreateOrgUnitLevelCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("levels/{id:int}")]
    public async Task<IActionResult> UpdateLevel(int id, [FromBody] UpdateOrgUnitLevelCommand cmd, CancellationToken ct)
    {
        await mediator.Send(cmd with { Id = id }, ct);
        return NoContent();
    }

    [HttpDelete("levels/{id:int}")]
    public async Task<IActionResult> DeleteLevel(int id, CancellationToken ct)
    {
        await mediator.Send(new DeleteOrgUnitLevelCommand(id), ct);
        return NoContent();
    }
}
