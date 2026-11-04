using AltuVera.HRIS.Domain.Entities.Attendance;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Entities.Lifecycle;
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
    DbSet<TaxTable> TaxTables { get; }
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

    // Lifecycle
    DbSet<LifecycleReason> LifecycleReasons { get; }
    DbSet<LifecycleApplicationType> LifecycleApplicationTypes { get; }
    DbSet<LifecycleApplicationTypeField> LifecycleApplicationTypeFields { get; }
    DbSet<LifecycleApplicationTypeReason> LifecycleApplicationTypeReasons { get; }
    DbSet<LifecycleApplication> LifecycleApplications { get; }
    DbSet<LifecycleApplicationChange> LifecycleApplicationChanges { get; }

    // Attendance
    DbSet<ShiftSchedule> ShiftSchedules { get; }
    DbSet<ShiftEntry> ShiftEntries { get; }
    DbSet<RosterShift> RosterShifts { get; }
    DbSet<Roster> Rosters { get; }
    DbSet<RosterEntry> RosterEntries { get; }
    DbSet<EmployeeShiftEntry> EmployeeShiftEntries { get; }
    DbSet<TimeLog> TimeLogs { get; }
    DbSet<CompanyHoliday> CompanyHolidays { get; }
    DbSet<SpecialWorkingDay> SpecialWorkingDays { get; }
    DbSet<EmployeeHoliday> EmployeeHolidays { get; }
    DbSet<LeaveTypeMaster> LeaveTypes { get; }
    DbSet<LeaveEntitlement> LeaveEntitlements { get; }
    DbSet<Leave> Leaves { get; }

    // Payroll
    DbSet<PayrollBatch> PayrollBatches { get; }
    DbSet<PayrollEntry> PayrollEntries { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
