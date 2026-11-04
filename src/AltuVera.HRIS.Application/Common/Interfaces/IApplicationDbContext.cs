using AltuVera.HRIS.Domain.Entities.Attendance;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Entities.Organization;
using AltuVera.HRIS.Domain.Entities.Payroll;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    // Organization
    DbSet<OrgUnit> OrgUnits { get; }
    DbSet<CostCenter> CostCenters { get; }
    DbSet<Country> Countries { get; }
    DbSet<Location> Locations { get; }
    DbSet<OrgUnitLevel> OrgUnitLevels { get; }

    // Employees
    DbSet<Employee> Employees { get; }
    DbSet<Designation> Designations { get; }
    DbSet<Department> Departments { get; }
    DbSet<Nationality> Nationalities { get; }
    DbSet<Grade> Grades { get; }
    DbSet<EmployeeCategory> EmployeeCategories { get; }
    DbSet<Race> Races { get; }
    DbSet<Religion> Religions { get; }
    DbSet<Relationship> Relationships { get; }
    DbSet<ExpertiseDomain> ExpertiseDomains { get; }
    DbSet<MembershipType> MembershipTypes { get; }
    DbSet<QualificationType> QualificationTypes { get; }
    DbSet<QualificationStatus> QualificationStatuses { get; }
    DbSet<QualificationMaster> QualificationsMaster { get; }
    DbSet<RecreationalActivityCategory> RecreationalActivityCategories { get; }
    DbSet<RecreationalActivity> RecreationalActivities { get; }
    DbSet<MemberStatusDescription> MemberStatusDescriptions { get; }
    DbSet<EmployeeAssetType> EmployeeAssetTypes { get; }
    DbSet<EmployeeRequestType> EmployeeRequestTypes { get; }
    DbSet<MembershipInstitute> MembershipInstitutes { get; }
    DbSet<Currency> Currencies { get; }
    DbSet<JobTask> JobTasks { get; }
    DbSet<OccupationalGradeDescription> OccupationalGradeDescriptions { get; }
    DbSet<BenefitType> BenefitTypes { get; }
    DbSet<EmployeeDependent> EmployeeDependents { get; }
    DbSet<EmployeeEmergencyContact> EmployeeEmergencyContacts { get; }
    DbSet<EmployeeBankAccount> EmployeeBankAccounts { get; }
    DbSet<EmployeeQualification> EmployeeQualifications { get; }
    DbSet<EmployeeExperience> EmployeeExperiences { get; }
    DbSet<EmployeeExpertise> EmployeeExpertise { get; }
    DbSet<EmployeeMembership> EmployeeMemberships { get; }
    DbSet<EmployeeAsset> EmployeeAssets { get; }
    DbSet<EmployeeAttachment> EmployeeAttachments { get; }
    DbSet<EmployeeMisc> EmployeeMiscActivities { get; }

    // Attendance
    DbSet<ShiftSchedule> ShiftSchedules { get; }
    DbSet<Leave> Leaves { get; }

    // Payroll
    DbSet<PayrollBatch> PayrollBatches { get; }
    DbSet<PayrollEntry> PayrollEntries { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
