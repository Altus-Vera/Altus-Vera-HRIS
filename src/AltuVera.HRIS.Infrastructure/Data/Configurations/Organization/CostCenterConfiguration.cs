using AltuVera.HRIS.Domain.Entities.Organization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Organization;

internal sealed class CostCenterConfiguration : IEntityTypeConfiguration<CostCenter>
{
    public void Configure(EntityTypeBuilder<CostCenter> builder)
    {
        builder.ToTable("CostCenters");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Code).IsRequired().HasMaxLength(20);
        builder.HasIndex(c => c.Code).IsUnique();
        builder.Property(c => c.Name).IsRequired().HasMaxLength(200);
        builder.Property(c => c.Description).HasMaxLength(500);
        builder.Property(c => c.CreatedBy).IsRequired().HasMaxLength(100);

        builder.HasOne(c => c.OrgUnit)
               .WithMany()
               .HasForeignKey(c => c.OrgUnitId)
               .OnDelete(DeleteBehavior.Restrict)
               .IsRequired(false);

        builder.HasQueryFilter(c => !c.IsDeleted);
    }
}
