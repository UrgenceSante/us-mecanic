using UsMecanic.Domain.Notifications;

namespace UsMecanic.UnitTests.Domain.Notifications;

public class PushSubscriptionTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 14, 8, 0, 0, TimeSpan.Zero);

    private static PushSubscriptionDetails Details(
        string? endpoint = "https://push.example.test/abc",
        string? label = null,
        IReadOnlyCollection<PushEventType>? eventTypes = null,
        IReadOnlyCollection<Guid>? companyIds = null) =>
        new(endpoint, "p256dh-key", "auth-key", label, eventTypes, companyIds);

    [Fact]
    public void Cree_un_abonnement_avec_tous_les_types_et_toutes_les_societes_par_defaut()
    {
        var result = PushSubscription.Create(Details(label: "  iPad atelier "), "user-1", Now);

        Assert.True(result.IsSuccess);
        Assert.Equal("iPad atelier", result.Value.Label);
        Assert.Equal(Enum.GetValues<PushEventType>(), result.Value.EventTypes);
        Assert.Empty(result.Value.CompanyIds);
        Assert.Equal("user-1", result.Value.UserId);
        Assert.Equal(Now, result.Value.CreatedAt);
        Assert.Null(result.Value.LastSuccessAt);
    }

    [Fact]
    public void Un_libelle_vide_devient_absent_et_un_libelle_trop_long_est_refuse()
    {
        Assert.Null(PushSubscription.Create(Details(label: "   "), null, Now).Value.Label);

        var tooLong = PushSubscription.Create(Details(label: new string('x', PushSubscription.MaxLabelLength + 1)), null, Now);

        Assert.Equal(PushSubscriptionErrors.LabelTooLong, tooLong.Error);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("  ")]
    public void Refuse_un_endpoint_vide(string? endpoint)
    {
        Assert.Equal(PushSubscriptionErrors.EndpointRequired, PushSubscription.Create(Details(endpoint), null, Now).Error);
    }

    [Theory]
    [InlineData("pas une url")]
    [InlineData("http://push.example.test/abc")]
    public void Refuse_un_endpoint_qui_n_est_pas_une_url_https(string endpoint)
    {
        Assert.Equal(PushSubscriptionErrors.EndpointInvalid, PushSubscription.Create(Details(endpoint), null, Now).Error);
    }

    [Fact]
    public void Refuse_des_cles_absentes()
    {
        var details = new PushSubscriptionDetails("https://push.example.test/abc", "p256dh-key", " ", null, null, null);

        Assert.Equal(PushSubscriptionErrors.KeysRequired, PushSubscription.Create(details, null, Now).Error);
    }

    [Fact]
    public void Exige_au_moins_un_type_d_evenement_valide()
    {
        Assert.Equal(PushSubscriptionErrors.EventTypesInvalid, PushSubscription.Create(Details(eventTypes: []), null, Now).Error);
        Assert.Equal(PushSubscriptionErrors.EventTypesInvalid, PushSubscription.Create(Details(eventTypes: [(PushEventType)99]), null, Now).Error);
    }

    [Fact]
    public void Dedoublonne_les_types_et_les_societes()
    {
        var company = Guid.NewGuid();

        var result = PushSubscription.Create(
            Details(eventTypes: [PushEventType.ProblemReported, PushEventType.DeadlineOverdue, PushEventType.ProblemReported], companyIds: [company, company]),
            null,
            Now);

        Assert.Equal([PushEventType.DeadlineOverdue, PushEventType.ProblemReported], result.Value.EventTypes);
        Assert.Equal([company], result.Value.CompanyIds);
    }

    [Fact]
    public void La_mise_a_jour_remplace_cles_libelle_et_filtres_mais_garde_le_premier_utilisateur()
    {
        var subscription = PushSubscription.Create(Details(label: "Ancien"), "user-1", Now).Value;
        var later = Now.AddHours(2);

        var updated = subscription.Update(
            new PushSubscriptionDetails("https://push.example.test/abc", "nouvelle-cle", "nouvel-auth", "Nouveau", [PushEventType.ActionOverdue], null),
            "user-2",
            later);

        Assert.True(updated.IsSuccess);
        Assert.Equal("nouvelle-cle", subscription.P256dh);
        Assert.Equal("nouvel-auth", subscription.Auth);
        Assert.Equal("Nouveau", subscription.Label);
        Assert.Equal([PushEventType.ActionOverdue], subscription.EventTypes);
        Assert.Equal("user-1", subscription.UserId);
        Assert.Equal(Now, subscription.CreatedAt);
        Assert.Equal(later, subscription.UpdatedAt);
    }

    [Fact]
    public void La_mise_a_jour_renseigne_l_utilisateur_s_il_etait_vide()
    {
        var subscription = PushSubscription.Create(Details(), null, Now).Value;

        subscription.Update(Details(), "user-2", Now);

        Assert.Equal("user-2", subscription.UserId);
    }

    [Fact]
    public void Une_mise_a_jour_invalide_ne_change_rien()
    {
        var subscription = PushSubscription.Create(Details(label: "Ancien"), null, Now).Value;

        var result = subscription.Update(Details(label: new string('x', 51)), null, Now.AddHours(1));

        Assert.True(result.IsFailure);
        Assert.Equal("Ancien", subscription.Label);
        Assert.Equal(Now, subscription.UpdatedAt);
    }
}
