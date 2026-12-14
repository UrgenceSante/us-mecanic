using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Port d'envoi Web Push vers l'appareil d'un abonnement. N'écrit rien en base et ne lève pas pour un échec d'envoi.</summary>
public interface IPushSender
{
    Task<PushSendStatus> SendAsync(PushSubscription subscription, PushMessage message, CancellationToken cancellationToken);
}
