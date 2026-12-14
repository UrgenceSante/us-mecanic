using UsMecanic.Domain.Problems;

namespace UsMecanic.Application.Notifications;

/// <summary>Alertes immédiates de problèmes. Ne lève jamais : un échec n'empêche pas l'enregistrement du problème.</summary>
public interface IProblemAlertNotifier
{
    /// <summary>Un problème vient d'être signalé.</summary>
    Task NotifyReportedAsync(Problem problem, CancellationToken cancellationToken);

    /// <summary>Un problème vient de rendre le véhicule immobilisé.</summary>
    Task NotifyImmobilizingAsync(Problem problem, CancellationToken cancellationToken);
}
