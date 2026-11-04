using AltuVera.HRIS.Domain.Entities.Attendance;
using AltuVera.HRIS.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Attendance;

public class RosterShiftConfiguration : IEntityTypeConfiguration<RosterShift>
{
    public void Configure(EntityTypeBuilder<RosterShift> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.Property(x => x.ShortCode).HasMaxLength(20).IsRequired();
        b.Property(x => x.Description).HasMaxLength(500);
        b.Property(x => x.ColorCode).HasMaxLength(20);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class RosterConfiguration : IEntityTypeConfiguration<Roster>
{
    public void Configure(EntityTypeBuilder<Roster> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.HasQueryFilter(x => !x.IsDeleted);

        b.HasMany(x => x.Entries)
         .WithOne()
         .HasForeignKey(e => e.RosterId)
         .OnDelete(DeleteBehavior.Cascade);
    }
}

public class RosterEntryConfiguration : IEntityTypeConfiguration<RosterEntry>
{
    public void Configure(EntityTypeBuilder<RosterEntry> b)
    {
        b.HasKey(x => x.Id);
        b.HasQueryFilter(x => !x.IsDeleted);
        b.HasIndex(x => new { x.RosterId, x.EmployeeId, x.Day }).IsUnique();
    }
}

public class EmployeeShiftEntryConfiguration : IEntityTypeConfiguration<EmployeeShiftEntry>
{
    public void Configure(EntityTypeBuilder<EmployeeShiftEntry> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.DurationHours).HasPrecision(6, 2);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class TimeLogConfiguration : IEntityTypeConfiguration<TimeLog>
{
    public void Configure(EntityTypeBuilder<TimeLog> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Direction).HasMaxLength(10).IsRequired();
        b.Property(x => x.MachineNumber).HasMaxLength(50);
        b.Property(x => x.EnrollNumber).HasMaxLength(50);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class CompanyHolidayConfiguration : IEntityTypeConfiguration<CompanyHoliday>
{
    public void Configure(EntityTypeBuilder<CompanyHoliday> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Description).HasMaxLength(500);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class SpecialWorkingDayConfiguration : IEntityTypeConfiguration<SpecialWorkingDay>
{
    public void Configure(EntityTypeBuilder<SpecialWorkingDay> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Description).HasMaxLength(500);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class EmployeeHolidayConfiguration : IEntityTypeConfiguration<EmployeeHoliday>
{
    public void Configure(EntityTypeBuilder<EmployeeHoliday> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Description).HasMaxLength(500);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class LeaveTypeMasterConfiguration : IEntityTypeConfiguration<LeaveTypeMaster>
{
    public void Configure(EntityTypeBuilder<LeaveTypeMaster> b)
    {
        b.ToTable("LeaveTypes");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.Property(x => x.Code).HasMaxLength(20).IsRequired();
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class LeaveEntitlementConfiguration : IEntityTypeConfiguration<LeaveEntitlement>
{
    public void Configure(EntityTypeBuilder<LeaveEntitlement> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.DaysEntitled).HasPrecision(6, 2);
        b.HasQueryFilter(x => !x.IsDeleted);

        b.HasOne(x => x.LeaveType)
         .WithMany()
         .HasForeignKey(x => x.LeaveTypeId)
         .OnDelete(DeleteBehavior.Restrict);
    }
}
