using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Problems;

namespace UsMecanic.UnitTests.TestDoubles;

/// <summary>Notificateur d'alertes de problèmes qui mémorise les appels.</summary>
internal sealed class NoProblemAlerts : IProblemAlertNotifier
{
    public List<Guid> Reported { get; } = [];

    public List<Guid> Immobilizing { get; } = [];

    public Task NotifyReportedAsync(Problem problem, CancellationToken cancellationToken)
    {
        Reported.Add(problem.Id);
        return Task.CompletedTask;
    }

    public Task NotifyImmobilizingAsync(Problem problem, CancellationToken cancellationToken)
    {
        Immobilizing.Add(problem.Id);
        return Task.CompletedTask;
    }
}
