using Microsoft.Extensions.Logging.Abstractions;
using UsMecanic.Application.Dashboard;
using UsMecanic.Application.Notifications;
using UsMecanic.Application.Vehicles;
using UsMecanic.Domain.Deadlines;
using UsMecanic.Domain.Notifications;
using UsMecanic.Domain.Problems;
using UsMecanic.Domain.Vehicles;
using UsMecanic.UnitTests.TestDoubles;

namespace UsMecanic.UnitTests.Application.Notifications;

public class RunDailyAlertsTests
{
    private static readonly DateOnly Today = FixedClock.DefaultToday;

    private readonly InMemoryEmittedAlertRepository _journal = new();
    private readonly InMemoryDailyAlertRunRepository _runs = new();
    private readonly InMemoryPushSubscriptionRepository _subscriptions = new();
    private readonly InMemoryVehicleRepository _vehicles = new();
    private readonly InMemoryRentalRepository _rentals = new();
    private readonly InMemoryDeadlineTypeRepository _types = new();
    private readonly InMemoryVehicleDeadlineRepository _deadlines = new();
    private readonly InMemoryProblemRepository _problems = new();
    private readonly InMemoryProblemReferenceRepository<ProblemActionType> _actionTypes = new();
    private readonly InMemoryMileageReadingRepository _readings = new();
    private readonly FakePushSender _sender = new();
    private readonly FixedClock _clock = new();
    private readonly Guid _owner = Guid.NewGuid();

    private RunDailyAlerts UseCase(bool enabled = true, TimeOnly? runAt = null)
    {
        var candidates = new DailyAlertCandidates(
            new ListDashboardDeadlines(_deadlines, _vehicles, new InMemoryVehicleTypeRepository(), _types, new InMemoryDeadlineThresholdsRepository(), _readings, new VehicleCompanyScope(_rentals, _clock.Calendar), _clock.Calendar),
            _vehicles,
            _rentals,
            _problems,
            _actionTypes,
            _clock.Calendar);
        return new RunDailyAlerts(
            candidates,
            _journal,
            _runs,
            _subscriptions,
            new PushDelivery(_sender, _subscriptions, _clock),
            new PushOptions { PublicKey = enabled ? "pub" : null, PrivateKey = enabled ? "priv" : null },
            new DailyAlertOptions { RunAt = runAt ?? DailyAlertOptions.DefaultRunAt },
            _clock,
            _clock.Calendar,
            NullLogger<RunDailyAlerts>.Instance);
    }

    private Task<DailyRunResult> RunAsync(bool enabled = true) => UseCase(enabled).ExecuteAsync(CancellationToken.None);

    /// <summary>Premier traitement (amorçage) déjà passé, la veille.</summary>
    private void AlreadySeeded() =>
        _runs.Saved.Add(DailyAlertRun.Create(Today.AddDays(-1), _clock.Now.AddDays(-1), _clock.Now.AddDays(-1), 0));

    private Vehicle AddVehicle(string plate = "AB-123-CD", Guid? owner = null) =>
        _vehicles.Seed(plate, new VehicleDetails(null, null, null, null, "AMB-12", null, owner ?? _owner));

    private VehicleDeadline AddDeadline(Vehicle vehicle, DateOnly dueDate, string typeName = "Contrôle technique")
    {
        var deadline = VehicleDeadline.Create(vehicle.Id, _types.Seed(typeName), new VehicleDeadlineSchedule(null, null, null, null, dueDate, null), Today).Value;
        _deadlines.Saved.Add(deadline);
        return deadline;
    }

    private async Task SubscribeAsync(string endpoint, PushEventType[]? types = null, Guid[]? companies = null)
    {
        _subscriptions.Add(PushSubscription.Create(new PushSubscriptionDetails(endpoint, "p", "a", null, types, companies), null, _clock.Now).Value);
        await _subscriptions.SaveChangesAsync(CancellationToken.None);
    }

    private ProblemAction AddOverdueAction(Vehicle vehicle, DateOnly? dueDate, bool close = false)
    {
        var problem = Problem.Create(vehicle.Id, Today.AddDays(-20), "Texte libre confidentiel", "Jean Dupont", Today, _clock.Now.AddDays(-20)).Value;
        problem.Analyze(Guid.NewGuid(), Guid.NewGuid(), "Analyse confidentielle", false, _clock.Now.AddDays(-19));
        var action = problem.AddAction(Guid.NewGuid(), _actionTypes.Seed("Réparation").Id, Guid.NewGuid(), dueDate, "Commentaire confidentiel", null, _clock.Now.AddDays(-19)).Value;
        if (close)
        {
            problem.CloseAction(action.Id, _clock.Now);
        }

        _problems.Saved.Add(problem);
        return action;
    }

    [Fact]
    public async Task Le_premier_traitement_amorce_le_journal_sans_rien_envoyer()
    {
        var vehicle = AddVehicle();
        AddDeadline(vehicle, Today.AddDays(-3));
        AddOverdueAction(vehicle, Today.AddDays(-1));
        await SubscribeAsync("https://push.example.test/1");

        var result = await RunAsync();

        Assert.Equal(new DailyRunResult(DailyRunOutcome.Seeded, 2), result);
        Assert.Empty(_sender.Sent);
        Assert.Equal(2, _journal.Saved.Count);
        Assert.Single(_runs.Saved);
    }

    [Fact]
    public async Task Une_echeance_proche_puis_depassee_declenche_deux_alertes_distinctes()
    {
        AlreadySeeded();
        AddDeadline(AddVehicle(), Today.AddDays(5));
        await SubscribeAsync("https://push.example.test/1");

        await RunAsync();
        _clock.Now = _clock.Now.AddDays(10);
        await RunAsync();

        Assert.Equal(["Échéance proche", "Échéance dépassée"], _sender.Sent.Select(m => m.Title));
        Assert.Single(_journal.Saved.Select(a => a.ObjectId).Distinct());
    }

    [Fact]
    public async Task Une_echeance_depassee_sans_etre_passee_par_proche_envoie_une_alerte_depassee()
    {
        AlreadySeeded();
        AddDeadline(AddVehicle(), Today.AddDays(-1));
        await SubscribeAsync("https://push.example.test/1");

        await RunAsync();

        var message = Assert.Single(_sender.Sent);
        Assert.Equal("Échéance dépassée", message.Title);
        Assert.Equal($"AB-123-CD (n° AMB-12) : Contrôle technique (le {Today.AddDays(-1):dd/MM/yyyy})", message.Body);
        Assert.StartsWith("#/vehicles/", message.Url, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Une_action_en_retard_est_alertee_sans_texte_libre()
    {
        AlreadySeeded();
        AddOverdueAction(AddVehicle(), Today.AddDays(-1));
        await SubscribeAsync("https://push.example.test/1");

        await RunAsync();

        var message = Assert.Single(_sender.Sent);
        Assert.Equal("Action en retard", message.Title);
        var content = message.Title + message.Body + message.Url;
        Assert.DoesNotContain("confidentiel", content, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("Dupont", content, StringComparison.Ordinal);
        Assert.Contains("Réparation", message.Body, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Les_actions_du_jour_closes_ou_sans_echeance_ne_sont_pas_alertees()
    {
        AlreadySeeded();
        var vehicle = AddVehicle();
        AddOverdueAction(vehicle, Today);
        AddOverdueAction(vehicle, Today.AddDays(-5), close: true);
        AddOverdueAction(vehicle, null);
        await SubscribeAsync("https://push.example.test/1");

        await RunAsync();

        Assert.Empty(_sender.Sent);
        Assert.Empty(_journal.Saved);
    }

    [Fact]
    public async Task Les_vehicules_sortis_du_parc_sont_ignores()
    {
        AlreadySeeded();
        var vehicle = AddVehicle();
        AddDeadline(vehicle, Today.AddDays(-1));
        AddOverdueAction(vehicle, Today.AddDays(-1));
        vehicle.ChangeStatus(VehicleStatus.Retired, _clock.Now);
        await SubscribeAsync("https://push.example.test/1");

        await RunAsync();

        Assert.Empty(_sender.Sent);
        Assert.Empty(_journal.Saved);
    }

    [Fact]
    public async Task Une_seule_execution_par_jour_et_pas_de_doublon_le_lendemain()
    {
        AlreadySeeded();
        AddDeadline(AddVehicle(), Today.AddDays(-1));
        await SubscribeAsync("https://push.example.test/1");

        var first = await RunAsync();
        var sameDay = await RunAsync();
        _clock.Now = _clock.Now.AddDays(1);
        var nextDay = await RunAsync();

        Assert.Equal(DailyRunOutcome.Completed, first.Outcome);
        Assert.Equal(DailyRunOutcome.AlreadyDone, sameDay.Outcome);
        Assert.Equal(new DailyRunResult(DailyRunOutcome.Completed, 0), nextDay);
        Assert.Single(_sender.Sent);
    }

    [Fact]
    public async Task Avant_l_heure_prevue_rien_ne_s_execute_puis_le_rattrapage_a_lieu_apres()
    {
        AlreadySeeded();
        AddDeadline(AddVehicle(), Today.AddDays(-1));
        await SubscribeAsync("https://push.example.test/1");
        _clock.Now = new DateTimeOffset(2026, 10, 1, 4, 30, 0, TimeSpan.Zero); // 06:30 à Paris

        var early = await RunAsync();
        _clock.Now = new DateTimeOffset(2026, 10, 1, 19, 0, 0, TimeSpan.Zero); // démarrage tardif, 21:00 à Paris
        var caughtUp = await RunAsync();

        Assert.Equal(DailyRunOutcome.NotYet, early.Outcome);
        Assert.Single(_runs.Saved, r => r.BusinessDate == Today);
        Assert.Equal(DailyRunOutcome.Completed, caughtUp.Outcome);
        Assert.Single(_sender.Sent);
    }

    [Fact]
    public async Task Les_filtres_de_type_et_de_societe_sont_respectes()
    {
        AlreadySeeded();
        AddDeadline(AddVehicle(), Today.AddDays(-1));
        await SubscribeAsync("https://push.example.test/all");
        await SubscribeAsync("https://push.example.test/other-company", companies: [Guid.NewGuid()]);
        await SubscribeAsync("https://push.example.test/own-company", companies: [_owner]);
        await SubscribeAsync("https://push.example.test/other-type", types: [PushEventType.ActionOverdue]);

        await RunAsync();

        Assert.Equal(2, _sender.Sent.Count);
    }

    [Fact]
    public async Task Sans_cle_push_le_journal_est_alimente_sans_envoi()
    {
        AlreadySeeded();
        AddDeadline(AddVehicle(), Today.AddDays(-1));
        await SubscribeAsync("https://push.example.test/1");

        var result = await RunAsync(enabled: false);

        Assert.Equal(1, result.NewAlerts);
        Assert.Empty(_sender.Sent);
        Assert.Single(_journal.Saved);
    }

    [Fact]
    public async Task Un_abonne_ajoute_apres_l_alerte_ne_recoit_pas_l_historique()
    {
        AlreadySeeded();
        AddDeadline(AddVehicle(), Today.AddDays(-1));
        await RunAsync();
        await SubscribeAsync("https://push.example.test/late");
        _clock.Now = _clock.Now.AddDays(1);

        await RunAsync();

        Assert.Empty(_sender.Sent);
    }

    [Fact]
    public async Task Le_journal_est_purge_au_dela_de_13_mois()
    {
        AlreadySeeded();
        _journal.Saved.Add(EmittedAlert.Create(PushEventType.DeadlineOverdue, Guid.NewGuid(), Guid.NewGuid(), _clock.Now.AddMonths(-14)));
        var recent = EmittedAlert.Create(PushEventType.DeadlineOverdue, Guid.NewGuid(), Guid.NewGuid(), _clock.Now.AddMonths(-12));
        _journal.Saved.Add(recent);

        await RunAsync();

        Assert.Equal([recent], _journal.Saved);
    }

    [Fact]
    public async Task Un_etat_encore_detecte_n_est_pas_purge_donc_pas_realerte()
    {
        AlreadySeeded();
        var deadline = AddDeadline(AddVehicle(), Today.AddDays(-1));
        var key = DailyAlertCandidates.OccurrenceKey(new DashboardDeadlineDto(deadline.Id, new DashboardVehicleDto(deadline.VehicleId, "x", null, null, null), new DashboardDeadlineTypeDto(deadline.DeadlineTypeId, "t"), DeadlineStatus.Overdue, deadline.DueDate, deadline.DueKm, null));
        _journal.Saved.Add(EmittedAlert.Create(PushEventType.DeadlineOverdue, key, deadline.VehicleId, _clock.Now.AddMonths(-14)));
        await SubscribeAsync("https://push.example.test/1");

        var result = await RunAsync();

        Assert.Equal(0, result.NewAlerts);
        Assert.Empty(_sender.Sent);
        Assert.Single(_journal.Saved);
    }

    [Fact]
    public async Task Une_echeance_periodique_realisee_puis_de_nouveau_proche_declenche_une_nouvelle_alerte()
    {
        AlreadySeeded();
        var vehicle = AddVehicle();
        var type = _types.Seed("Vidange");
        var deadline = VehicleDeadline.Create(vehicle.Id, type, new VehicleDeadlineSchedule(1, null, Today.AddMonths(-1).AddDays(5), null, null, null), Today).Value;
        _deadlines.Saved.Add(deadline);
        await SubscribeAsync("https://push.example.test/1");

        await RunAsync();
        deadline.Complete(Today, null, Today);
        _clock.Now = _clock.Now.AddDays(26);
        await RunAsync();

        Assert.Equal(2, _sender.Sent.Count);
        Assert.Equal(2, _journal.Saved.Count);
    }

    [Fact]
    public async Task Un_echec_d_envoi_n_empeche_pas_l_enregistrement_de_l_execution()
    {
        AlreadySeeded();
        AddDeadline(AddVehicle(), Today.AddDays(-1));
        await SubscribeAsync("https://push.example.test/1");
        var failing = new FakePushSender(PushSendStatus.Failed);

        var useCase = new RunDailyAlerts(
            new DailyAlertCandidates(
                new ListDashboardDeadlines(_deadlines, _vehicles, new InMemoryVehicleTypeRepository(), _types, new InMemoryDeadlineThresholdsRepository(), _readings, new VehicleCompanyScope(_rentals, _clock.Calendar), _clock.Calendar),
                _vehicles, _rentals, _problems, _actionTypes, _clock.Calendar),
            _journal,
            _runs,
            _subscriptions,
            new PushDelivery(failing, _subscriptions, _clock),
            new PushOptions { PublicKey = "pub", PrivateKey = "priv" },
            new DailyAlertOptions(),
            _clock,
            _clock.Calendar,
            NullLogger<RunDailyAlerts>.Instance);

        var result = await useCase.ExecuteAsync(CancellationToken.None);

        Assert.Equal(DailyRunOutcome.Completed, result.Outcome);
        Assert.Equal(2, _runs.Saved.Count);
    }

    [Theory]
    [InlineData("06:30", 6, 30)]
    [InlineData("7:05", 7, 5)]
    [InlineData("", 7, 0)]
    [InlineData("n'importe quoi", 7, 0)]
    [InlineData(null, 7, 0)]
    public void L_heure_de_configuration_est_interpretee_avec_repli_sur_07h00(string? value, int hour, int minute) =>
        Assert.Equal(new TimeOnly(hour, minute), DailyAlertOptions.ParseRunAt(value));
}
