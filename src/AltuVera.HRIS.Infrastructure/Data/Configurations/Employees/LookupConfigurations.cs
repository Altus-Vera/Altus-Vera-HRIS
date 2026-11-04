using AltuVera.HRIS.Domain.Entities.Employees;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Employees;

internal sealed class EmployeeCategoryConfiguration : IEntityTypeConfiguration<EmployeeCategory>
{
    public void Configure(EntityTypeBuilder<EmployeeCategory> b)
    {
        b.ToTable("EmployeeCategories");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class RaceConfiguration : IEntityTypeConfiguration<Race>
{
    public void Configure(EntityTypeBuilder<Race> b)
    {
        b.ToTable("Races");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(100);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class ReligionConfiguration : IEntityTypeConfiguration<Religion>
{
    public void Configure(EntityTypeBuilder<Religion> b)
    {
        b.ToTable("Religions");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(100);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class RelationshipConfiguration : IEntityTypeConfiguration<Relationship>
{
    public void Configure(EntityTypeBuilder<Relationship> b)
    {
        b.ToTable("Relationships");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(100);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class ExpertiseDomainConfiguration : IEntityTypeConfiguration<ExpertiseDomain>
{
    public void Configure(EntityTypeBuilder<ExpertiseDomain> b)
    {
        b.ToTable("ExpertiseDomains");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class MembershipTypeConfiguration : IEntityTypeConfiguration<MembershipType>
{
    public void Configure(EntityTypeBuilder<MembershipType> b)
    {
        b.ToTable("MembershipTypes");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class QualificationTypeConfiguration : IEntityTypeConfiguration<QualificationType>
{
    public void Configure(EntityTypeBuilder<QualificationType> b)
    {
        b.ToTable("QualificationTypes");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class QualificationStatusConfiguration : IEntityTypeConfiguration<QualificationStatus>
{
    public void Configure(EntityTypeBuilder<QualificationStatus> b)
    {
        b.ToTable("QualificationStatuses");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class RecreationalActivityCategoryConfiguration : IEntityTypeConfiguration<RecreationalActivityCategory>
{
    public void Configure(EntityTypeBuilder<RecreationalActivityCategory> b)
    {
        b.ToTable("RecreationalActivityCategories");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class TaxTableConfiguration : IEntityTypeConfiguration<TaxTable>
{
    public void Configure(EntityTypeBuilder<TaxTable> b)
    {
        b.ToTable("TaxTables");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class MemberStatusDescriptionConfiguration : IEntityTypeConfiguration<MemberStatusDescription>
{
    public void Configure(EntityTypeBuilder<MemberStatusDescription> b)
    {
        b.ToTable("MemberStatusDescriptions");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(200);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class EmployeeAssetTypeConfiguration : IEntityTypeConfiguration<EmployeeAssetType>
{
    public void Configure(EntityTypeBuilder<EmployeeAssetType> b)
    {
        b.ToTable("EmployeeAssetTypes");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class EmployeeRequestTypeConfiguration : IEntityTypeConfiguration<EmployeeRequestType>
{
    public void Configure(EntityTypeBuilder<EmployeeRequestType> b)
    {
        b.ToTable("EmployeeRequestTypes");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class MembershipInstituteConfiguration : IEntityTypeConfiguration<MembershipInstitute>
{
    public void Configure(EntityTypeBuilder<MembershipInstitute> b)
    {
        b.ToTable("MembershipInstitutes");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(200);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class CurrencyConfiguration : IEntityTypeConfiguration<Currency>
{
    public void Configure(EntityTypeBuilder<Currency> b)
    {
        b.ToTable("Currencies");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(100);
        b.Property(x => x.Code).IsRequired().HasMaxLength(10);
        b.HasIndex(x => x.Code).IsUnique();
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class JobTaskConfiguration : IEntityTypeConfiguration<JobTask>
{
    public void Configure(EntityTypeBuilder<JobTask> b)
    {
        b.ToTable("JobTasks");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(200);
        b.Property(x => x.ShortCode).HasMaxLength(20);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class OccupationalGradeDescriptionConfiguration : IEntityTypeConfiguration<OccupationalGradeDescription>
{
    public void Configure(EntityTypeBuilder<OccupationalGradeDescription> b)
    {
        b.ToTable("OccupationalGradeDescriptions");
        b.HasKey(x => x.Id);
        b.Property(x => x.Code).IsRequired().HasMaxLength(20);
        b.Property(x => x.Name).IsRequired().HasMaxLength(200);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class BenefitTypeConfiguration : IEntityTypeConfiguration<BenefitType>
{
    public void Configure(EntityTypeBuilder<BenefitType> b)
    {
        b.ToTable("BenefitTypes");
        b.HasKey(x => x.Id);
        b.Property(x => x.Code).IsRequired().HasMaxLength(20);
        b.Property(x => x.Name).IsRequired().HasMaxLength(200);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class QualificationMasterConfiguration : IEntityTypeConfiguration<QualificationMaster>
{
    public void Configure(EntityTypeBuilder<QualificationMaster> b)
    {
        b.ToTable("QualificationsMaster");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(200);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

internal sealed class RecreationalActivityConfiguration : IEntityTypeConfiguration<RecreationalActivity>
{
    public void Configure(EntityTypeBuilder<RecreationalActivity> b)
    {
        b.ToTable("RecreationalActivities");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(200);
        b.Property(x => x.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(x => x.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}
