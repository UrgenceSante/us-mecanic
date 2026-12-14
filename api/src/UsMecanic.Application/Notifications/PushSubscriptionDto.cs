using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>
/// Abonnement tel qu'exposé par l'API : ni endpoint, ni clés, ni identifiant d'utilisateur
/// (données sensibles). <see cref="CompanyIds"/> vide = toutes les sociétés.
/// </summary>
public sealed record PushSubscriptionDto(
    Guid Id,
    string? Label,
    string? Browser,
    string? Os,
    IReadOnlyList<PushEventType> EventTypes,
    IReadOnlyList<Guid> CompanyIds,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    DateTimeOffset? LastSuccessAt)
{
    public static PushSubscriptionDto From(PushSubscription subscription)
    {
        ArgumentNullException.ThrowIfNull(subscription);

        return new(
            subscription.Id,
            subscription.Label,
            subscription.Browser,
            subscription.Os,
            subscription.EventTypes,
            subscription.CompanyIds,
            subscription.CreatedAt,
            subscription.UpdatedAt,
            subscription.LastSuccessAt);
    }
}

/// <summary>Résultat d'un abonnement : <see cref="Created"/> vaut faux quand un abonnement existant a été mis à jour.</summary>
public sealed record PushSubscriptionUpsertResult(PushSubscriptionDto Subscription, bool Created);

/// <summary>Clé publique VAPID ; <see cref="Enabled"/> faux quand aucune clé n'est configurée.</summary>
public sealed record VapidPublicKeyDto(bool Enabled, string? PublicKey);
