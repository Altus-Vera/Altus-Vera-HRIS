using AltuVera.HRIS.Domain.Entities.Employees;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Employees;

internal sealed class GradeConfiguration : IEntityTypeConfiguration<Grade>
{
    public void Configure(EntityTypeBuilder<Grade> b)
    {
        b.ToTable("Grades");
        b.HasKey(g => g.Id);
        b.Property(g => g.Name).IsRequired().HasMaxLength(150);
        b.Property(g => g.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(g => g.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(g => !g.IsDeleted);
    }
}
