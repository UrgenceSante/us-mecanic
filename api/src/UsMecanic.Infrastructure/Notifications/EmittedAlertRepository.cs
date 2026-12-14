using Microsoft.EntityFrameworkCore;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;
using UsMecanic.Infrastructure.Persistence;

namespace UsMecanic.Infrastructure.Notifications;

internal sealed class EmittedAlertRepository(UsMecanicDbContext db) : IEmittedAlertRepository
{
    public async Task<bool> TryRecordAsync(EmittedAlert alert, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(alert);

        // Insertion atomique : la contrainte unique (type, objet) départage deux traitements concurrents.
        var eventType = alert.EventType.ToString();
        var inserted = await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            INSERT INTO emitted_alerts (id, event_type, object_id, vehicle_id, emitted_at)
            VALUES ({alert.Id}, {eventType}, {alert.ObjectId}, {alert.VehicleId}, {alert.EmittedAt})
            ON CONFLICT (event_type, object_id) DO NOTHING
            """,
            cancellationToken);
        return inserted > 0;
    }

    public Task<int> PurgeEmittedBeforeAsync(DateTimeOffset cutoff, IReadOnlyCollection<Guid> keepObjectIds, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(keepObjectIds);

        var keep = keepObjectIds.ToArray();
        return db.EmittedAlerts.Where(a => a.EmittedAt < cutoff && !keep.Contains(a.ObjectId)).ExecuteDeleteAsync(cancellationToken);
    }
}
