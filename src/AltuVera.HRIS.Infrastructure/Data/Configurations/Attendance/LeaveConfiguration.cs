using AltuVera.HRIS.Domain.Entities.Attendance;
using AltuVera.HRIS.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Attendance;

public class LeaveConfiguration : IEntityTypeConfiguration<Leave>
{
    public void Configure(EntityTypeBuilder<Leave> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.LeaveDays).HasPrecision(5, 2);
        b.Property(x => x.Reason).HasMaxLength(1000);
        b.Property(x => x.RejectionReason).HasMaxLength(1000);
        b.Property(x => x.Status).HasConversion<int>();
        b.HasQueryFilter(x => !x.IsDeleted);

        b.HasOne(x => x.LeaveType)
         .WithMany()
         .HasForeignKey(x => x.LeaveTypeId)
         .OnDelete(DeleteBehavior.Restrict);
    }
}
