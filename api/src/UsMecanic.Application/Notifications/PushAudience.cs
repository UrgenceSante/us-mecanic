using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Règle de ciblage : un abonnement reçoit une alerte si le type est suivi et si le véhicule correspond à ses sociétés.</summary>
public static class PushAudience
{
    /// <param name="subscription">Abonnement de l'appareil.</param>
    /// <param name="eventType">Type de l'alerte.</param>
    /// <param name="ownerCompanyId">Société propriétaire du véhicule, si renseignée.</param>
    /// <param name="userCompanyId">Société utilisatrice du jour (locataire en cours, sinon propriétaire).</param>
    public static bool Matches(PushSubscription subscription, PushEventType eventType, Guid? ownerCompanyId, Guid? userCompanyId)
    {
        ArgumentNullException.ThrowIfNull(subscription);

        if (!subscription.EventTypes.Contains(eventType))
        {
            return false;
        }

        // Aucune société choisie = toutes, véhicules sans propriétaire compris.
        return subscription.CompanyIds.Count == 0
            || (ownerCompanyId is { } owner && subscription.CompanyIds.Contains(owner))
            || (userCompanyId is { } user && subscription.CompanyIds.Contains(user));
    }
}
