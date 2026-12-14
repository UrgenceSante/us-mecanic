using UsMecanic.Domain.Common;

namespace UsMecanic.Domain.Notifications;

/// <summary>
/// Abonnement push d'un appareil (navigateur), identifié par son endpoint. Porte les clés de chiffrement du navigateur,
/// un libellé facultatif et les filtres choisis (types d'événement, sociétés). Données sensibles : l'endpoint, les clés
/// et l'identifiant utilisateur ne sont jamais journalisés ni renvoyés par l'API.
/// </summary>
public sealed class PushSubscription
{
    public const int MaxEndpointLength = 2048;
    public const int MaxKeyLength = 255;
    public const int MaxLabelLength = 50;
    public const int MaxUserIdLength = 200;
    public const int MaxDeviceInfoLength = 50;

    private PushSubscription(
        Guid id,
        string endpoint,
        string p256dh,
        string auth,
        string? label,
        string? browser,
        string? os,
        IReadOnlyList<PushEventType> eventTypes,
        IReadOnlyList<Guid> companyIds,
        string? userId,
        DateTimeOffset createdAt,
        DateTimeOffset updatedAt)
    {
        Id = id;
        Endpoint = endpoint;
        P256dh = p256dh;
        Auth = auth;
        Label = label;
        Browser = browser;
        Os = os;
        EventTypes = eventTypes;
        CompanyIds = companyIds;
        UserId = userId;
        CreatedAt = createdAt;
        UpdatedAt = updatedAt;
    }

    public Guid Id { get; }

    /// <summary>Adresse du service push du navigateur : identifie l'appareil (unique).</summary>
    public string Endpoint { get; private set; }

    public string P256dh { get; private set; }

    public string Auth { get; private set; }

    public string? Label { get; private set; }

    /// <summary>Navigateur déduit de l'en-tête User-Agent (libellé seul, ex. « Chrome »).</summary>
    public string? Browser { get; private set; }

    /// <summary>Système déduit de l'en-tête User-Agent (libellé seul, ex. « iOS »).</summary>
    public string? Os { get; private set; }

    /// <summary>Types d'événement suivis (au moins un).</summary>
    public IReadOnlyList<PushEventType> EventTypes { get; private set; }

    /// <summary>Sociétés suivies ; vide = toutes (y compris les véhicules sans propriétaire).</summary>
    public IReadOnlyList<Guid> CompanyIds { get; private set; }

    /// <summary>Identifiant Keycloak de la personne qui a créé l'abonnement (nul sans authentification).</summary>
    public string? UserId { get; private set; }

    public DateTimeOffset CreatedAt { get; }

    public DateTimeOffset UpdatedAt { get; private set; }

    /// <summary>Dernier envoi réussi vers cet appareil.</summary>
    public DateTimeOffset? LastSuccessAt { get; private set; }

    public static Result<PushSubscription> Create(PushSubscriptionDetails details, string? userId, DateTimeOffset now)
    {
        var normalized = Normalize(details);
        if (normalized.IsFailure)
        {
            return Result<PushSubscription>.Failure(normalized.Error!);
        }

        var d = normalized.Value;
        return Result<PushSubscription>.Success(new PushSubscription(
            Guid.CreateVersion7(), d.Endpoint!, d.P256dh!, d.Auth!, d.Label, d.Browser, d.Os, [.. d.EventTypes!], [.. d.CompanyIds!], CleanUserId(userId), now, now));
    }

    /// <summary>
    /// Met à jour clés, libellé et filtres (réabonnement du même appareil). L'identifiant utilisateur n'est renseigné
    /// que s'il est vide : un appareil partagé reste rattaché à l'appareil quand la personne change.
    /// </summary>
    public Result<PushSubscription> Update(PushSubscriptionDetails details, string? userId, DateTimeOffset now)
    {
        var normalized = Normalize(details);
        if (normalized.IsFailure)
        {
            return Result<PushSubscription>.Failure(normalized.Error!);
        }

        var d = normalized.Value;
        P256dh = d.P256dh!;
        Auth = d.Auth!;
        Label = d.Label;
        Browser = d.Browser ?? Browser;
        Os = d.Os ?? Os;
        EventTypes = [.. d.EventTypes!];
        CompanyIds = [.. d.CompanyIds!];
        UserId ??= CleanUserId(userId);
        UpdatedAt = now;
        return Result<PushSubscription>.Success(this);
    }

    public void RecordSuccess(DateTimeOffset now) => LastSuccessAt = now;

    /// <summary>Nettoie et valide les données ; <see cref="PushSubscriptionDetails.EventTypes"/> et <see cref="PushSubscriptionDetails.CompanyIds"/> sont renseignés au retour.</summary>
    public static Result<PushSubscriptionDetails> Normalize(PushSubscriptionDetails details)
    {
        ArgumentNullException.ThrowIfNull(details);

        var endpoint = details.Endpoint?.Trim();
        if (string.IsNullOrEmpty(endpoint))
        {
            return Result<PushSubscriptionDetails>.Failure(PushSubscriptionErrors.EndpointRequired);
        }

        if (endpoint.Length > MaxEndpointLength
            || !Uri.TryCreate(endpoint, UriKind.Absolute, out var uri)
            || uri.Scheme != Uri.UriSchemeHttps)
        {
            return Result<PushSubscriptionDetails>.Failure(PushSubscriptionErrors.EndpointInvalid);
        }

        var p256dh = details.P256dh?.Trim();
        var auth = details.Auth?.Trim();
        if (string.IsNullOrEmpty(p256dh) || string.IsNullOrEmpty(auth) || p256dh.Length > MaxKeyLength || auth.Length > MaxKeyLength)
        {
            return Result<PushSubscriptionDetails>.Failure(PushSubscriptionErrors.KeysRequired);
        }

        var label = string.IsNullOrWhiteSpace(details.Label) ? null : details.Label.Trim();
        if (label?.Length > MaxLabelLength)
        {
            return Result<PushSubscriptionDetails>.Failure(PushSubscriptionErrors.LabelTooLong);
        }

        var eventTypes = details.EventTypes is null
            ? [.. Enum.GetValues<PushEventType>()]
            : details.EventTypes.Distinct().Order().ToArray();
        if (eventTypes.Length == 0 || eventTypes.Any(t => !Enum.IsDefined(t)))
        {
            return Result<PushSubscriptionDetails>.Failure(PushSubscriptionErrors.EventTypesInvalid);
        }

        Guid[] companyIds = details.CompanyIds is null ? [] : [.. details.CompanyIds.Distinct()];
        return Result<PushSubscriptionDetails>.Success(
            new PushSubscriptionDetails(endpoint, p256dh, auth, label, eventTypes, companyIds, CleanDeviceInfo(details.Browser), CleanDeviceInfo(details.Os)));
    }

    private static string? CleanDeviceInfo(string? value)
    {
        var cleaned = value?.Trim();
        return string.IsNullOrEmpty(cleaned) ? null : cleaned.Length > MaxDeviceInfoLength ? cleaned[..MaxDeviceInfoLength] : cleaned;
    }

    private static string? CleanUserId(string? userId)
    {
        var cleaned = userId?.Trim();
        return string.IsNullOrEmpty(cleaned) ? null : cleaned.Length > MaxUserIdLength ? cleaned[..MaxUserIdLength] : cleaned;
    }
}
