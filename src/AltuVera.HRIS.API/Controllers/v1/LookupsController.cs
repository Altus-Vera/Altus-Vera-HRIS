using AltuVera.HRIS.Application.Features.Employees.Lookups;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AltuVera.HRIS.API.Controllers.v1;

[Authorize]
[ApiController]
[Route("api/v1/[controller]")]
public class LookupsController(IMediator mediator) : ControllerBase
{
    // ── Employee Categories ───────────────────────────────────────────────────
    [HttpGet("employee-categories")]
    public Task<List<LookupDto>> GetEmployeeCategories(CancellationToken ct) =>
        mediator.Send(new GetEmployeeCategoriesQuery(), ct);

    [HttpPost("employee-categories")]
    public async Task<IActionResult> CreateEmployeeCategory([FromBody] CreateEmployeeCategoryCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("employee-categories/{id:int}")]
    public async Task<IActionResult> UpdateEmployeeCategory(int id, [FromBody] UpdateEmployeeCategoryRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateEmployeeCategoryCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("employee-categories/{id:int}")]
    public async Task<IActionResult> DeleteEmployeeCategory(int id, CancellationToken ct)
    { await mediator.Send(new DeleteEmployeeCategoryCommand(id), ct); return NoContent(); }

    // ── Races ─────────────────────────────────────────────────────────────────
    [HttpGet("races")]
    public Task<List<LookupDto>> GetRaces(CancellationToken ct) =>
        mediator.Send(new GetRacesQuery(), ct);

    [HttpPost("races")]
    public async Task<IActionResult> CreateRace([FromBody] CreateRaceCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("races/{id:int}")]
    public async Task<IActionResult> UpdateRace(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateRaceCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("races/{id:int}")]
    public async Task<IActionResult> DeleteRace(int id, CancellationToken ct)
    { await mediator.Send(new DeleteRaceCommand(id), ct); return NoContent(); }

    // ── Religions ─────────────────────────────────────────────────────────────
    [HttpGet("religions")]
    public Task<List<LookupDto>> GetReligions(CancellationToken ct) =>
        mediator.Send(new GetReligionsQuery(), ct);

    [HttpPost("religions")]
    public async Task<IActionResult> CreateReligion([FromBody] CreateReligionCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("religions/{id:int}")]
    public async Task<IActionResult> UpdateReligion(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateReligionCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("religions/{id:int}")]
    public async Task<IActionResult> DeleteReligion(int id, CancellationToken ct)
    { await mediator.Send(new DeleteReligionCommand(id), ct); return NoContent(); }

    // ── Relationships ─────────────────────────────────────────────────────────
    [HttpGet("relationships")]
    public Task<List<LookupDto>> GetRelationships(CancellationToken ct) =>
        mediator.Send(new GetRelationshipsQuery(), ct);

    [HttpPost("relationships")]
    public async Task<IActionResult> CreateRelationship([FromBody] CreateRelationshipCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("relationships/{id:int}")]
    public async Task<IActionResult> UpdateRelationship(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateRelationshipCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("relationships/{id:int}")]
    public async Task<IActionResult> DeleteRelationship(int id, CancellationToken ct)
    { await mediator.Send(new DeleteRelationshipCommand(id), ct); return NoContent(); }

    // ── Expertise Domains ─────────────────────────────────────────────────────
    [HttpGet("expertise-domains")]
    public Task<List<LookupDto>> GetExpertiseDomains(CancellationToken ct) =>
        mediator.Send(new GetExpertiseDomainsQuery(), ct);

    [HttpPost("expertise-domains")]
    public async Task<IActionResult> CreateExpertiseDomain([FromBody] CreateExpertiseDomainCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("expertise-domains/{id:int}")]
    public async Task<IActionResult> UpdateExpertiseDomain(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateExpertiseDomainCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("expertise-domains/{id:int}")]
    public async Task<IActionResult> DeleteExpertiseDomain(int id, CancellationToken ct)
    { await mediator.Send(new DeleteExpertiseDomainCommand(id), ct); return NoContent(); }

    // ── Membership Types ──────────────────────────────────────────────────────
    [HttpGet("membership-types")]
    public Task<List<LookupDto>> GetMembershipTypes(CancellationToken ct) =>
        mediator.Send(new GetMembershipTypesQuery(), ct);

    [HttpPost("membership-types")]
    public async Task<IActionResult> CreateMembershipType([FromBody] CreateMembershipTypeCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("membership-types/{id:int}")]
    public async Task<IActionResult> UpdateMembershipType(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateMembershipTypeCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("membership-types/{id:int}")]
    public async Task<IActionResult> DeleteMembershipType(int id, CancellationToken ct)
    { await mediator.Send(new DeleteMembershipTypeCommand(id), ct); return NoContent(); }

    // ── Qualification Types ───────────────────────────────────────────────────
    [HttpGet("qualification-types")]
    public Task<List<LookupDto>> GetQualificationTypes(CancellationToken ct) =>
        mediator.Send(new GetQualificationTypesQuery(), ct);

    [HttpPost("qualification-types")]
    public async Task<IActionResult> CreateQualificationType([FromBody] CreateQualificationTypeCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("qualification-types/{id:int}")]
    public async Task<IActionResult> UpdateQualificationType(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateQualificationTypeCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("qualification-types/{id:int}")]
    public async Task<IActionResult> DeleteQualificationType(int id, CancellationToken ct)
    { await mediator.Send(new DeleteQualificationTypeCommand(id), ct); return NoContent(); }

    // ── Qualification Statuses ────────────────────────────────────────────────
    [HttpGet("qualification-statuses")]
    public Task<List<LookupDto>> GetQualificationStatuses(CancellationToken ct) =>
        mediator.Send(new GetQualificationStatusesQuery(), ct);

    [HttpPost("qualification-statuses")]
    public async Task<IActionResult> CreateQualificationStatus([FromBody] CreateQualificationStatusCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("qualification-statuses/{id:int}")]
    public async Task<IActionResult> UpdateQualificationStatus(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateQualificationStatusCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("qualification-statuses/{id:int}")]
    public async Task<IActionResult> DeleteQualificationStatus(int id, CancellationToken ct)
    { await mediator.Send(new DeleteQualificationStatusCommand(id), ct); return NoContent(); }

    // ── Recreational Activity Categories ──────────────────────────────────────
    [HttpGet("recreational-activity-categories")]
    public Task<List<LookupDto>> GetRecreationalActivityCategories(CancellationToken ct) =>
        mediator.Send(new GetRecreationalActivityCategoriesQuery(), ct);

    [HttpPost("recreational-activity-categories")]
    public async Task<IActionResult> CreateRecreationalActivityCategory([FromBody] CreateRecreationalActivityCategoryCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("recreational-activity-categories/{id:int}")]
    public async Task<IActionResult> UpdateRecreationalActivityCategory(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateRecreationalActivityCategoryCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("recreational-activity-categories/{id:int}")]
    public async Task<IActionResult> DeleteRecreationalActivityCategory(int id, CancellationToken ct)
    { await mediator.Send(new DeleteRecreationalActivityCategoryCommand(id), ct); return NoContent(); }

    // ── Tax Tables ────────────────────────────────────────────────────────────
    [HttpGet("tax-tables")]
    public Task<List<LookupDto>> GetTaxTables(CancellationToken ct) =>
        mediator.Send(new GetTaxTablesQuery(), ct);

    [HttpPost("tax-tables")]
    public async Task<IActionResult> CreateTaxTable([FromBody] CreateTaxTableCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("tax-tables/{id:int}")]
    public async Task<IActionResult> UpdateTaxTable(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateTaxTableCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("tax-tables/{id:int}")]
    public async Task<IActionResult> DeleteTaxTable(int id, CancellationToken ct)
    { await mediator.Send(new DeleteTaxTableCommand(id), ct); return NoContent(); }

    // ── Member Status Descriptions ────────────────────────────────────────────
    [HttpGet("member-status-descriptions")]
    public Task<List<LookupDto>> GetMemberStatusDescriptions(CancellationToken ct) =>
        mediator.Send(new GetMemberStatusDescriptionsQuery(), ct);

    [HttpPost("member-status-descriptions")]
    public async Task<IActionResult> CreateMemberStatusDescription([FromBody] CreateMemberStatusDescriptionCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("member-status-descriptions/{id:int}")]
    public async Task<IActionResult> UpdateMemberStatusDescription(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateMemberStatusDescriptionCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("member-status-descriptions/{id:int}")]
    public async Task<IActionResult> DeleteMemberStatusDescription(int id, CancellationToken ct)
    { await mediator.Send(new DeleteMemberStatusDescriptionCommand(id), ct); return NoContent(); }

    // ── Employee Asset Types ──────────────────────────────────────────────────
    [HttpGet("employee-asset-types")]
    public Task<List<LookupDto>> GetEmployeeAssetTypes(CancellationToken ct) =>
        mediator.Send(new GetEmployeeAssetTypesQuery(), ct);

    [HttpPost("employee-asset-types")]
    public async Task<IActionResult> CreateEmployeeAssetType([FromBody] CreateEmployeeAssetTypeCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("employee-asset-types/{id:int}")]
    public async Task<IActionResult> UpdateEmployeeAssetType(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateEmployeeAssetTypeCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("employee-asset-types/{id:int}")]
    public async Task<IActionResult> DeleteEmployeeAssetType(int id, CancellationToken ct)
    { await mediator.Send(new DeleteEmployeeAssetTypeCommand(id), ct); return NoContent(); }

    // ── Employee Request Types ────────────────────────────────────────────────
    [HttpGet("employee-request-types")]
    public Task<List<LookupDto>> GetEmployeeRequestTypes(CancellationToken ct) =>
        mediator.Send(new GetEmployeeRequestTypesQuery(), ct);

    [HttpPost("employee-request-types")]
    public async Task<IActionResult> CreateEmployeeRequestType([FromBody] CreateEmployeeRequestTypeCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("employee-request-types/{id:int}")]
    public async Task<IActionResult> UpdateEmployeeRequestType(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateEmployeeRequestTypeCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("employee-request-types/{id:int}")]
    public async Task<IActionResult> DeleteEmployeeRequestType(int id, CancellationToken ct)
    { await mediator.Send(new DeleteEmployeeRequestTypeCommand(id), ct); return NoContent(); }

    // ── Membership Institutes ─────────────────────────────────────────────────
    [HttpGet("membership-institutes")]
    public Task<List<LookupDto>> GetMembershipInstitutes(CancellationToken ct) =>
        mediator.Send(new GetMembershipInstitutesQuery(), ct);

    [HttpPost("membership-institutes")]
    public async Task<IActionResult> CreateMembershipInstitute([FromBody] CreateMembershipInstituteCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("membership-institutes/{id:int}")]
    public async Task<IActionResult> UpdateMembershipInstitute(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateMembershipInstituteCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("membership-institutes/{id:int}")]
    public async Task<IActionResult> DeleteMembershipInstitute(int id, CancellationToken ct)
    { await mediator.Send(new DeleteMembershipInstituteCommand(id), ct); return NoContent(); }

    // ── Nationalities ─────────────────────────────────────────────────────────
    [HttpGet("nationalities")]
    public Task<List<LookupDto>> GetNationalities(CancellationToken ct) =>
        mediator.Send(new GetNationalitiesQuery(), ct);

    [HttpPost("nationalities")]
    public async Task<IActionResult> CreateNationality([FromBody] CreateNationalityCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("nationalities/{id:int}")]
    public async Task<IActionResult> UpdateNationality(int id, [FromBody] NameOnlyRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateNationalityCommand(id, req.Name), ct); return NoContent(); }

    [HttpDelete("nationalities/{id:int}")]
    public async Task<IActionResult> DeleteNationality(int id, CancellationToken ct)
    { await mediator.Send(new DeleteNationalityCommand(id), ct); return NoContent(); }

    // ── Currencies ────────────────────────────────────────────────────────────
    [HttpGet("currencies")]
    public Task<List<LookupWithCodeDto>> GetCurrencies(CancellationToken ct) =>
        mediator.Send(new GetCurrenciesQuery(), ct);

    [HttpPost("currencies")]
    public async Task<IActionResult> CreateCurrency([FromBody] CreateCurrencyCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("currencies/{id:int}")]
    public async Task<IActionResult> UpdateCurrency(int id, [FromBody] NameCodeRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateCurrencyCommand(id, req.Name, req.Code), ct); return NoContent(); }

    [HttpDelete("currencies/{id:int}")]
    public async Task<IActionResult> DeleteCurrency(int id, CancellationToken ct)
    { await mediator.Send(new DeleteCurrencyCommand(id), ct); return NoContent(); }

    // ── Job Tasks ─────────────────────────────────────────────────────────────
    [HttpGet("job-tasks")]
    public Task<List<JobTaskDto>> GetJobTasks(CancellationToken ct) =>
        mediator.Send(new GetJobTasksQuery(), ct);

    [HttpPost("job-tasks")]
    public async Task<IActionResult> CreateJobTask([FromBody] CreateJobTaskCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("job-tasks/{id:int}")]
    public async Task<IActionResult> UpdateJobTask(int id, [FromBody] NameShortCodeRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateJobTaskCommand(id, req.Name, req.ShortCode), ct); return NoContent(); }

    [HttpDelete("job-tasks/{id:int}")]
    public async Task<IActionResult> DeleteJobTask(int id, CancellationToken ct)
    { await mediator.Send(new DeleteJobTaskCommand(id), ct); return NoContent(); }

    // ── Grades ────────────────────────────────────────────────────────────────
    [HttpGet("grades")]
    public Task<List<GradeDto>> GetGrades(CancellationToken ct) =>
        mediator.Send(new GetGradesQuery(), ct);

    [HttpPost("grades")]
    public async Task<IActionResult> CreateGrade([FromBody] CreateGradeCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("grades/{id:int}")]
    public async Task<IActionResult> UpdateGrade(int id, [FromBody] GradeRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateGradeCommand(id, req.Name, req.RankingOrder), ct); return NoContent(); }

    [HttpDelete("grades/{id:int}")]
    public async Task<IActionResult> DeleteGrade(int id, CancellationToken ct)
    { await mediator.Send(new DeleteGradeCommand(id), ct); return NoContent(); }

    // ── Occupational Grade Descriptions ───────────────────────────────────────
    [HttpGet("occupational-grade-descriptions")]
    public Task<List<OccupationalGradeDto>> GetOccupationalGradeDescriptions(CancellationToken ct) =>
        mediator.Send(new GetOccupationalGradeDescriptionsQuery(), ct);

    [HttpPost("occupational-grade-descriptions")]
    public async Task<IActionResult> CreateOccupationalGradeDescription([FromBody] CreateOccupationalGradeDescriptionCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("occupational-grade-descriptions/{id:int}")]
    public async Task<IActionResult> UpdateOccupationalGradeDescription(int id, [FromBody] CodeNameRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateOccupationalGradeDescriptionCommand(id, req.Code, req.Name), ct); return NoContent(); }

    [HttpDelete("occupational-grade-descriptions/{id:int}")]
    public async Task<IActionResult> DeleteOccupationalGradeDescription(int id, CancellationToken ct)
    { await mediator.Send(new DeleteOccupationalGradeDescriptionCommand(id), ct); return NoContent(); }

    // ── Benefit Types ─────────────────────────────────────────────────────────
    [HttpGet("benefit-types")]
    public Task<List<BenefitTypeDto>> GetBenefitTypes(CancellationToken ct) =>
        mediator.Send(new GetBenefitTypesQuery(), ct);

    [HttpPost("benefit-types")]
    public async Task<IActionResult> CreateBenefitType([FromBody] CreateBenefitTypeCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("benefit-types/{id:int}")]
    public async Task<IActionResult> UpdateBenefitType(int id, [FromBody] BenefitTypeRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateBenefitTypeCommand(id, req.Code, req.Name, req.IsActive), ct); return NoContent(); }

    [HttpDelete("benefit-types/{id:int}")]
    public async Task<IActionResult> DeleteBenefitType(int id, CancellationToken ct)
    { await mediator.Send(new DeleteBenefitTypeCommand(id), ct); return NoContent(); }

    // ── Recreational Activities ───────────────────────────────────────────────
    [HttpGet("recreational-activities")]
    public Task<List<RecreationalActivityDto>> GetRecreationalActivities(CancellationToken ct) =>
        mediator.Send(new GetRecreationalActivitiesQuery(), ct);

    [HttpPost("recreational-activities")]
    public async Task<IActionResult> CreateRecreationalActivity([FromBody] CreateRecreationalActivityCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("recreational-activities/{id:int}")]
    public async Task<IActionResult> UpdateRecreationalActivity(int id, [FromBody] RecreationalActivityRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateRecreationalActivityCommand(id, req.Name, req.CategoryId), ct); return NoContent(); }

    [HttpDelete("recreational-activities/{id:int}")]
    public async Task<IActionResult> DeleteRecreationalActivity(int id, CancellationToken ct)
    { await mediator.Send(new DeleteRecreationalActivityCommand(id), ct); return NoContent(); }

    // ── Qualifications Master ─────────────────────────────────────────────────
    [HttpGet("qualifications-master")]
    public Task<List<QualificationMasterDto>> GetQualificationsMaster(CancellationToken ct) =>
        mediator.Send(new GetQualificationsMasterQuery(), ct);

    [HttpPost("qualifications-master")]
    public async Task<IActionResult> CreateQualificationMaster([FromBody] CreateQualificationMasterCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("qualifications-master/{id:int}")]
    public async Task<IActionResult> UpdateQualificationMaster(int id, [FromBody] QualificationMasterRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateQualificationMasterCommand(id, req.Name, req.QualificationTypeId), ct); return NoContent(); }

    [HttpDelete("qualifications-master/{id:int}")]
    public async Task<IActionResult> DeleteQualificationMaster(int id, CancellationToken ct)
    { await mediator.Send(new DeleteQualificationMasterCommand(id), ct); return NoContent(); }

    // ── Departments ───────────────────────────────────────────────────────────
    [HttpGet("departments")]
    public Task<List<DepartmentDto>> GetDepartments(CancellationToken ct) =>
        mediator.Send(new GetDepartmentsQuery(), ct);

    [HttpPost("departments")]
    public async Task<IActionResult> CreateDepartment([FromBody] CreateDepartmentCommand cmd, CancellationToken ct) =>
        Ok(await mediator.Send(cmd, ct));

    [HttpPut("departments/{id:int}")]
    public async Task<IActionResult> UpdateDepartment(int id, [FromBody] DepartmentRequest req, CancellationToken ct)
    { await mediator.Send(new UpdateDepartmentCommand(id, req.Name, req.OrgUnitId, req.ParentDepartmentId), ct); return NoContent(); }

    [HttpDelete("departments/{id:int}")]
    public async Task<IActionResult> DeleteDepartment(int id, CancellationToken ct)
    { await mediator.Send(new DeleteDepartmentCommand(id), ct); return NoContent(); }
}

// ── Request DTOs ──────────────────────────────────────────────────────────────
public record NameOnlyRequest(string Name);
public record UpdateEmployeeCategoryRequest(string Name);
public record NameCodeRequest(string Name, string Code);
public record NameShortCodeRequest(string Name, string? ShortCode);
public record CodeNameRequest(string Code, string Name);
public record GradeRequest(string Name, int RankingOrder);
public record BenefitTypeRequest(string Code, string Name, bool IsActive);
public record RecreationalActivityRequest(string Name, int? CategoryId);
public record QualificationMasterRequest(string Name, int? QualificationTypeId);
public record DepartmentRequest(string Name, int? OrgUnitId, int? ParentDepartmentId);
