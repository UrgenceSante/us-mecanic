namespace UsMecanic.Application.Notifications;

/// <summary>Configuration du traitement quotidien (section "Push") : heure locale (fuseau métier) d'exécution.</summary>
public sealed class DailyAlertOptions
{
    public static readonly TimeOnly DefaultRunAt = new(7, 0);

    /// <summary>Heure d'exécution dans le fuseau métier ; 07:00 par défaut.</summary>
    public TimeOnly RunAt { get; init; } = DefaultRunAt;

    /// <summary>Durée de conservation du journal des alertes émises, en mois.</summary>
    public int JournalRetentionMonths { get; init; } = 13;

    /// <summary>Interprète une valeur de configuration <c>HH:mm</c> ; la valeur par défaut si elle est absente ou invalide.</summary>
    public static TimeOnly ParseRunAt(string? value) =>
        TimeOnly.TryParseExact(value?.Trim(), ["HH:mm", "H:mm", "HH:mm:ss"], System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var parsed)
            ? parsed
            : DefaultRunAt;
}
