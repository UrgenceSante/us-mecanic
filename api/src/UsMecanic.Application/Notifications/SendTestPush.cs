using UsMecanic.Domain.Common;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Envoie « Notification de test » à l'appareil identifié par son endpoint.</summary>
public sealed class SendTestPush(IPushSubscriptionRepository repository, PushDelivery delivery, PushOptions options)
{
    public const string Title = "Notification de test";

    public async Task<Result<bool>> ExecuteAsync(string? endpoint, CancellationToken cancellationToken)
    {
        if (!options.IsEnabled)
        {
            return Result<bool>.Failure(PushSubscriptionErrors.Disabled);
        }

        var subscription = string.IsNullOrWhiteSpace(endpoint)
            ? null
            : await repository.GetByEndpointAsync(endpoint.Trim(), cancellationToken);
        if (subscription is null)
        {
            return Result<bool>.Failure(PushSubscriptionErrors.NotFound);
        }

        var status = await delivery.DeliverAsync(subscription, new PushMessage(Title, "Les notifications fonctionnent sur cet appareil.", "/", "test"), cancellationToken);
        return status switch
        {
            PushSendStatus.Success => Result<bool>.Success(true),
            PushSendStatus.Expired => Result<bool>.Failure(PushSubscriptionErrors.Expired),
            _ => Result<bool>.Failure(PushSubscriptionErrors.DeliveryFailed),
        };
    }
}
