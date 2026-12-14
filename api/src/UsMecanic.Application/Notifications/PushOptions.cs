namespace UsMecanic.Application.Notifications;

/// <summary>
/// Configuration des notifications push (section "Push") : clés VAPID et contact (<c>mailto:</c>) du service.
/// Sans clés, l'API démarre mais les notifications sont désactivées.
/// </summary>
public sealed class PushOptions
{
    public const string SectionName = "Push";

    /// <summary>Clé publique VAPID (base64url), lue par le navigateur pour s'abonner.</summary>
    public string? PublicKey { get; init; }

    /// <summary>Clé privée VAPID : secret de déploiement, jamais renvoyée ni journalisée.</summary>
    public string? PrivateKey { get; init; }

    /// <summary>Contact VAPID au format <c>mailto:</c>.</summary>
    public string? Contact { get; init; }

    public bool IsEnabled => !string.IsNullOrWhiteSpace(PublicKey) && !string.IsNullOrWhiteSpace(PrivateKey);
}
