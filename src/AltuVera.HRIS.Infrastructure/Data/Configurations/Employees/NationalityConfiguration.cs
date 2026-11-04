using AltuVera.HRIS.Domain.Entities.Employees;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Employees;

internal sealed class NationalityConfiguration : IEntityTypeConfiguration<Nationality>
{
    public void Configure(EntityTypeBuilder<Nationality> b)
    {
        b.ToTable("Nationalities");
        b.HasKey(n => n.Id);
        b.Property(n => n.Name).IsRequired().HasMaxLength(100);
        b.Property(n => n.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(n => n.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(n => !n.IsDeleted);
    }
}
