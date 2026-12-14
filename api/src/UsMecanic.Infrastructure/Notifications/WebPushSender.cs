using System.Net;
using System.Text.Json;
using Lib.Net.Http.WebPush;
using Lib.Net.Http.WebPush.Authentication;
using Microsoft.Extensions.Logging;
using UsMecanic.Application.Notifications;
using AppMessage = UsMecanic.Application.Notifications.PushMessage;
using DomainSubscription = UsMecanic.Domain.Notifications.PushSubscription;

namespace UsMecanic.Infrastructure.Notifications;

/// <summary>
/// Adaptateur Web Push (chiffrement aes128gcm, authentification VAPID) fondé sur Lib.Net.Http.WebPush.
/// Une seule relance en cas d'échec transitoire (réseau, 429, 5xx). 404 / 410 : abonnement expiré.
/// Les journaux ne contiennent ni l'endpoint ni les clés : seulement l'identifiant d'abonnement et le code de retour.
/// </summary>
internal sealed partial class WebPushSender : IPushSender
{
    private static readonly TimeSpan DefaultRetryDelay = TimeSpan.FromSeconds(2);

    private readonly PushServiceClient _client;
    private readonly VapidAuthentication? _vapid;
    private readonly ILogger<WebPushSender> _logger;
    private readonly TimeSpan _retryDelay;

    public WebPushSender(PushOptions options, ILogger<WebPushSender> logger)
        : this(options, logger, CreateHttpClient(), DefaultRetryDelay)
    {
    }

    internal WebPushSender(PushOptions options, ILogger<WebPushSender> logger, HttpClient httpClient, TimeSpan retryDelay)
    {
        ArgumentNullException.ThrowIfNull(options);
        _logger = logger;
        _retryDelay = retryDelay;
        _client = new PushServiceClient(httpClient) { AutoRetryAfter = false };
        if (options.IsEnabled && string.IsNullOrWhiteSpace(options.Contact))
        {
            LogMissingContact();
        }

        _vapid = options.IsEnabled
            ? new VapidAuthentication(options.PublicKey!.Trim(), options.PrivateKey!.Trim())
            {
                Subject = string.IsNullOrWhiteSpace(options.Contact) ? "mailto:contact@example.invalid" : options.Contact.Trim(),
            }
            : null;
    }

    public async Task<PushSendStatus> SendAsync(DomainSubscription subscription, AppMessage message, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(subscription);
        ArgumentNullException.ThrowIfNull(message);

        if (_vapid is null)
        {
            return PushSendStatus.Failed;
        }

        var target = new Lib.Net.Http.WebPush.PushSubscription { Endpoint = subscription.Endpoint };
        target.SetKey(PushEncryptionKeyName.P256DH, subscription.P256dh);
        target.SetKey(PushEncryptionKeyName.Auth, subscription.Auth);
        var payload = JsonSerializer.Serialize(new { title = message.Title, body = message.Body, url = message.Url, tag = message.Tag });
        var push = new Lib.Net.Http.WebPush.PushMessage(payload) { Urgency = PushMessageUrgency.Normal };

        var (status, code, transient) = await AttemptAsync(target, push, cancellationToken);
        if (transient)
        {
            await Task.Delay(_retryDelay, cancellationToken);
            (status, code, _) = await AttemptAsync(target, push, cancellationToken);
        }

        if (status == PushSendStatus.Expired)
        {
            LogExpired(subscription.Id, code);
        }
        else if (status == PushSendStatus.Failed)
        {
            LogFailed(subscription.Id, code);
        }

        return status;
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "Push:Contact absent : un contact générique est utilisé pour VAPID, configurez un mailto: du service.")]
    private partial void LogMissingContact();

    [LoggerMessage(Level = LogLevel.Information, Message = "Push {SubscriptionId} : abonnement expiré (code {StatusCode}).")]
    private partial void LogExpired(Guid subscriptionId, int statusCode);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Push {SubscriptionId} : échec (code {StatusCode}).")]
    private partial void LogFailed(Guid subscriptionId, int statusCode);

    private static HttpClient CreateHttpClient() =>
        new(new SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(5) }) { Timeout = TimeSpan.FromSeconds(15) };

    private async Task<(PushSendStatus Status, int Code, bool Transient)> AttemptAsync(Lib.Net.Http.WebPush.PushSubscription target, Lib.Net.Http.WebPush.PushMessage push, CancellationToken cancellationToken)
    {
        try
        {
            await _client.RequestPushMessageDeliveryAsync(target, push, _vapid, cancellationToken);
            return (PushSendStatus.Success, (int)HttpStatusCode.Created, false);
        }
        catch (PushServiceClientException ex) when (ex.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Gone)
        {
            return (PushSendStatus.Expired, (int)ex.StatusCode, false);
        }
        catch (PushServiceClientException ex)
        {
            var code = (int)ex.StatusCode;
            return (PushSendStatus.Failed, code, code is 429 or >= 500);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !cancellationToken.IsCancellationRequested)
        {
            return (PushSendStatus.Failed, 0, true);
        }
    }
}
