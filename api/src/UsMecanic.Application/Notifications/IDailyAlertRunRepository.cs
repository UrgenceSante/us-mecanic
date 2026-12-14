using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Port de persistance des exécutions du traitement quotidien.</summary>
public interface IDailyAlertRunRepository
{
    /// <summary>Indique si le jour métier a déjà été traité.</summary>
    Task<bool> ExistsAsync(DateOnly businessDate, CancellationToken cancellationToken);

    /// <summary>Indique si le traitement a déjà tourné au moins une fois (sinon le prochain est l'amorçage).</summary>
    Task<bool> AnyAsync(CancellationToken cancellationToken);

    /// <summary>Enregistre l'exécution ; sans effet si le jour y est déjà (deux instances le même jour).</summary>
    Task RecordAsync(DailyAlertRun run, CancellationToken cancellationToken);
}
