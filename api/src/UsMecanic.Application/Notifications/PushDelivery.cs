using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>
/// Envoie un message à un abonnement et en tire les conséquences : date du dernier succès mise à jour,
/// abonnement supprimé quand il est expiré (404 / 410).
/// </summary>
public sealed class PushDelivery(IPushSender sender, IPushSubscriptionRepository repository, TimeProvider clock)
{
    public async Task<PushSendStatus> DeliverAsync(PushSubscription subscription, PushMessage message, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(subscription);
        var status = await sender.SendAsync(subscription, message, cancellationToken);
        switch (status)
        {
            case PushSendStatus.Success:
                subscription.RecordSuccess(clock.GetUtcNow());
                await repository.SaveChangesAsync(cancellationToken);
                break;
            case PushSendStatus.Expired:
                repository.Remove(subscription);
                await repository.SaveChangesAsync(cancellationToken);
                break;
        }

        return status;
    }
}
