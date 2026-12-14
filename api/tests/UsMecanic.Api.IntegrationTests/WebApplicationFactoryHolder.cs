using Microsoft.AspNetCore.Mvc.Testing;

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
        });
        Client = CreateClientWithUser(_factory);
        Anonymous = _factory.CreateClient();
    }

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
