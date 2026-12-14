using UsMecanic.Domain.Common;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Supprime un abonnement : par identifiant (administration) ou par endpoint (« Désactiver sur cet appareil »).</summary>
public sealed class DeletePushSubscription(IPushSubscriptionRepository repository)
{
    public async Task<Result<bool>> ExecuteAsync(Guid id, CancellationToken cancellationToken) =>
        await RemoveAsync(await repository.GetByIdAsync(id, cancellationToken), cancellationToken);

    public async Task<Result<bool>> ExecuteByEndpointAsync(string? endpoint, CancellationToken cancellationToken) =>
        await RemoveAsync(
            string.IsNullOrWhiteSpace(endpoint) ? null : await repository.GetByEndpointAsync(endpoint.Trim(), cancellationToken),
            cancellationToken);

    private async Task<Result<bool>> RemoveAsync(PushSubscription? subscription, CancellationToken cancellationToken)
    {
        if (subscription is null)
        {
            return Result<bool>.Failure(PushSubscriptionErrors.NotFound);
        }

        repository.Remove(subscription);
        await repository.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }
}
