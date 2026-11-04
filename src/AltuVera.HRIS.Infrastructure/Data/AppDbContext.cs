using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Domain.Common;
using AltuVera.HRIS.Domain.Entities.Attendance;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Entities.Lifecycle;
using AltuVera.HRIS.Domain.Entities.Organization;
using AltuVera.HRIS.Domain.Entities.Payroll;
using MediatR;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace AltuVera.HRIS.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options, IMediator mediator)
    : IdentityDbContext(options), IApplicationDbContext
{
    // Organization
    public DbSet<OrgUnit> OrgUnits => Set<OrgUnit>();
    public DbSet<CostCenter> CostCenters => Set<CostCenter>();
    public DbSet<Country> Countries => Set<Country>();
    public DbSet<Location> Locations => Set<Location>();
    public DbSet<OrgUnitLevel> OrgUnitLevels => Set<OrgUnitLevel>();

    // Employees
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<Designation> Designations => Set<Designation>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Nationality> Nationalities => Set<Nationality>();
    public DbSet<Grade> Grades => Set<Grade>();
    public DbSet<EmployeeCategory> EmployeeCategories => Set<EmployeeCategory>();
    public DbSet<Race> Races => Set<Race>();
    public DbSet<Religion> Religions => Set<Religion>();
    public DbSet<Relationship> Relationships => Set<Relationship>();
    public DbSet<ExpertiseDomain> ExpertiseDomains => Set<ExpertiseDomain>();
    public DbSet<MembershipType> MembershipTypes => Set<MembershipType>();
    public DbSet<QualificationType> QualificationTypes => Set<QualificationType>();
    public DbSet<QualificationStatus> QualificationStatuses => Set<QualificationStatus>();
    public DbSet<QualificationMaster> QualificationsMaster => Set<QualificationMaster>();
    public DbSet<RecreationalActivityCategory> RecreationalActivityCategories => Set<RecreationalActivityCategory>();
    public DbSet<RecreationalActivity> RecreationalActivities => Set<RecreationalActivity>();
    public DbSet<TaxTable> TaxTables => Set<TaxTable>();
    public DbSet<MemberStatusDescription> MemberStatusDescriptions => Set<MemberStatusDescription>();
    public DbSet<EmployeeAssetType> EmployeeAssetTypes => Set<EmployeeAssetType>();
    public DbSet<EmployeeRequestType> EmployeeRequestTypes => Set<EmployeeRequestType>();
    public DbSet<MembershipInstitute> MembershipInstitutes => Set<MembershipInstitute>();
    public DbSet<Currency> Currencies => Set<Currency>();
    public DbSet<JobTask> JobTasks => Set<JobTask>();
    public DbSet<OccupationalGradeDescription> OccupationalGradeDescriptions => Set<OccupationalGradeDescription>();
    public DbSet<BenefitType> BenefitTypes => Set<BenefitType>();
    public DbSet<EmployeeDependent> EmployeeDependents => Set<EmployeeDependent>();
    public DbSet<EmployeeEmergencyContact> EmployeeEmergencyContacts => Set<EmployeeEmergencyContact>();
    public DbSet<EmployeeBankAccount> EmployeeBankAccounts => Set<EmployeeBankAccount>();
    public DbSet<EmployeeQualification> EmployeeQualifications => Set<EmployeeQualification>();
    public DbSet<EmployeeExperience> EmployeeExperiences => Set<EmployeeExperience>();
    public DbSet<EmployeeExpertise> EmployeeExpertise => Set<EmployeeExpertise>();
    public DbSet<EmployeeMembership> EmployeeMemberships => Set<EmployeeMembership>();
    public DbSet<EmployeeAsset> EmployeeAssets => Set<EmployeeAsset>();
    public DbSet<EmployeeAttachment> EmployeeAttachments => Set<EmployeeAttachment>();
    public DbSet<EmployeeMisc> EmployeeMiscActivities => Set<EmployeeMisc>();

    // Lifecycle
    public DbSet<LifecycleReason> LifecycleReasons => Set<LifecycleReason>();
    public DbSet<LifecycleApplicationType> LifecycleApplicationTypes => Set<LifecycleApplicationType>();
    public DbSet<LifecycleApplicationTypeField> LifecycleApplicationTypeFields => Set<LifecycleApplicationTypeField>();
    public DbSet<LifecycleApplicationTypeReason> LifecycleApplicationTypeReasons => Set<LifecycleApplicationTypeReason>();
    public DbSet<LifecycleApplication> LifecycleApplications => Set<LifecycleApplication>();
    public DbSet<LifecycleApplicationChange> LifecycleApplicationChanges => Set<LifecycleApplicationChange>();

    // Attendance
    public DbSet<ShiftSchedule> ShiftSchedules => Set<ShiftSchedule>();
    public DbSet<ShiftEntry> ShiftEntries => Set<ShiftEntry>();
    public DbSet<RosterShift> RosterShifts => Set<RosterShift>();
    public DbSet<Roster> Rosters => Set<Roster>();
    public DbSet<RosterEntry> RosterEntries => Set<RosterEntry>();
    public DbSet<EmployeeShiftEntry> EmployeeShiftEntries => Set<EmployeeShiftEntry>();
    public DbSet<TimeLog> TimeLogs => Set<TimeLog>();
    public DbSet<CompanyHoliday> CompanyHolidays => Set<CompanyHoliday>();
    public DbSet<SpecialWorkingDay> SpecialWorkingDays => Set<SpecialWorkingDay>();
    public DbSet<EmployeeHoliday> EmployeeHolidays => Set<EmployeeHoliday>();
    public DbSet<LeaveTypeMaster> LeaveTypes => Set<LeaveTypeMaster>();
    public DbSet<LeaveEntitlement> LeaveEntitlements => Set<LeaveEntitlement>();
    public DbSet<Leave> Leaves => Set<Leave>();

    // Payroll
    public DbSet<PayrollBatch> PayrollBatches => Set<PayrollBatch>();
    public DbSet<PayrollEntry> PayrollEntries => Set<PayrollEntry>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Exclude MediatR notification types from EF model scanning
        builder.Ignore<Domain.Common.BaseEvent>();

        builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }

    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        await DispatchDomainEventsAsync(cancellationToken);
        return await base.SaveChangesAsync(cancellationToken);
    }

    private async Task DispatchDomainEventsAsync(CancellationToken cancellationToken)
    {
        var entities = ChangeTracker
            .Entries<BaseEntity>()
            .Where(e => e.Entity.DomainEvents.Count != 0)
            .Select(e => e.Entity)
            .ToList();

        var events = entities.SelectMany(e => e.DomainEvents).ToList();
        entities.ForEach(e => e.ClearDomainEvents());

        foreach (var domainEvent in events)
            await mediator.Publish(domainEvent, cancellationToken);
    }
}
