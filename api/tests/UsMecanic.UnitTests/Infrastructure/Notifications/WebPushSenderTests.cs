using System.Net;
using System.Security.Cryptography;
using Microsoft.Extensions.Logging;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;
using UsMecanic.Infrastructure.Notifications;
using UsMecanic.UnitTests.TestDoubles;

namespace UsMecanic.UnitTests.Infrastructure.Notifications;

public sealed class WebPushSenderTests : IDisposable
{
    private const string Endpoint = "https://push.example.test/secret-endpoint-token";

    private readonly StubHandler _handler = new();
    private readonly HttpClient _http;
    private readonly ListLogger _logger = new();

    public WebPushSenderTests() => _http = new HttpClient(_handler);

    public void Dispose() => _http.Dispose();

    private static string Base64Url(byte[] bytes) => Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] PublicPoint(ECParameters p) => [0x04, .. p.Q.X!, .. p.Q.Y!];

    private static PushOptions NewOptions()
    {
        using var key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
        var p = key.ExportParameters(true);
        return new PushOptions { PublicKey = Base64Url(PublicPoint(p)), PrivateKey = Base64Url(p.D!), Contact = "mailto:test@example.test" };
    }

    private static PushSubscription NewSubscription()
    {
        using var device = ECDsa.Create(ECCurve.NamedCurves.nistP256);
        var p = device.ExportParameters(false);
        var details = new PushSubscriptionDetails(Endpoint, Base64Url(PublicPoint(p)), Base64Url(RandomNumberGenerator.GetBytes(16)), null, null, null);
        return PushSubscription.Create(details, null, FixedClock.Default).Value;
    }

    private WebPushSender Sender() => new(NewOptions(), _logger, _http, TimeSpan.Zero);

    private static PushMessage Message => new("Titre", "Corps", "/vehicules/1", "tag");

    [Fact]
    public async Task Un_envoi_accepte_renvoie_succes_avec_une_authentification_vapid()
    {
        _handler.Enqueue(HttpStatusCode.Created);

        var status = await Sender().SendAsync(NewSubscription(), Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Success, status);
        var request = Assert.Single(_handler.Requests);
        Assert.Equal(Endpoint, request.Uri);
        Assert.Contains("vapid", request.Authorization, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("aes128gcm", request.ContentEncoding, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(HttpStatusCode.NotFound)]
    [InlineData(HttpStatusCode.Gone)]
    public async Task Un_abonnement_inconnu_du_service_push_est_expire_sans_relance(HttpStatusCode code)
    {
        _handler.Enqueue(code);

        var status = await Sender().SendAsync(NewSubscription(), Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Expired, status);
        Assert.Single(_handler.Requests);
    }

    [Fact]
    public async Task Un_echec_transitoire_est_relance_une_seule_fois_puis_reussit()
    {
        _handler.Enqueue(HttpStatusCode.ServiceUnavailable);
        _handler.Enqueue(HttpStatusCode.Created);

        var status = await Sender().SendAsync(NewSubscription(), Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Success, status);
        Assert.Equal(2, _handler.Requests.Count);
    }

    [Fact]
    public async Task Deux_echecs_transitoires_donnent_un_echec_apres_une_seule_relance()
    {
        _handler.Enqueue(HttpStatusCode.InternalServerError);
        _handler.Enqueue(HttpStatusCode.TooManyRequests);

        var status = await Sender().SendAsync(NewSubscription(), Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Failed, status);
        Assert.Equal(2, _handler.Requests.Count);
    }

    [Fact]
    public async Task Un_429_avec_retry_after_n_est_pas_relance_plus_d_une_fois()
    {
        _handler.Enqueue(HttpStatusCode.TooManyRequests, retryAfterSeconds: 1);
        _handler.Enqueue(HttpStatusCode.TooManyRequests, retryAfterSeconds: 1);

        var status = await Sender().SendAsync(NewSubscription(), Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Failed, status);
        Assert.Equal(2, _handler.Requests.Count);
    }

    [Fact]
    public void Sans_contact_un_avertissement_est_journalise()
    {
        var options = new PushOptions { PublicKey = NewOptions().PublicKey, PrivateKey = NewOptions().PrivateKey };

        _ = new WebPushSender(options, _logger, _http, TimeSpan.Zero);

        Assert.Contains(_logger.Lines, l => l.Contains("Push:Contact", StringComparison.Ordinal));
    }

    [Fact]
    public async Task Une_erreur_reseau_est_relancee_une_fois()
    {
        _handler.EnqueueFailure();
        _handler.Enqueue(HttpStatusCode.Created);

        var status = await Sender().SendAsync(NewSubscription(), Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Success, status);
        Assert.Equal(2, _handler.Requests.Count);
    }

    [Fact]
    public async Task Un_refus_definitif_n_est_pas_relance()
    {
        _handler.Enqueue(HttpStatusCode.BadRequest);

        var status = await Sender().SendAsync(NewSubscription(), Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Failed, status);
        Assert.Single(_handler.Requests);
    }

    [Fact]
    public async Task Les_journaux_ne_contiennent_ni_l_endpoint_ni_les_cles()
    {
        _handler.Enqueue(HttpStatusCode.Gone);
        var subscription = NewSubscription();
        _handler.Enqueue(HttpStatusCode.BadRequest);

        await Sender().SendAsync(subscription, Message, CancellationToken.None);
        await Sender().SendAsync(subscription, Message, CancellationToken.None);

        Assert.NotEmpty(_logger.Lines);
        Assert.All(_logger.Lines, line =>
        {
            Assert.DoesNotContain("secret-endpoint-token", line, StringComparison.Ordinal);
            Assert.DoesNotContain(subscription.P256dh, line, StringComparison.Ordinal);
            Assert.DoesNotContain(subscription.Auth, line, StringComparison.Ordinal);
            Assert.Contains(subscription.Id.ToString(), line, StringComparison.Ordinal);
        });
    }

    private sealed record Captured(string Uri, string Authorization, string ContentEncoding);

    private sealed class StubHandler : HttpMessageHandler
    {
        private readonly Queue<(HttpStatusCode? Code, int? RetryAfter)> _responses = new();

        public List<Captured> Requests { get; } = [];

        public void Enqueue(HttpStatusCode code, int? retryAfterSeconds = null) => _responses.Enqueue((code, retryAfterSeconds));

        public void EnqueueFailure() => _responses.Enqueue((null, null));

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(new Captured(
                request.RequestUri!.ToString(),
                request.Headers.Authorization?.ToString() ?? string.Empty,
                string.Join(',', request.Content?.Headers.ContentEncoding ?? [])));
            var (code, retryAfter) = _responses.Dequeue();
            if (code is null)
            {
                throw new HttpRequestException("réseau indisponible");
            }

            var response = new HttpResponseMessage(code.Value);
            if (retryAfter is not null)
            {
                response.Headers.RetryAfter = new System.Net.Http.Headers.RetryConditionHeaderValue(TimeSpan.FromSeconds(retryAfter.Value));
            }

            return Task.FromResult(response);
        }
    }

    private sealed class ListLogger : ILogger<WebPushSender>
    {
        public List<string> Lines { get; } = [];

        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) =>
            Lines.Add(formatter(state, exception));
    }
}
