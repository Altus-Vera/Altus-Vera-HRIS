using AltuVera.HRIS.Domain.Entities.Employees;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Employees;

internal sealed class DepartmentConfiguration : IEntityTypeConfiguration<Department>
{
    public void Configure(EntityTypeBuilder<Department> b)
    {
        b.ToTable("Departments");
        b.HasKey(d => d.Id);
        b.Property(d => d.Name).IsRequired().HasMaxLength(150);
        b.Property(d => d.CreatedBy).IsRequired().HasMaxLength(100);
        b.Property(d => d.UpdatedBy).HasMaxLength(100);
        b.HasQueryFilter(d => !d.IsDeleted);
    }
}
