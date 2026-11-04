using AltuVera.HRIS.Domain.Entities.Organization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Organization;

internal sealed class LocationConfiguration : IEntityTypeConfiguration<Location>
{
    public void Configure(EntityTypeBuilder<Location> builder)
    {
        builder.ToTable("Locations");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Name).IsRequired().HasMaxLength(200);
        builder.Property(l => l.CreatedBy).IsRequired().HasMaxLength(100);

        builder.HasOne(l => l.Country)
               .WithMany(c => c.Locations)
               .HasForeignKey(l => l.CountryId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasQueryFilter(l => !l.IsDeleted);
    }
}
