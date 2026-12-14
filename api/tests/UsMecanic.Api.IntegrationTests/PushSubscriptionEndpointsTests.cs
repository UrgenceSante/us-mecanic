using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using UsMecanic.Infrastructure.Persistence;

namespace UsMecanic.Api.IntegrationTests;

public class PushSubscriptionEndpointsTests : IClassFixture<ApiFactory>, IDisposable
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private static readonly Uri Subscriptions = new("/api/push-subscriptions", UriKind.Relative);
    private static readonly Uri Current = new("/api/push-subscriptions/current", UriKind.Relative);
    private static readonly Uri CurrentTest = new("/api/push-subscriptions/current/test", UriKind.Relative);
    private static readonly Uri PublicKeyUri = new("/api/push/vapid-public-key", UriKind.Relative);

    private readonly ApiFactory _disabledFactory;
    private readonly WebApplicationFactoryHolder _enabled;
    private readonly HttpClient _client;
    private readonly HttpClient _anonymous;
    private readonly HttpClient _disabledClient;

    public PushSubscriptionEndpointsTests(ApiFactory factory)
    {
        _disabledFactory = factory;
        _enabled = new WebApplicationFactoryHolder(factory);
        _client = _enabled.Client;
        _anonymous = _enabled.Anonymous;
        _disabledClient = factory.CreateAuthenticatedClient();
    }

    private sealed record SubscriptionDto(
        Guid Id,
        string? Label,
        string? Browser,
        string? Os,
        List<string> EventTypes,
        List<Guid> CompanyIds,
        DateTimeOffset CreatedAt,
        DateTimeOffset UpdatedAt,
        DateTimeOffset? LastSuccessAt);

    private sealed record KeyDto(bool Enabled, string? PublicKey);

    private static string NewEndpoint() => $"https://push.example.test/{Guid.NewGuid():N}";

    private static object Body(string endpoint, string? label = null, string[]? eventTypes = null, Guid[]? companyIds = null) =>
        new { endpoint, keys = new { p256dh = "cle-p256dh", auth = "cle-auth" }, label, eventTypes, companyIds };

    private static async Task<string?> ErrorCodeAsync(HttpResponseMessage response)
    {
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        using var problem = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return problem.RootElement.GetProperty("code").GetString();
    }

    private static HttpRequestMessage DeleteWithBody(string endpoint) =>
        new(HttpMethod.Delete, Current) { Content = JsonContent.Create(new { endpoint }) };

    public void Dispose()
    {
        _enabled.Dispose();
        GC.SuppressFinalize(this);
    }

    [Fact]
    public async Task Les_endpoints_push_exigent_une_authentification()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _anonymous.GetAsync(PublicKeyUri)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _anonymous.GetAsync(Subscriptions)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _anonymous.PutAsJsonAsync(Subscriptions, Body(NewEndpoint()))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _anonymous.PostAsJsonAsync(Current, new { endpoint = NewEndpoint() })).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _anonymous.PostAsJsonAsync(CurrentTest, new { endpoint = NewEndpoint() })).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _anonymous.DeleteAsync(new Uri($"/api/push-subscriptions/{Guid.NewGuid()}", UriKind.Relative))).StatusCode);
    }

    [Fact]
    public async Task La_cle_publique_est_renvoyee_quand_elle_est_configuree()
    {
        var key = await _client.GetFromJsonAsync<KeyDto>(PublicKeyUri, Json);

        Assert.True(key!.Enabled);
        Assert.Equal(WebApplicationFactoryHolder.PublicKey, key.PublicKey);
    }

    [Fact]
    public async Task Sans_cle_configuree_l_api_indique_l_etat_desactive_et_refuse_l_abonnement()
    {
        var key = await _disabledClient.GetFromJsonAsync<KeyDto>(PublicKeyUri, Json);
        Assert.False(key!.Enabled);
        Assert.Null(key.PublicKey);

        var response = await _disabledClient.PutAsJsonAsync(Subscriptions, Body(NewEndpoint()));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("push.disabled", await ErrorCodeAsync(response));
        Assert.Equal(HttpStatusCode.OK, (await _disabledClient.GetAsync(Subscriptions)).StatusCode);
    }

    [Fact]
    public async Task La_notification_de_test_est_envoyee_a_l_appareil_abonne()
    {
        var endpoint = NewEndpoint();
        await _client.PutAsJsonAsync(Subscriptions, Body(endpoint));

        var response = await _client.PostAsJsonAsync(CurrentTest, new { endpoint });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal("Notification de test", Assert.Single(_enabled.Sender.Sent).Title);
        var list = await _client.GetFromJsonAsync<List<SubscriptionDto>>(Subscriptions, Json);
        Assert.Contains(list!, s => s.LastSuccessAt is not null);
    }

    [Fact]
    public async Task La_notification_de_test_d_un_appareil_inconnu_renvoie_404()
    {
        var response = await _client.PostAsJsonAsync(CurrentTest, new { endpoint = NewEndpoint() });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Sans_cle_configuree_la_notification_de_test_renvoie_409_push_disabled()
    {
        var response = await _disabledClient.PostAsJsonAsync(CurrentTest, new { endpoint = NewEndpoint() });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("push.disabled", await ErrorCodeAsync(response));
    }

    [Fact]
    public async Task Creation_puis_mise_a_jour_du_meme_appareil_sans_doublon()
    {
        var endpoint = NewEndpoint();

        var created = await _client.PutAsJsonAsync(Subscriptions, Body(endpoint, "iPad atelier"));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var first = (await created.Content.ReadFromJsonAsync<SubscriptionDto>(Json))!;
        Assert.Equal("iPad atelier", first.Label);
        Assert.Equal(5, first.EventTypes.Count);
        Assert.Empty(first.CompanyIds);
        Assert.Equal($"/api/push-subscriptions/{first.Id}", created.Headers.Location?.OriginalString);

        var updated = await _client.PutAsJsonAsync(Subscriptions, Body(endpoint, "Bureau", ["ProblemReported", "ProblemImmobilizing"]));
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
        var second = (await updated.Content.ReadFromJsonAsync<SubscriptionDto>(Json))!;
        Assert.Equal(first.Id, second.Id);
        Assert.Equal("Bureau", second.Label);
        Assert.Equal(["ProblemReported", "ProblemImmobilizing"], second.EventTypes);

        var list = await _client.GetFromJsonAsync<List<SubscriptionDto>>(Subscriptions, Json);
        Assert.Single(list!, s => s.Id == first.Id);
    }

    [Fact]
    public async Task Les_reponses_n_exposent_ni_endpoint_ni_cles_ni_utilisateur()
    {
        var endpoint = NewEndpoint();

        var created = await (await _client.PutAsJsonAsync(Subscriptions, Body(endpoint))).Content.ReadAsStringAsync();
        var list = await _client.GetStringAsync(Subscriptions);
        var current = await (await _client.PostAsJsonAsync(Current, new { endpoint })).Content.ReadAsStringAsync();

        foreach (var text in new[] { created, list, current })
        {
            Assert.DoesNotContain(endpoint, text, StringComparison.Ordinal);
            Assert.DoesNotContain("cle-p256dh", text, StringComparison.Ordinal);
            Assert.DoesNotContain("cle-auth", text, StringComparison.Ordinal);
            Assert.DoesNotContain("userId", text, StringComparison.OrdinalIgnoreCase);
        }
    }

    [Fact]
    public async Task Lit_l_abonnement_de_l_appareil_par_endpoint_ou_renvoie_404()
    {
        var endpoint = NewEndpoint();
        await _client.PutAsJsonAsync(Subscriptions, Body(endpoint, "Mobile"));

        var found = await _client.PostAsJsonAsync(Current, new { endpoint });
        Assert.Equal(HttpStatusCode.OK, found.StatusCode);
        Assert.Equal("Mobile", (await found.Content.ReadFromJsonAsync<SubscriptionDto>(Json))!.Label);

        var missing = await _client.PostAsJsonAsync(Current, new { endpoint = NewEndpoint() });
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
        Assert.Equal("push_subscription.not_found", await ErrorCodeAsync(missing));
    }

    [Fact]
    public async Task Enregistre_les_filtres_de_societes()
    {
        var company = await (await _client.PostAsJsonAsync(new Uri("/api/companies", UriKind.Relative), new { name = $"PSL {Guid.NewGuid():N}" }))
            .Content.ReadFromJsonAsync<CompanyRef>(Json);

        var response = await _client.PutAsJsonAsync(Subscriptions, Body(NewEndpoint(), companyIds: [company!.Id]));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal([company.Id], (await response.Content.ReadFromJsonAsync<SubscriptionDto>(Json))!.CompanyIds);
    }

    [Fact]
    public async Task Refuse_les_donnees_invalides_avec_un_ProblemDetails()
    {
        var noEndpoint = await _client.PutAsJsonAsync(Subscriptions, Body(" "));
        Assert.Equal(HttpStatusCode.BadRequest, noEndpoint.StatusCode);
        Assert.Equal("push_subscription.endpoint_required", await ErrorCodeAsync(noEndpoint));

        var noKeys = await _client.PutAsJsonAsync(Subscriptions, new { endpoint = NewEndpoint() });
        Assert.Equal("push_subscription.keys_required", await ErrorCodeAsync(noKeys));

        var longLabel = await _client.PutAsJsonAsync(Subscriptions, Body(NewEndpoint(), new string('x', 51)));
        Assert.Equal("push_subscription.label_too_long", await ErrorCodeAsync(longLabel));

        var noTypes = await _client.PutAsJsonAsync(Subscriptions, Body(NewEndpoint(), eventTypes: []));
        Assert.Equal("push_subscription.event_types_invalid", await ErrorCodeAsync(noTypes));

        var unknownCompany = await _client.PutAsJsonAsync(Subscriptions, Body(NewEndpoint(), companyIds: [Guid.NewGuid()]));
        Assert.Equal("company.unknown", await ErrorCodeAsync(unknownCompany));
    }

    [Fact]
    public async Task Supprime_par_identifiant_puis_par_endpoint()
    {
        var endpointA = NewEndpoint();
        var endpointB = NewEndpoint();
        var a = (await (await _client.PutAsJsonAsync(Subscriptions, Body(endpointA))).Content.ReadFromJsonAsync<SubscriptionDto>(Json))!;
        await _client.PutAsJsonAsync(Subscriptions, Body(endpointB));

        var byId = new Uri($"/api/push-subscriptions/{a.Id}", UriKind.Relative);
        Assert.Equal(HttpStatusCode.NoContent, (await _client.DeleteAsync(byId)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.DeleteAsync(byId)).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await _client.SendAsync(DeleteWithBody(endpointB))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.SendAsync(DeleteWithBody(endpointB))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.PostAsJsonAsync(Current, new { endpoint = endpointB })).StatusCode);
    }

    [Fact]
    public async Task Deduit_navigateur_et_systeme_du_User_Agent_sans_le_conserver()
    {
        const string ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1";
        var endpoint = NewEndpoint();
        using var create = new HttpRequestMessage(HttpMethod.Put, Subscriptions) { Content = JsonContent.Create(Body(endpoint)) };
        create.Headers.TryAddWithoutValidation("User-Agent", ua);

        var created = await _client.SendAsync(create);
        var dto = (await created.Content.ReadFromJsonAsync<SubscriptionDto>(Json))!;
        Assert.Equal("Safari", dto.Browser);
        Assert.Equal("iOS", dto.Os);
        Assert.DoesNotContain("AppleWebKit", await created.Content.ReadAsStringAsync(), StringComparison.Ordinal);

        using var update = new HttpRequestMessage(HttpMethod.Put, Subscriptions) { Content = JsonContent.Create(Body(endpoint)) };
        update.Headers.TryAddWithoutValidation("User-Agent", "Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0");
        var updated = (await (await _client.SendAsync(update)).Content.ReadFromJsonAsync<SubscriptionDto>(Json))!;
        Assert.Equal("Firefox", updated.Browser);
        Assert.Equal("Linux", updated.Os);
    }

    [Fact]
    public void Le_modele_correspond_aux_migrations()
    {
        using var scope = _disabledFactory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<UsMecanicDbContext>();

        Assert.False(db.Database.HasPendingModelChanges());
    }

    private sealed record CompanyRef(Guid Id);
}
