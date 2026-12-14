namespace UsMecanic.Application.Notifications;

/// <summary>Issue d'un envoi push.</summary>
public enum PushSendStatus
{
    /// <summary>Le service push a accepté le message.</summary>
    Success,

    /// <summary>Abonnement expiré ou révoqué (404 / 410) : il doit être supprimé.</summary>
    Expired,

    /// <summary>Échec persistant (après la relance éventuelle) : l'abonnement est conservé.</summary>
    Failed,
}
