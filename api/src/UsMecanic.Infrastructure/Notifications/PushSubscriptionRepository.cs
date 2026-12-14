using Microsoft.EntityFrameworkCore;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;
using UsMecanic.Infrastructure.Persistence;

namespace UsMecanic.Infrastructure.Notifications;

internal sealed class PushSubscriptionRepository(UsMecanicDbContext db) : IPushSubscriptionRepository
{
    public Task<PushSubscription?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.PushSubscriptions.FirstOrDefaultAsync(s => s.Id == id, cancellationToken);

    public Task<PushSubscription?> GetByEndpointAsync(string endpoint, CancellationToken cancellationToken) =>
        db.PushSubscriptions.FirstOrDefaultAsync(s => s.Endpoint == endpoint, cancellationToken);

    public async Task<IReadOnlyList<PushSubscription>> ListAsync(CancellationToken cancellationToken) =>
        await db.PushSubscriptions.AsNoTracking().OrderBy(s => s.CreatedAt).ThenBy(s => s.Id).ToListAsync(cancellationToken);

    public void Add(PushSubscription subscription) => db.PushSubscriptions.Add(subscription);

    public void Remove(PushSubscription subscription) => db.PushSubscriptions.Remove(subscription);

    public Task SaveChangesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
