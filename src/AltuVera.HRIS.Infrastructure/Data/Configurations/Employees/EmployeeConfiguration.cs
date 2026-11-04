using AltuVera.HRIS.Domain.Entities.Employees;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Employees;

internal sealed class EmployeeConfiguration : IEntityTypeConfiguration<Employee>
{
    public void Configure(EntityTypeBuilder<Employee> b)
    {
        b.ToTable("Employees");
        b.HasKey(e => e.Id);

        b.Property(e => e.StaffNo).IsRequired();
        b.HasIndex(e => e.StaffNo).IsUnique();
        b.Property(e => e.EPFNo).HasMaxLength(50);

        b.Property(e => e.FullName).IsRequired().HasMaxLength(200);
        b.Property(e => e.NameWithInitials).IsRequired().HasMaxLength(100);
        b.Property(e => e.CallingName).IsRequired().HasMaxLength(100);
        b.Property(e => e.MaidenName).HasMaxLength(100);
        b.Property(e => e.OtherName).HasMaxLength(100);
        b.Property(e => e.ProfilePhotoPath).HasMaxLength(500);

        b.Property(e => e.NICNo).HasMaxLength(20);
        b.Property(e => e.Race).HasMaxLength(50);
        b.Property(e => e.Religion).HasMaxLength(50);
        b.Property(e => e.LivingAddress).HasMaxLength(500);
        b.Property(e => e.PermanentAddress).HasMaxLength(500);

        b.Property(e => e.MobilePhone).HasMaxLength(20);
        b.Property(e => e.HomePhone).HasMaxLength(20);
        b.Property(e => e.OfficePhone).HasMaxLength(20);
        b.Property(e => e.OfficeExtNo).HasMaxLength(10);
        b.Property(e => e.WorkEmail).IsRequired().HasMaxLength(200);
        b.Property(e => e.PersonalEmail).HasMaxLength(200);

        b.Property(e => e.PassportNo).HasMaxLength(20);
        b.Property(e => e.DrivingLicenseNo).HasMaxLength(20);
        b.Property(e => e.TINNo).HasMaxLength(20);

        b.Property(e => e.Category).HasMaxLength(50);
        b.Property(e => e.Username).HasMaxLength(100);
        b.Property(e => e.CardNo).HasMaxLength(50);

        b.Property(e => e.BasicSalary).HasColumnType("decimal(18,2)");
        b.Property(e => e.DailyWage).HasColumnType("decimal(18,2)");
        b.Property(e => e.OTRate1).HasColumnType("decimal(18,4)");
        b.Property(e => e.OTRate2).HasColumnType("decimal(18,4)");
        b.Property(e => e.OTRate3).HasColumnType("decimal(18,4)");

        b.Property(e => e.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(e => e.UpdatedBy).HasMaxLength(100);

        b.HasQueryFilter(e => !e.IsDeleted);
    }
}
