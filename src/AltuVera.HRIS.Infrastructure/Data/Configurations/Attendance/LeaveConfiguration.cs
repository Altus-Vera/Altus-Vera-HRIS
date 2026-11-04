using AltuVera.HRIS.Domain.Entities.Attendance;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Attendance;

internal sealed class LeaveConfiguration : IEntityTypeConfiguration<Leave>
{
    public void Configure(EntityTypeBuilder<Leave> builder)
    {
        builder.ToTable("Leaves");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Reason).HasMaxLength(1000);
        builder.Property(l => l.RejectionReason).HasMaxLength(500);
        builder.Property(l => l.ApprovedByUserId).HasMaxLength(450);
        builder.Property(l => l.Days).HasPrecision(5, 1);
        builder.Property(l => l.CreatedBy).IsRequired().HasMaxLength(100);
        builder.HasQueryFilter(l => !l.IsDeleted);
    }
}
