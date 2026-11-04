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

    // ── Dependents ────────────────────────────────────────────────────────────

    [HttpGet("{id:int}/dependents")]
    [ProducesResponseType(typeof(List<DependentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDependents(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetDependentsQuery(id), ct));

    [HttpPost("{id:int}/dependents")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddDependent(int id, [FromBody] AddDependentCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/dependents/{subId}", subId);
    }

    [HttpPut("{id:int}/dependents/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateDependent(int id, int subId, [FromBody] UpdateDependentCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/dependents/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteDependent(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteDependentCommand(subId, id), ct);
        return NoContent();
    }

    // ── Emergency Contacts ────────────────────────────────────────────────────

    [HttpGet("{id:int}/emergency-contacts")]
    [ProducesResponseType(typeof(List<EmergencyContactDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEmergencyContacts(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetEmergencyContactsQuery(id), ct));

    [HttpPost("{id:int}/emergency-contacts")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddEmergencyContact(int id, [FromBody] AddEmergencyContactCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/emergency-contacts/{subId}", subId);
    }

    [HttpPut("{id:int}/emergency-contacts/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateEmergencyContact(int id, int subId, [FromBody] UpdateEmergencyContactCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/emergency-contacts/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteEmergencyContact(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteEmergencyContactCommand(subId, id), ct);
        return NoContent();
    }

    // ── Bank Accounts ─────────────────────────────────────────────────────────

    [HttpGet("{id:int}/bank-accounts")]
    [ProducesResponseType(typeof(List<BankAccountDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetBankAccounts(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetBankAccountsQuery(id), ct));

    [HttpPost("{id:int}/bank-accounts")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddBankAccount(int id, [FromBody] AddBankAccountCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/bank-accounts/{subId}", subId);
    }

    [HttpPut("{id:int}/bank-accounts/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateBankAccount(int id, int subId, [FromBody] UpdateBankAccountCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/bank-accounts/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteBankAccount(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteBankAccountCommand(subId, id), ct);
        return NoContent();
    }

    // ── Qualifications ────────────────────────────────────────────────────────

    [HttpGet("{id:int}/qualifications")]
    [ProducesResponseType(typeof(List<QualificationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetQualifications(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetQualificationsQuery(id), ct));

    [HttpPost("{id:int}/qualifications")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddQualification(int id, [FromBody] AddQualificationCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/qualifications/{subId}", subId);
    }

    [HttpPut("{id:int}/qualifications/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateQualification(int id, int subId, [FromBody] UpdateQualificationCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/qualifications/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteQualification(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteQualificationCommand(subId, id), ct);
        return NoContent();
    }

    // ── Experience ────────────────────────────────────────────────────────────

    [HttpGet("{id:int}/experiences")]
    [ProducesResponseType(typeof(List<ExperienceDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetExperiences(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetExperiencesQuery(id), ct));

    [HttpPost("{id:int}/experiences")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddExperience(int id, [FromBody] AddExperienceCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/experiences/{subId}", subId);
    }

    [HttpPut("{id:int}/experiences/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateExperience(int id, int subId, [FromBody] UpdateExperienceCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/experiences/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteExperience(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteExperienceCommand(subId, id), ct);
        return NoContent();
    }

    // ── Expertise ─────────────────────────────────────────────────────────────

    [HttpGet("{id:int}/expertise")]
    [ProducesResponseType(typeof(List<ExpertiseDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetExpertise(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetExpertiseQuery(id), ct));

    [HttpPost("{id:int}/expertise")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddExpertise(int id, [FromBody] AddExpertiseCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/expertise/{subId}", subId);
    }

    [HttpPut("{id:int}/expertise/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateExpertise(int id, int subId, [FromBody] UpdateExpertiseCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/expertise/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteExpertise(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteExpertiseCommand(subId, id), ct);
        return NoContent();
    }

    // ── Memberships ───────────────────────────────────────────────────────────

    [HttpGet("{id:int}/memberships")]
    [ProducesResponseType(typeof(List<MembershipDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMemberships(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetMembershipsQuery(id), ct));

    [HttpPost("{id:int}/memberships")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddMembership(int id, [FromBody] AddMembershipCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/memberships/{subId}", subId);
    }

    [HttpPut("{id:int}/memberships/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateMembership(int id, int subId, [FromBody] UpdateMembershipCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/memberships/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteMembership(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteMembershipCommand(subId, id), ct);
        return NoContent();
    }

    // ── Assets ────────────────────────────────────────────────────────────────

    [HttpGet("{id:int}/assets")]
    [ProducesResponseType(typeof(List<AssetDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAssets(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetAssetsQuery(id), ct));

    [HttpPost("{id:int}/assets")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddAsset(int id, [FromBody] AddAssetCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/assets/{subId}", subId);
    }

    [HttpPut("{id:int}/assets/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateAsset(int id, int subId, [FromBody] UpdateAssetCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/assets/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteAsset(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteAssetCommand(subId, id), ct);
        return NoContent();
    }

    // ── Attachments ───────────────────────────────────────────────────────────

    [HttpGet("{id:int}/attachments")]
    [ProducesResponseType(typeof(List<AttachmentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAttachments(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetAttachmentsQuery(id), ct));

    [HttpPost("{id:int}/attachments")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> UploadAttachment(int id, IFormFile file, [FromForm] string? description, IWebHostEnvironment env, CancellationToken ct)
    {
        if (file.Length == 0) return BadRequest("No file provided.");

        var uploadsDir = Path.Combine(env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"), "uploads", "employees", id.ToString());
        Directory.CreateDirectory(uploadsDir);

        var safeName = Path.GetFileNameWithoutExtension(file.FileName).Replace(" ", "_");
        var ext      = Path.GetExtension(file.FileName);
        var fileName = $"{safeName}_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}{ext}";
        var filePath = Path.Combine(uploadsDir, fileName);

        await using (var stream = new FileStream(filePath, FileMode.Create))
            await file.CopyToAsync(stream, ct);

        var relativePath = $"/uploads/employees/{id}/{fileName}";
        var subId = await mediator.Send(new AddAttachmentCommand(id, file.FileName, relativePath, description), ct);
        return Created($"/employees/{id}/attachments/{subId}", subId);
    }

    [HttpPut("{id:int}/attachments/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateAttachment(int id, int subId, [FromBody] UpdateAttachmentCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/attachments/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteAttachment(int id, int subId, IWebHostEnvironment env, CancellationToken ct)
    {
        var query = await mediator.Send(new GetAttachmentsQuery(id), ct);
        var rec   = query.FirstOrDefault(a => a.Id == subId);
        if (rec is not null)
        {
            var fullPath = Path.Combine(env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"), rec.FilePath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
            if (System.IO.File.Exists(fullPath)) System.IO.File.Delete(fullPath);
        }
        await mediator.Send(new DeleteAttachmentCommand(subId, id), ct);
        return NoContent();
    }

    // ── Misc Activities ───────────────────────────────────────────────────────

    [HttpGet("{id:int}/misc-activities")]
    [ProducesResponseType(typeof(List<MiscDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMiscActivities(int id, CancellationToken ct)
        => Ok(await mediator.Send(new GetMiscActivitiesQuery(id), ct));

    [HttpPost("{id:int}/misc-activities")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(typeof(int), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddMisc(int id, [FromBody] AddMiscCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId) return BadRequest();
        var subId = await mediator.Send(command, ct);
        return Created($"/employees/{id}/misc-activities/{subId}", subId);
    }

    [HttpPut("{id:int}/misc-activities/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateMisc(int id, int subId, [FromBody] UpdateMiscCommand command, CancellationToken ct)
    {
        if (id != command.EmployeeId || subId != command.Id) return BadRequest();
        await mediator.Send(command, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/misc-activities/{subId:int}")]
    [Authorize(Roles = "Admin,HR")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteMisc(int id, int subId, CancellationToken ct)
    {
        await mediator.Send(new DeleteMiscCommand(subId, id), ct);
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
