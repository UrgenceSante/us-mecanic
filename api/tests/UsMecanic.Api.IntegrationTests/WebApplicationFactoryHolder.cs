using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Api.IntegrationTests;

/// <summary>API de test avec des clés VAPID configurées, sur la même base que la fabrique d'origine.</summary>
internal sealed class WebApplicationFactoryHolder : IDisposable
{
    public const string PublicKey = "cle-publique-de-test";

    private readonly WebApplicationFactory<Program> _factory;

    public WebApplicationFactoryHolder(ApiFactory factory)
    {
        _factory = factory.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Push:PublicKey", PublicKey);
            builder.UseSetting("Push:PrivateKey", "cle-privee-de-test");
            builder.UseSetting("Push:Contact", "mailto:test@example.test");
            builder.ConfigureServices(services => services.Replace(ServiceDescriptor.Singleton<IPushSender>(Sender)));
        });
        Client = CreateClientWithUser(_factory);
        Anonymous = _factory.CreateClient();
    }

    public StubPushSender Sender { get; } = new();

    public HttpClient Client { get; }

    public HttpClient Anonymous { get; }

    public void Dispose()
    {
        Client.Dispose();
        Anonymous.Dispose();
        _factory.Dispose();
    }

    private static HttpClient CreateClientWithUser(WebApplicationFactory<Program> factory)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(ApiFactory.UserHeader, "testeur");
        return client;
    }
}

/// <summary>Faux port d'envoi : aucun appel à un vrai service push.</summary>
internal sealed class StubPushSender : IPushSender
{
    public List<PushMessage> Sent { get; } = [];

    public Task<PushSendStatus> SendAsync(PushSubscription subscription, PushMessage message, CancellationToken cancellationToken)
    {
        Sent.Add(message);
        return Task.FromResult(PushSendStatus.Success);
    }
}
