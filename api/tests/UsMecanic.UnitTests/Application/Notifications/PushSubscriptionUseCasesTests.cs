using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Companies;
using UsMecanic.Domain.Notifications;
using UsMecanic.UnitTests.TestDoubles;

namespace UsMecanic.UnitTests.Application.Notifications;

public class PushSubscriptionUseCasesTests
{
    private static readonly PushOptions Enabled = new() { PublicKey = "public", PrivateKey = "private" };

    private readonly InMemoryPushSubscriptionRepository _subscriptions = new();
    private readonly InMemoryCompanyRepository _companies = new();
    private readonly FixedClock _clock = new();

    private static PushSubscriptionDetails Details(string endpoint = "https://push.example.test/abc", IReadOnlyCollection<Guid>? companyIds = null) =>
        new(endpoint, "p256dh-key", "auth-key", null, null, companyIds);

    private UpsertPushSubscription Upsert(PushOptions? options = null) =>
        new(_subscriptions, _companies, options ?? Enabled, _clock);

    [Fact]
    public void La_cle_publique_est_renvoyee_quand_les_deux_cles_sont_configurees()
    {
        var key = new GetVapidPublicKey(new PushOptions { PublicKey = " public ", PrivateKey = "private" }).Execute();

        Assert.True(key.Enabled);
        Assert.Equal("public", key.PublicKey);
    }

    [Theory]
    [InlineData(null, null)]
    [InlineData("public", null)]
    [InlineData(null, "private")]
    [InlineData(" ", " ")]
    public void Sans_les_deux_cles_les_notifications_sont_desactivees_et_la_cle_n_est_pas_exposee(string? publicKey, string? privateKey)
    {
        var key = new GetVapidPublicKey(new PushOptions { PublicKey = publicKey, PrivateKey = privateKey }).Execute();

        Assert.False(key.Enabled);
        Assert.Null(key.PublicKey);
    }

    [Fact]
    public async Task Refuse_l_abonnement_sans_cle_configuree()
    {
        var result = await Upsert(new PushOptions()).ExecuteAsync(Details(), null, CancellationToken.None);

        Assert.Equal(PushSubscriptionErrors.Disabled, result.Error);
        Assert.Empty(_subscriptions.Saved);
    }

    [Fact]
    public async Task Cree_puis_met_a_jour_sans_doublon()
    {
        var first = await Upsert().ExecuteAsync(Details(), "user-1", CancellationToken.None);
        var second = await Upsert().ExecuteAsync(Details(), "user-2", CancellationToken.None);

        Assert.True(first.Value.Created);
        Assert.False(second.Value.Created);
        Assert.Equal(first.Value.Subscription.Id, second.Value.Subscription.Id);
        Assert.Single(_subscriptions.Saved);
    }

    [Fact]
    public async Task Refuse_une_societe_inconnue_ou_desactivee()
    {
        var inactive = _companies.Seed("Ancienne", active: false);

        var unknown = await Upsert().ExecuteAsync(Details(companyIds: [Guid.NewGuid()]), null, CancellationToken.None);
        var deactivated = await Upsert().ExecuteAsync(Details(companyIds: [inactive.Id]), null, CancellationToken.None);

        Assert.Equal(CompanyErrors.Unknown, unknown.Error);
        Assert.Equal(CompanyErrors.Inactive, deactivated.Error);
        Assert.Empty(_subscriptions.Saved);
    }

    [Fact]
    public async Task Accepte_une_liste_de_societes_actives()
    {
        var company = _companies.Seed("PSL");

        var result = await Upsert().ExecuteAsync(Details(companyIds: [company.Id]), null, CancellationToken.None);

        Assert.Equal([company.Id], result.Value.Subscription.CompanyIds);
    }

    [Fact]
    public async Task Relit_l_abonnement_par_endpoint_ou_signale_son_absence()
    {
        await Upsert().ExecuteAsync(Details(), null, CancellationToken.None);
        var useCase = new GetDevicePushSubscription(_subscriptions);

        Assert.True((await useCase.ExecuteAsync(" https://push.example.test/abc ", CancellationToken.None)).IsSuccess);
        Assert.Equal(PushSubscriptionErrors.NotFound, (await useCase.ExecuteAsync("https://push.example.test/autre", CancellationToken.None)).Error);
        Assert.Equal(PushSubscriptionErrors.NotFound, (await useCase.ExecuteAsync(null, CancellationToken.None)).Error);
    }

    [Fact]
    public async Task Liste_les_abonnements_sans_endpoint()
    {
        await Upsert().ExecuteAsync(Details("https://push.example.test/a"), null, CancellationToken.None);
        await Upsert().ExecuteAsync(Details("https://push.example.test/b"), null, CancellationToken.None);

        var list = await new ListPushSubscriptions(_subscriptions).ExecuteAsync(CancellationToken.None);

        Assert.Equal(2, list.Count);
        Assert.DoesNotContain(typeof(PushSubscriptionDto).GetProperties(), p => p.Name is "Endpoint" or "UserId" or "P256dh" or "Auth");
    }

    [Fact]
    public async Task Supprime_par_identifiant_ou_par_endpoint()
    {
        var a = await Upsert().ExecuteAsync(Details("https://push.example.test/a"), null, CancellationToken.None);
        await Upsert().ExecuteAsync(Details("https://push.example.test/b"), null, CancellationToken.None);
        var useCase = new DeletePushSubscription(_subscriptions);

        Assert.True((await useCase.ExecuteAsync(a.Value.Subscription.Id, CancellationToken.None)).IsSuccess);
        Assert.True((await useCase.ExecuteByEndpointAsync("https://push.example.test/b", CancellationToken.None)).IsSuccess);

        Assert.Empty(_subscriptions.Saved);
        Assert.Equal(PushSubscriptionErrors.NotFound, (await useCase.ExecuteAsync(a.Value.Subscription.Id, CancellationToken.None)).Error);
        Assert.Equal(PushSubscriptionErrors.NotFound, (await useCase.ExecuteByEndpointAsync(null, CancellationToken.None)).Error);
    }
}
