using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.UnitTests.TestDoubles;

/// <summary>Faux port d'envoi push : renvoie l'issue configurée et mémorise les messages.</summary>
internal sealed class FakePushSender(PushSendStatus status = PushSendStatus.Success) : IPushSender
{
    public List<PushMessage> Sent { get; } = [];

    public Task<PushSendStatus> SendAsync(PushSubscription subscription, PushMessage message, CancellationToken cancellationToken)
    {
        Sent.Add(message);
        return Task.FromResult(status);
    }
}
