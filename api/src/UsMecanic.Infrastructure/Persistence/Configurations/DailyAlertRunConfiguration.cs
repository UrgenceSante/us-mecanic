using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Infrastructure.Persistence.Configurations;

internal sealed class DailyAlertRunConfiguration : IEntityTypeConfiguration<DailyAlertRun>
{
    public void Configure(EntityTypeBuilder<DailyAlertRun> builder)
    {
        builder.ToTable("daily_alert_runs");

        // La date métier est la clé : une seule exécution par jour, même avec deux instances.
        builder.HasKey(r => r.BusinessDate);
        builder.Property(r => r.BusinessDate).ValueGeneratedNever();
        builder.Property(r => r.StartedAt);
        builder.Property(r => r.FinishedAt);
        builder.Property(r => r.AlertCount);
    }
}
