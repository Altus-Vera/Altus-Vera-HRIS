using AltuVera.HRIS.Domain.Entities.Organization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Organization;

internal sealed class OrgUnitConfiguration : IEntityTypeConfiguration<OrgUnit>
{
    public void Configure(EntityTypeBuilder<OrgUnit> builder)
    {
        builder.ToTable("OrgUnits");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Name).IsRequired().HasMaxLength(200);
        builder.Property(o => o.Abbreviation).IsRequired().HasMaxLength(50);
        builder.Property(o => o.Address).HasMaxLength(500);
        builder.Property(o => o.PhoneNo).HasMaxLength(50);
        builder.Property(o => o.FaxNo).HasMaxLength(50);
        builder.Property(o => o.Email).HasMaxLength(200);
        builder.Property(o => o.CreatedBy).IsRequired().HasMaxLength(100);

        builder.HasOne(o => o.Parent)
               .WithMany(o => o.Children)
               .HasForeignKey(o => o.ParentOrgUnitId)
               .OnDelete(DeleteBehavior.Restrict)
               .IsRequired(false);

        builder.HasOne(o => o.Level)
               .WithMany(l => l.OrgUnits)
               .HasForeignKey(o => o.OrgUnitLevelId)
               .OnDelete(DeleteBehavior.Restrict)
               .IsRequired(false);

        builder.HasOne(o => o.Location)
               .WithMany(l => l.OrgUnits)
               .HasForeignKey(o => o.LocationId)
               .OnDelete(DeleteBehavior.Restrict)
               .IsRequired(false);

        builder.HasQueryFilter(o => !o.IsDeleted);
    }
}
