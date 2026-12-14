using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Infrastructure.Persistence.Configurations;

internal sealed class PushSubscriptionConfiguration : IEntityTypeConfiguration<PushSubscription>
{
    public void Configure(EntityTypeBuilder<PushSubscription> builder)
    {
        builder.ToTable("push_subscriptions");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).ValueGeneratedNever();

        builder.Property(s => s.Endpoint).HasMaxLength(PushSubscription.MaxEndpointLength).IsRequired();
        builder.HasIndex(s => s.Endpoint).IsUnique();

        builder.Property(s => s.P256dh).HasMaxLength(PushSubscription.MaxKeyLength).IsRequired();
        builder.Property(s => s.Auth).HasMaxLength(PushSubscription.MaxKeyLength).IsRequired();
        builder.Property(s => s.Label).HasMaxLength(PushSubscription.MaxLabelLength);
        builder.Property(s => s.Browser).HasMaxLength(PushSubscription.MaxDeviceInfoLength);
        builder.Property(s => s.Os).HasMaxLength(PushSubscription.MaxDeviceInfoLength);
        builder.Property(s => s.UserId).HasMaxLength(PushSubscription.MaxUserIdLength);

        // Filtres : tableaux PostgreSQL (types d'événement en entiers, sociétés en uuid ; vide = toutes).
        builder.PrimitiveCollection(s => s.EventTypes);
        builder.PrimitiveCollection(s => s.CompanyIds);

        builder.Property(s => s.CreatedAt);
        builder.Property(s => s.UpdatedAt);
        builder.Property(s => s.LastSuccessAt);
    }
}
