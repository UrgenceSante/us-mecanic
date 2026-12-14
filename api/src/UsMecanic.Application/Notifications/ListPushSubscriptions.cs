namespace UsMecanic.Application.Notifications;

/// <summary>Liste les abonnements (administration), sans endpoint ni clés.</summary>
public sealed class ListPushSubscriptions(IPushSubscriptionRepository repository)
{
    public async Task<IReadOnlyList<PushSubscriptionDto>> ExecuteAsync(CancellationToken cancellationToken)
    {
        var subscriptions = await repository.ListAsync(cancellationToken);
        return [.. subscriptions.Select(PushSubscriptionDto.From)];
    }
}
