using AltuVera.HRIS.Domain.Entities.Lifecycle;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AltuVera.HRIS.Infrastructure.Data.Configurations.Lifecycle;

public class LifecycleReasonConfiguration : IEntityTypeConfiguration<LifecycleReason>
{
    public void Configure(EntityTypeBuilder<LifecycleReason> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class LifecycleApplicationTypeConfiguration : IEntityTypeConfiguration<LifecycleApplicationType>
{
    public void Configure(EntityTypeBuilder<LifecycleApplicationType> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.HasQueryFilter(x => !x.IsDeleted);

        b.HasMany(x => x.Fields)
            .WithOne()
            .HasForeignKey(x => x.TypeId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasMany(x => x.Reasons)
            .WithOne()
            .HasForeignKey(x => x.TypeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class LifecycleApplicationTypeFieldConfiguration : IEntityTypeConfiguration<LifecycleApplicationTypeField>
{
    public void Configure(EntityTypeBuilder<LifecycleApplicationTypeField> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.FieldName).HasMaxLength(100).IsRequired();
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}

public class LifecycleApplicationTypeReasonConfiguration : IEntityTypeConfiguration<LifecycleApplicationTypeReason>
{
    public void Configure(EntityTypeBuilder<LifecycleApplicationTypeReason> b)
    {
        b.HasKey(x => x.Id);
        b.HasQueryFilter(x => !x.IsDeleted);

        b.HasOne(x => x.Reason)
            .WithMany()
            .HasForeignKey(x => x.ReasonId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class LifecycleApplicationConfiguration : IEntityTypeConfiguration<LifecycleApplication>
{
    public void Configure(EntityTypeBuilder<LifecycleApplication> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Notes).HasMaxLength(2000);
        b.Property(x => x.ApprovedBy).HasMaxLength(200);
        b.Property(x => x.RejectionReason).HasMaxLength(1000);
        b.Property(x => x.Status).HasConversion<int>();
        b.HasQueryFilter(x => !x.IsDeleted);

        b.HasMany(x => x.Changes)
            .WithOne()
            .HasForeignKey(x => x.ApplicationId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class LifecycleApplicationChangeConfiguration : IEntityTypeConfiguration<LifecycleApplicationChange>
{
    public void Configure(EntityTypeBuilder<LifecycleApplicationChange> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.FieldName).HasMaxLength(100).IsRequired();
        b.Property(x => x.OldValue).HasMaxLength(500);
        b.Property(x => x.NewValue).HasMaxLength(500);
        b.HasQueryFilter(x => !x.IsDeleted);
    }
}
