using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Port de persistance des abonnements push.</summary>
public interface IPushSubscriptionRepository
{
    Task<PushSubscription?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<PushSubscription?> GetByEndpointAsync(string endpoint, CancellationToken cancellationToken);

    /// <summary>Abonnements triés par date de création.</summary>
    Task<IReadOnlyList<PushSubscription>> ListAsync(CancellationToken cancellationToken);

    void Add(PushSubscription subscription);

    void Remove(PushSubscription subscription);

    Task SaveChangesAsync(CancellationToken cancellationToken);
}
