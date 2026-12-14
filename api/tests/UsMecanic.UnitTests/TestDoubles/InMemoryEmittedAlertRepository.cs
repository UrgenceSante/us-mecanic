using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.UnitTests.TestDoubles;

/// <summary>Journal des alertes en mémoire, avec la même unicité (type, objet) que la base.</summary>
internal sealed class InMemoryEmittedAlertRepository : IEmittedAlertRepository
{
    public List<EmittedAlert> Saved { get; } = [];

    public bool Fails { get; set; }

    public Task<bool> TryRecordAsync(EmittedAlert alert, CancellationToken cancellationToken)
    {
        if (Fails)
        {
            throw new InvalidOperationException("Journal indisponible");
        }

        if (Saved.Exists(a => a.EventType == alert.EventType && a.ObjectId == alert.ObjectId))
        {
            return Task.FromResult(false);
        }

        Saved.Add(alert);
        return Task.FromResult(true);
    }

    public Task<int> PurgeEmittedBeforeAsync(DateTimeOffset cutoff, IReadOnlyCollection<Guid> keepObjectIds, CancellationToken cancellationToken) =>
        Task.FromResult(Saved.RemoveAll(a => a.EmittedAt < cutoff && !keepObjectIds.Contains(a.ObjectId)));
}
