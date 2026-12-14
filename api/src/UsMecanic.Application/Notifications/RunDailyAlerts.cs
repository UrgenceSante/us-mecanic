using Microsoft.Extensions.Logging;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>
/// Traitement quotidien des alertes d'échéances et d'actions. Il ne s'exécute qu'une fois par jour métier, à partir de
/// l'heure configurée (donc aussi au démarrage de l'API si l'heure est passée : rattrapage). Les alertes nouvelles
/// (absentes du journal) sont inscrites puis envoyées aux abonnements concernés ; la toute première exécution se
/// contente d'inscrire les états existants au journal (amorçage silencieux). Le journal est ensuite purgé de ses
/// entrées de plus de 13 mois, hors états encore détectés ce jour-là. Le journal est écrit avant l'envoi : un arrêt
/// entre les deux perd l'alerte, mais ne produit jamais de doublon. Logs : identifiants techniques seulement.
/// </summary>
public sealed partial class RunDailyAlerts(
    DailyAlertCandidates candidates,
    IEmittedAlertRepository journal,
    IDailyAlertRunRepository runs,
    IPushSubscriptionRepository subscriptions,
    PushDelivery delivery,
    PushOptions pushOptions,
    DailyAlertOptions options,
    TimeProvider clock,
    BusinessCalendar calendar,
    ILogger<RunDailyAlerts> logger)
{
    public async Task<DailyRunResult> ExecuteAsync(CancellationToken cancellationToken)
    {
        var today = calendar.Today;
        if (calendar.TimeOfDay < options.RunAt)
        {
            return new DailyRunResult(DailyRunOutcome.NotYet);
        }

        if (await runs.ExistsAsync(today, cancellationToken))
        {
            return new DailyRunResult(DailyRunOutcome.AlreadyDone);
        }

        var startedAt = clock.GetUtcNow();
        var seeding = !await runs.AnyAsync(cancellationToken);
        IReadOnlyList<PushSubscription> allSubscriptions = seeding || !pushOptions.IsEnabled ? [] : await subscriptions.ListAsync(cancellationToken);

        var created = 0;
        var detected = await candidates.CollectAsync(cancellationToken);
        foreach (var candidate in detected)
        {
            var alert = EmittedAlert.Create(candidate.EventType, candidate.ObjectId, candidate.VehicleId, clock.GetUtcNow());
            if (!await journal.TryRecordAsync(alert, cancellationToken))
            {
                continue;
            }

            created++;
            foreach (var subscription in allSubscriptions)
            {
                if (PushAudience.Matches(subscription, candidate.EventType, candidate.OwnerCompanyId, candidate.UserCompanyId))
                {
                    await SendAsync(subscription, candidate, cancellationToken);
                }
            }
        }

        await runs.RecordAsync(DailyAlertRun.Create(today, startedAt, clock.GetUtcNow(), created), cancellationToken);
        await PurgeAsync([.. detected.Select(c => c.ObjectId)], cancellationToken);
        LogCompleted(today, seeding, created);
        return new DailyRunResult(seeding ? DailyRunOutcome.Seeded : DailyRunOutcome.Completed, created);
    }

    private async Task SendAsync(PushSubscription subscription, AlertCandidate candidate, CancellationToken cancellationToken)
    {
        try
        {
            var message = candidate.Message with { Tag = $"{candidate.EventType}-{candidate.ObjectId}" };
            if (await delivery.DeliverAsync(subscription, message, cancellationToken) == PushSendStatus.Failed)
            {
                LogSendFailed(candidate.EventType, candidate.ObjectId, subscription.Id);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            LogSendError(ex, candidate.EventType, candidate.ObjectId, subscription.Id);
        }
    }

    // Les états encore détectés ce jour ne sont jamais purgés : ils seraient réalertés à tort.
    private async Task PurgeAsync(IReadOnlyCollection<Guid> stillDetected, CancellationToken cancellationToken)
    {
        try
        {
            var cutoff = clock.GetUtcNow().AddMonths(-options.JournalRetentionMonths);
            var purged = await journal.PurgeEmittedBeforeAsync(cutoff, stillDetected, cancellationToken);
            if (purged > 0)
            {
                LogPurged(purged);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            LogPurgeFailed(ex);
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Traitement quotidien {Date} terminé (amorçage : {Seeding}) : {Created} nouvelle(s) alerte(s)")]
    private partial void LogCompleted(DateOnly date, bool seeding, int created);

    [LoggerMessage(Level = LogLevel.Information, Message = "Journal des alertes purgé : {Purged} entrée(s) supprimée(s)")]
    private partial void LogPurged(int purged);

    [LoggerMessage(Level = LogLevel.Error, Message = "Purge du journal des alertes en échec")]
    private partial void LogPurgeFailed(Exception ex);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Envoi push {EventType} échoué pour l'objet {ObjectId}, abonnement {SubscriptionId}")]
    private partial void LogSendFailed(PushEventType eventType, Guid objectId, Guid subscriptionId);

    [LoggerMessage(Level = LogLevel.Error, Message = "Envoi push {EventType} en erreur pour l'objet {ObjectId}, abonnement {SubscriptionId}")]
    private partial void LogSendError(Exception ex, PushEventType eventType, Guid objectId, Guid subscriptionId);
}
