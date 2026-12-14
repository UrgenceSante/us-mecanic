using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Infrastructure.Persistence.Configurations;

internal sealed class EmittedAlertConfiguration : IEntityTypeConfiguration<EmittedAlert>
{
    public void Configure(EntityTypeBuilder<EmittedAlert> builder)
    {
        builder.ToTable("emitted_alerts");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedNever();

        builder.Property(a => a.EventType).HasConversion<string>().HasMaxLength(30);
        builder.Property(a => a.ObjectId);
        builder.Property(a => a.VehicleId);
        builder.Property(a => a.EmittedAt);

        // Garantit « jamais deux alertes pour le même objet dans le même état ».
        builder.HasIndex(a => new { a.EventType, a.ObjectId }).IsUnique();

        // Purge par ancienneté (conservation 13 mois).
        builder.HasIndex(a => a.EmittedAt);
    }
}
