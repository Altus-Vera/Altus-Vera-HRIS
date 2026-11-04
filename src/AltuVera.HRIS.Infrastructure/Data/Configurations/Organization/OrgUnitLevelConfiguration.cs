using AltuVera.HRIS.Domain.Entities.Organization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Organization;

internal sealed class OrgUnitLevelConfiguration : IEntityTypeConfiguration<OrgUnitLevel>
{
    public void Configure(EntityTypeBuilder<OrgUnitLevel> builder)
    {
        builder.ToTable("OrgUnitLevels");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Name).IsRequired().HasMaxLength(100);
        builder.HasIndex(l => l.LevelId).IsUnique();
        builder.Property(l => l.CreatedBy).IsRequired().HasMaxLength(100);
        builder.HasQueryFilter(l => !l.IsDeleted);
    }
}
