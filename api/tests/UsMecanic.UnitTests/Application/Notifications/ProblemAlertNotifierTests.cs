using Microsoft.Extensions.Logging.Abstractions;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;
using UsMecanic.Domain.Problems;
using UsMecanic.Domain.Vehicles;
using UsMecanic.UnitTests.TestDoubles;

namespace UsMecanic.UnitTests.Application.Notifications;

public class ProblemAlertNotifierTests
{
    private readonly InMemoryEmittedAlertRepository _journal = new();
    private readonly InMemoryPushSubscriptionRepository _subscriptions = new();
    private readonly InMemoryVehicleRepository _vehicles = new();
    private readonly InMemoryRentalRepository _rentals = new();
    private readonly FakePushSender _sender = new();
    private readonly FixedClock _clock = new();
    private readonly Guid _owner = Guid.NewGuid();
    private readonly Vehicle _vehicle;
    private readonly Problem _problem;

    public ProblemAlertNotifierTests()
    {
        _vehicle = _vehicles.Seed("AB-123-CD", new VehicleDetails(null, null, null, null, "AMB-12", null, _owner));
        _problem = Problem.Create(_vehicle.Id, FixedClock.DefaultToday, "Texte libre confidentiel", "Jean Dupont", FixedClock.DefaultToday, _clock.Now).Value;
    }

    private ProblemAlertNotifier Notifier(bool enabled = true, FakePushSender? sender = null) => new(
        _journal,
        _subscriptions,
        _vehicles,
        _rentals,
        new PushDelivery(sender ?? _sender, _subscriptions, _clock),
        new PushOptions { PublicKey = enabled ? "pub" : null, PrivateKey = enabled ? "priv" : null },
        _clock,
        _clock.Calendar,
        NullLogger<ProblemAlertNotifier>.Instance);

    private async Task SubscribeAsync(string endpoint, PushEventType[]? types = null, Guid[]? companies = null)
    {
        _subscriptions.Add(PushSubscription.Create(new PushSubscriptionDetails(endpoint, "p", "a", null, types, companies), null, _clock.Now).Value);
        await _subscriptions.SaveChangesAsync(CancellationToken.None);
    }

    [Fact]
    public async Task Un_probleme_signale_envoie_une_alerte_sans_donnee_personnelle_avec_url()
    {
        await SubscribeAsync("https://push.example.test/1");

        await Notifier().NotifyReportedAsync(_problem, CancellationToken.None);

        var message = Assert.Single(_sender.Sent);
        Assert.Equal("Problème signalé", message.Title);
        Assert.Equal("AB-123-CD (n° AMB-12)", message.Body);
        Assert.Equal($"#/vehicles/{_vehicle.Id}", message.Url);
        Assert.DoesNotContain("confidentiel", message.Body + message.Title, StringComparison.Ordinal);
        Assert.DoesNotContain("Dupont", message.Body + message.Title, StringComparison.Ordinal);
        Assert.Single(_journal.Saved);
    }

    [Fact]
    public async Task Une_immobilisation_envoie_l_alerte_vehicule_immobilise()
    {
        await SubscribeAsync("https://push.example.test/1");

        await Notifier().NotifyImmobilizingAsync(_problem, CancellationToken.None);

        Assert.Equal("Véhicule immobilisé", Assert.Single(_sender.Sent).Title);
    }

    [Fact]
    public async Task Pas_de_doublon_pour_le_meme_probleme_et_le_meme_etat()
    {
        await SubscribeAsync("https://push.example.test/1");
        var notifier = Notifier();

        await notifier.NotifyReportedAsync(_problem, CancellationToken.None);
        await notifier.NotifyReportedAsync(_problem, CancellationToken.None);
        await notifier.NotifyImmobilizingAsync(_problem, CancellationToken.None);
        await notifier.NotifyImmobilizingAsync(_problem, CancellationToken.None);

        Assert.Equal(2, _sender.Sent.Count);
        Assert.Equal(2, _journal.Saved.Count);
    }

    [Fact]
    public async Task L_alerte_est_journalisee_meme_sans_abonne()
    {
        await Notifier().NotifyReportedAsync(_problem, CancellationToken.None);

        Assert.Empty(_sender.Sent);
        Assert.Single(_journal.Saved);
    }

    [Fact]
    public async Task L_alerte_est_journalisee_meme_quand_le_push_est_desactive()
    {
        await SubscribeAsync("https://push.example.test/1");

        await Notifier(enabled: false).NotifyReportedAsync(_problem, CancellationToken.None);

        Assert.Empty(_sender.Sent);
        Assert.Single(_journal.Saved);
    }

    [Fact]
    public async Task Un_abonne_ajoute_ensuite_ne_recoit_pas_l_historique()
    {
        var notifier = Notifier();
        await notifier.NotifyReportedAsync(_problem, CancellationToken.None);
        await SubscribeAsync("https://push.example.test/late");

        await notifier.NotifyReportedAsync(_problem, CancellationToken.None);

        Assert.Empty(_sender.Sent);
    }

    [Fact]
    public async Task Le_filtre_de_type_est_respecte()
    {
        await SubscribeAsync("https://push.example.test/1", types: [PushEventType.ProblemImmobilizing]);
        await SubscribeAsync("https://push.example.test/2", types: [PushEventType.ProblemReported]);

        await Notifier().NotifyReportedAsync(_problem, CancellationToken.None);

        Assert.Single(_sender.Sent);
        Assert.Equal(_clock.Now, _subscriptions.Saved.Single(s => s.Endpoint.EndsWith("/2", StringComparison.Ordinal)).LastSuccessAt);
        Assert.Null(_subscriptions.Saved.Single(s => s.Endpoint.EndsWith("/1", StringComparison.Ordinal)).LastSuccessAt);
    }

    [Fact]
    public async Task Le_filtre_de_societe_accepte_le_proprietaire_ou_le_locataire_en_cours_et_refuse_les_autres()
    {
        var tenant = Guid.NewGuid();
        _rentals.Seed(_vehicle.Id, tenant, FixedClock.DefaultToday.AddDays(-1), null);
        await SubscribeAsync("https://push.example.test/owner", companies: [_owner]);
        await SubscribeAsync("https://push.example.test/tenant", companies: [tenant]);
        await SubscribeAsync("https://push.example.test/other", companies: [Guid.NewGuid()]);

        await Notifier().NotifyReportedAsync(_problem, CancellationToken.None);

        Assert.Equal(2, _sender.Sent.Count);
        Assert.NotNull(_subscriptions.Saved.Single(s => s.Endpoint.EndsWith("/owner", StringComparison.Ordinal)).LastSuccessAt);
        Assert.NotNull(_subscriptions.Saved.Single(s => s.Endpoint.EndsWith("/tenant", StringComparison.Ordinal)).LastSuccessAt);
        Assert.Null(_subscriptions.Saved.Single(s => s.Endpoint.EndsWith("/other", StringComparison.Ordinal)).LastSuccessAt);
    }

    [Fact]
    public async Task Toutes_les_societes_incluent_un_vehicule_sans_proprietaire()
    {
        var orphan = _vehicles.Seed("EF-456-GH");
        var problem = Problem.Create(orphan.Id, FixedClock.DefaultToday, "Pneu", "D. Martin", FixedClock.DefaultToday, _clock.Now).Value;
        await SubscribeAsync("https://push.example.test/all");
        await SubscribeAsync("https://push.example.test/one", companies: [_owner]);

        await Notifier().NotifyReportedAsync(problem, CancellationToken.None);

        var message = Assert.Single(_sender.Sent);
        Assert.Equal("EF-456-GH", message.Body);
    }

    [Fact]
    public async Task Un_echec_du_journal_ne_leve_pas()
    {
        _journal.Fails = true;

        await Notifier().NotifyReportedAsync(_problem, CancellationToken.None);

        Assert.Empty(_sender.Sent);
    }

    [Fact]
    public async Task Un_echec_d_envoi_ne_leve_pas_et_n_arrete_pas_les_autres_abonnes()
    {
        await SubscribeAsync("https://push.example.test/1");
        await SubscribeAsync("https://push.example.test/2");
        var sender = new FakePushSender(PushSendStatus.Failed);

        await Notifier(sender: sender).NotifyReportedAsync(_problem, CancellationToken.None);

        Assert.Equal(2, sender.Sent.Count);
    }
}
