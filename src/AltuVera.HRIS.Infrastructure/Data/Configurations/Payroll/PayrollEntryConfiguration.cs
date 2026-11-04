using AltuVera.HRIS.Domain.Entities.Payroll;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Payroll;

internal sealed class PayrollEntryConfiguration : IEntityTypeConfiguration<PayrollEntry>
{
    public void Configure(EntityTypeBuilder<PayrollEntry> builder)
    {
        builder.ToTable("PayrollEntries");
        builder.HasKey(p => p.Id);

        foreach (var prop in new[]
        {
            nameof(PayrollEntry.BasicSalary), nameof(PayrollEntry.TotalAllowances),
            nameof(PayrollEntry.GrossSalary),  nameof(PayrollEntry.TotalDeductions),
            nameof(PayrollEntry.NetSalary),    nameof(PayrollEntry.EPFEmployee),
            nameof(PayrollEntry.EPFEmployer),  nameof(PayrollEntry.ETF),
            nameof(PayrollEntry.IncomeTax),    nameof(PayrollEntry.OvertimePay),
            nameof(PayrollEntry.NoPayDeduction), nameof(PayrollEntry.LoanDeduction),
            nameof(PayrollEntry.AdvanceDeduction)
        })
        {
            builder.Property(prop).HasPrecision(18, 2);
        }

        builder.HasOne(p => p.PayrollBatch)
               .WithMany(b => b.Entries)
               .HasForeignKey(p => p.PayrollBatchId)
               .OnDelete(DeleteBehavior.Cascade);

        builder.HasQueryFilter(p => !p.IsDeleted);
    }
}
