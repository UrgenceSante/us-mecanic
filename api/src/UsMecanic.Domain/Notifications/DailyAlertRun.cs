namespace UsMecanic.Domain.Notifications;

/// <summary>
/// Exécution du traitement quotidien des alertes pour une date métier (unique). Sa présence prouve que le jour a été
/// traité (rattrapage au démarrage) et que l'amorçage du journal a eu lieu.
/// </summary>
public sealed class DailyAlertRun
{
    private DailyAlertRun(DateOnly businessDate, DateTimeOffset startedAt, DateTimeOffset finishedAt, int alertCount)
    {
        BusinessDate = businessDate;
        StartedAt = startedAt;
        FinishedAt = finishedAt;
        AlertCount = alertCount;
    }

    public DateOnly BusinessDate { get; }

    public DateTimeOffset StartedAt { get; }

    public DateTimeOffset FinishedAt { get; }

    /// <summary>Nombre de nouvelles alertes inscrites au journal (envoyées, ou seulement enregistrées à l'amorçage).</summary>
    public int AlertCount { get; }

    public static DailyAlertRun Create(DateOnly businessDate, DateTimeOffset startedAt, DateTimeOffset finishedAt, int alertCount) =>
        new(businessDate, startedAt, finishedAt, alertCount);
}
