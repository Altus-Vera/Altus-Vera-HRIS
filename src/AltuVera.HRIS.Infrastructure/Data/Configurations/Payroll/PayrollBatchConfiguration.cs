using AltuVera.HRIS.Domain.Entities.Payroll;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Payroll;

internal sealed class PayrollBatchConfiguration : IEntityTypeConfiguration<PayrollBatch>
{
    public void Configure(EntityTypeBuilder<PayrollBatch> builder)
    {
        builder.ToTable("PayrollBatches");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.BatchNumber).IsRequired().HasMaxLength(20);
        builder.HasIndex(b => b.BatchNumber).IsUnique();
        builder.Property(b => b.TotalGross).HasPrecision(18, 2);
        builder.Property(b => b.TotalDeductions).HasPrecision(18, 2);
        builder.Property(b => b.TotalNet).HasPrecision(18, 2);
        builder.Property(b => b.CreatedBy).IsRequired().HasMaxLength(100);
        builder.HasQueryFilter(b => !b.IsDeleted);
    }
}
