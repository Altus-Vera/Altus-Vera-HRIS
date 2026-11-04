using AltuVera.HRIS.Domain.Entities.Employees;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Employees;

internal sealed class EmployeeDependentConfiguration : IEntityTypeConfiguration<EmployeeDependent>
{
    public void Configure(EntityTypeBuilder<EmployeeDependent> b)
    {
        b.ToTable("EmployeeDependents");
        b.HasKey(d => d.Id);
        b.Property(d => d.Name).IsRequired().HasMaxLength(200);
        b.Property(d => d.Relationship).IsRequired().HasMaxLength(50);
        b.Property(d => d.Telephone).HasMaxLength(20);
        b.Property(d => d.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(d => d.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(d => !d.IsDeleted);
    }
}

internal sealed class EmployeeEmergencyContactConfiguration : IEntityTypeConfiguration<EmployeeEmergencyContact>
{
    public void Configure(EntityTypeBuilder<EmployeeEmergencyContact> b)
    {
        b.ToTable("EmployeeEmergencyContacts");
        b.HasKey(e => e.Id);
        b.Property(e => e.Name).IsRequired().HasMaxLength(200);
        b.Property(e => e.Relationship).IsRequired().HasMaxLength(50);
        b.Property(e => e.MobileNo).HasMaxLength(20);
        b.Property(e => e.HomeTelNo).HasMaxLength(20);
        b.Property(e => e.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(e => e.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(e => !e.IsDeleted);
    }
}

internal sealed class EmployeeBankAccountConfiguration : IEntityTypeConfiguration<EmployeeBankAccount>
{
    public void Configure(EntityTypeBuilder<EmployeeBankAccount> b)
    {
        b.ToTable("EmployeeBankAccounts");
        b.HasKey(a => a.Id);
        b.Property(a => a.Bank).IsRequired().HasMaxLength(100);
        b.Property(a => a.Branch).IsRequired().HasMaxLength(100);
        b.Property(a => a.AccountNo).IsRequired().HasMaxLength(50);
        b.Property(a => a.AccountType).IsRequired().HasMaxLength(50);
        b.Property(a => a.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(a => a.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(a => !a.IsDeleted);
    }
}

internal sealed class EmployeeQualificationConfiguration : IEntityTypeConfiguration<EmployeeQualification>
{
    public void Configure(EntityTypeBuilder<EmployeeQualification> b)
    {
        b.ToTable("EmployeeQualifications");
        b.HasKey(q => q.Id);
        b.Property(q => q.Type).IsRequired().HasMaxLength(100);
        b.Property(q => q.Qualification).IsRequired().HasMaxLength(200);
        b.Property(q => q.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(q => q.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(q => !q.IsDeleted);
    }
}

internal sealed class EmployeeExperienceConfiguration : IEntityTypeConfiguration<EmployeeExperience>
{
    public void Configure(EntityTypeBuilder<EmployeeExperience> b)
    {
        b.ToTable("EmployeeExperiences");
        b.HasKey(e => e.Id);
        b.Property(e => e.Type).IsRequired().HasMaxLength(100);
        b.Property(e => e.Company).IsRequired().HasMaxLength(200);
        b.Property(e => e.Designation).IsRequired().HasMaxLength(150);
        b.Property(e => e.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(e => e.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(e => !e.IsDeleted);
    }
}

internal sealed class EmployeeExpertiseConfiguration : IEntityTypeConfiguration<EmployeeExpertise>
{
    public void Configure(EntityTypeBuilder<EmployeeExpertise> b)
    {
        b.ToTable("EmployeeExpertise");
        b.HasKey(e => e.Id);
        b.Property(e => e.Domain).IsRequired().HasMaxLength(100);
        b.Property(e => e.Area).IsRequired().HasMaxLength(100);
        b.Property(e => e.Description).HasMaxLength(500);
        b.Property(e => e.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(e => e.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(e => !e.IsDeleted);
    }
}

internal sealed class EmployeeMembershipConfiguration : IEntityTypeConfiguration<EmployeeMembership>
{
    public void Configure(EntityTypeBuilder<EmployeeMembership> b)
    {
        b.ToTable("EmployeeMemberships");
        b.HasKey(m => m.Id);
        b.Property(m => m.Type).IsRequired().HasMaxLength(100);
        b.Property(m => m.Institute).IsRequired().HasMaxLength(200);
        b.Property(m => m.Title).IsRequired().HasMaxLength(200);
        b.Property(m => m.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(m => m.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(m => !m.IsDeleted);
    }
}

internal sealed class EmployeeAssetConfiguration : IEntityTypeConfiguration<EmployeeAsset>
{
    public void Configure(EntityTypeBuilder<EmployeeAsset> b)
    {
        b.ToTable("EmployeeAssets");
        b.HasKey(a => a.Id);
        b.Property(a => a.Type).IsRequired().HasMaxLength(100);
        b.Property(a => a.Status).IsRequired().HasMaxLength(50);
        b.Property(a => a.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(a => a.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(a => !a.IsDeleted);
    }
}

internal sealed class EmployeeAttachmentConfiguration : IEntityTypeConfiguration<EmployeeAttachment>
{
    public void Configure(EntityTypeBuilder<EmployeeAttachment> b)
    {
        b.ToTable("EmployeeAttachments");
        b.HasKey(a => a.Id);
        b.Property(a => a.Name).IsRequired().HasMaxLength(200);
        b.Property(a => a.FilePath).IsRequired().HasMaxLength(500);
        b.Property(a => a.Description).HasMaxLength(500);
        b.Property(a => a.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(a => a.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(a => !a.IsDeleted);
    }
}

internal sealed class EmployeeMiscConfiguration : IEntityTypeConfiguration<EmployeeMisc>
{
    public void Configure(EntityTypeBuilder<EmployeeMisc> b)
    {
        b.ToTable("EmployeeMiscActivities");
        b.HasKey(m => m.Id);
        b.Property(m => m.Activity).IsRequired().HasMaxLength(200);
        b.Property(m => m.Remarks).HasMaxLength(1000);
        b.Property(m => m.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(m => m.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(m => !m.IsDeleted);
    }
}
