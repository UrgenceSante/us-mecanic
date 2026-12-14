using UsMecanic.Domain.Common;

namespace UsMecanic.Domain.Notifications;

public static class PushSubscriptionErrors
{
    public static readonly DomainError NotFound =
        DomainError.NotFound("push_subscription.not_found", "Abonnement introuvable.");

    public static readonly DomainError Disabled =
        DomainError.Conflict("push.disabled", "Les notifications sont désactivées : aucune clé VAPID n'est configurée sur le serveur.");

    public static readonly DomainError Expired =
        DomainError.NotFound("push_subscription.expired", "L'abonnement de cet appareil a expiré : il a été supprimé, réactivez les notifications.");

    public static readonly DomainError DeliveryFailed =
        DomainError.Conflict("push.delivery_failed", "Le service de notification n'a pas pu être joint : réessayez plus tard.");

    public static readonly DomainError EndpointRequired =
        new("push_subscription.endpoint_required", "L'adresse (endpoint) de l'abonnement est obligatoire.");

    public static readonly DomainError EndpointInvalid =
        new("push_subscription.endpoint_invalid", $"L'adresse (endpoint) doit être une URL https de {PushSubscription.MaxEndpointLength} caractères au plus.");

    public static readonly DomainError KeysRequired =
        new("push_subscription.keys_required", $"Les clés p256dh et auth de l'abonnement sont obligatoires ({PushSubscription.MaxKeyLength} caractères au plus).");

    public static readonly DomainError LabelTooLong =
        new("push_subscription.label_too_long", $"Le libellé de l'appareil est limité à {PushSubscription.MaxLabelLength} caractères.");

    public static readonly DomainError EventTypesInvalid =
        new("push_subscription.event_types_invalid", "Au moins un type d'événement valide doit être coché.");
}
