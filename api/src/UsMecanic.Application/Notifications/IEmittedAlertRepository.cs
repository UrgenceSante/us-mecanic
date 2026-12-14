using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Port de persistance du journal des alertes émises.</summary>
public interface IEmittedAlertRepository
{
    /// <summary>
    /// Inscrit l'alerte au journal si la clé (type, objet) n'y est pas déjà, de façon atomique (sûr en cas de
    /// concurrence). Renvoie <c>true</c> si l'alerte est nouvelle (elle doit être envoyée), <c>false</c> si elle existait.
    /// </summary>
    Task<bool> TryRecordAsync(EmittedAlert alert, CancellationToken cancellationToken);

    /// <summary>Supprime les entrées émises avant la date donnée (conservation limitée). Renvoie le nombre supprimé.</summary>
    Task<int> PurgeEmittedBeforeAsync(DateTimeOffset cutoff, CancellationToken cancellationToken);
}
