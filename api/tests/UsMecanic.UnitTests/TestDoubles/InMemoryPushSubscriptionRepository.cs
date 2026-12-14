using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.UnitTests.TestDoubles;

/// <summary>Dépôt en mémoire des abonnements push : les ajouts ne sont visibles qu'après SaveChangesAsync.</summary>
internal sealed class InMemoryPushSubscriptionRepository : IPushSubscriptionRepository
{
    private readonly List<PushSubscription> _pending = [];
    private readonly List<PushSubscription> _removed = [];

    public List<PushSubscription> Saved { get; } = [];

    public int SaveCount { get; private set; }

    public Task<PushSubscription?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Saved.Find(s => s.Id == id));

    public Task<PushSubscription?> GetByEndpointAsync(string endpoint, CancellationToken cancellationToken) =>
        Task.FromResult(Saved.Find(s => s.Endpoint == endpoint));

    public Task<IReadOnlyList<PushSubscription>> ListAsync(CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<PushSubscription>>([.. Saved.OrderBy(s => s.CreatedAt)]);

    public void Add(PushSubscription subscription) => _pending.Add(subscription);

    public void Remove(PushSubscription subscription) => _removed.Add(subscription);

    public Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        Saved.AddRange(_pending);
        _pending.Clear();
        Saved.RemoveAll(_removed.Contains);
        _removed.Clear();
        SaveCount++;
        return Task.CompletedTask;
    }
}
