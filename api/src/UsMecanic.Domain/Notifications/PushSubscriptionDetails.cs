namespace UsMecanic.Domain.Notifications;

/// <summary>
/// Données saisies pour un abonnement push (telles que reçues, avant validation).
/// <see cref="EventTypes"/> absent = tous les types ; <see cref="CompanyIds"/> absent ou vide = toutes les sociétés.
/// </summary>
public sealed record PushSubscriptionDetails(
    string? Endpoint,
    string? P256dh,
    string? Auth,
    string? Label,
    IReadOnlyCollection<PushEventType>? EventTypes,
    IReadOnlyCollection<Guid>? CompanyIds,
    string? Browser = null,
    string? Os = null);
