using UsMecanic.Domain.Common;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Retrouve l'abonnement de l'appareil courant à partir de son endpoint.</summary>
public sealed class GetDevicePushSubscription(IPushSubscriptionRepository repository)
{
    public async Task<Result<PushSubscriptionDto>> ExecuteAsync(string? endpoint, CancellationToken cancellationToken)
    {
        var subscription = string.IsNullOrWhiteSpace(endpoint)
            ? null
            : await repository.GetByEndpointAsync(endpoint.Trim(), cancellationToken);
        return subscription is null
            ? Result<PushSubscriptionDto>.Failure(PushSubscriptionErrors.NotFound)
            : Result<PushSubscriptionDto>.Success(PushSubscriptionDto.From(subscription));
    }
}
