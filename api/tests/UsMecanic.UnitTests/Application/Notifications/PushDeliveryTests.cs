using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;
using UsMecanic.UnitTests.TestDoubles;

namespace UsMecanic.UnitTests.Application.Notifications;

public class PushDeliveryTests
{
    private const string Endpoint = "https://push.example.test/abc";

    private readonly InMemoryPushSubscriptionRepository _subscriptions = new();
    private readonly FixedClock _clock = new();

    private async Task<PushSubscription> SeedAsync()
    {
        var subscription = PushSubscription.Create(new PushSubscriptionDetails(Endpoint, "p256dh-key", "auth-key", null, null, null), null, _clock.Now).Value;
        _subscriptions.Add(subscription);
        await _subscriptions.SaveChangesAsync(CancellationToken.None);
        return subscription;
    }

    private static PushMessage Message => new("Titre", "Corps", "/", "tag");

    private PushDelivery Delivery(FakePushSender sender) => new(sender, _subscriptions, _clock);

    [Fact]
    public async Task Un_succes_met_a_jour_la_date_du_dernier_succes()
    {
        var subscription = await SeedAsync();

        var status = await Delivery(new FakePushSender()).DeliverAsync(subscription, Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Success, status);
        Assert.Equal(_clock.Now, subscription.LastSuccessAt);
        Assert.Equal(2, _subscriptions.SaveCount);
        Assert.Single(_subscriptions.Saved);
    }

    [Fact]
    public async Task Un_abonnement_expire_est_supprime()
    {
        var subscription = await SeedAsync();

        var status = await Delivery(new FakePushSender(PushSendStatus.Expired)).DeliverAsync(subscription, Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Expired, status);
        Assert.Empty(_subscriptions.Saved);
    }

    [Fact]
    public async Task Un_echec_conserve_l_abonnement_sans_toucher_au_dernier_succes()
    {
        var subscription = await SeedAsync();

        var status = await Delivery(new FakePushSender(PushSendStatus.Failed)).DeliverAsync(subscription, Message, CancellationToken.None);

        Assert.Equal(PushSendStatus.Failed, status);
        Assert.Null(subscription.LastSuccessAt);
        Assert.Single(_subscriptions.Saved);
    }

    [Fact]
    public async Task La_notification_de_test_est_refusee_sans_cle_vapid()
    {
        await SeedAsync();
        var sender = new FakePushSender();
        var useCase = new SendTestPush(_subscriptions, Delivery(sender), new PushOptions());

        var result = await useCase.ExecuteAsync(Endpoint, CancellationToken.None);

        Assert.Equal(PushSubscriptionErrors.Disabled, result.Error);
        Assert.Empty(sender.Sent);
    }

    [Fact]
    public async Task La_notification_de_test_envoie_le_titre_attendu()
    {
        await SeedAsync();
        var sender = new FakePushSender();
        var useCase = new SendTestPush(_subscriptions, Delivery(sender), new PushOptions { PublicKey = "p", PrivateKey = "k" });

        var result = await useCase.ExecuteAsync(Endpoint, CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal("Notification de test", Assert.Single(sender.Sent).Title);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("https://push.example.test/inconnu")]
    public async Task La_notification_de_test_refuse_un_appareil_inconnu(string? endpoint)
    {
        var useCase = new SendTestPush(_subscriptions, Delivery(new FakePushSender()), new PushOptions { PublicKey = "p", PrivateKey = "k" });

        var result = await useCase.ExecuteAsync(endpoint, CancellationToken.None);

        Assert.Equal(PushSubscriptionErrors.NotFound, result.Error);
    }

    [Fact]
    public async Task La_notification_de_test_signale_un_abonnement_expire_et_un_echec()
    {
        var options = new PushOptions { PublicKey = "p", PrivateKey = "k" };
        var expired = await SeedAsync();
        var first = await new SendTestPush(_subscriptions, Delivery(new FakePushSender(PushSendStatus.Expired)), options)
            .ExecuteAsync(expired.Endpoint, CancellationToken.None);
        var again = await SeedAsync();
        var second = await new SendTestPush(_subscriptions, Delivery(new FakePushSender(PushSendStatus.Failed)), options)
            .ExecuteAsync(again.Endpoint, CancellationToken.None);

        Assert.Equal(PushSubscriptionErrors.Expired, first.Error);
        Assert.Equal(PushSubscriptionErrors.DeliveryFailed, second.Error);
    }
}
