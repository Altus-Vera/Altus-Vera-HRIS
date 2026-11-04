using AltuVera.HRIS.Domain.Entities.Attendance;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Attendance;

public class ShiftScheduleConfiguration : IEntityTypeConfiguration<ShiftSchedule>
{
    public void Configure(EntityTypeBuilder<ShiftSchedule> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.Property(x => x.Description).HasMaxLength(500);
        b.HasQueryFilter(x => !x.IsDeleted);

        b.HasMany(x => x.Entries)
         .WithOne()
         .HasForeignKey(e => e.ShiftScheduleId)
         .OnDelete(DeleteBehavior.Cascade);
    }
}

public class ShiftEntryConfiguration : IEntityTypeConfiguration<ShiftEntry>
{
    public void Configure(EntityTypeBuilder<ShiftEntry> b)
    {
        b.HasKey(x => x.Id);
        b.HasQueryFilter(x => !x.IsDeleted);
        b.Property(x => x.Duration).HasPrecision(5, 2);
    }
}
