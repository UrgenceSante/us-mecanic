using UsMecanic.Application;
using UsMecanic.Application.Notifications;

namespace UsMecanic.Api.Notifications;

/// <summary>
/// Déclenche le traitement quotidien des alertes. Au démarrage puis chaque minute, il demande au cas d'usage de
/// s'exécuter : celui-ci décide (heure atteinte, jour pas encore traité), ce qui donne le rattrapage au démarrage
/// quand l'API était arrêtée à l'heure prévue. Une erreur est journalisée et le traitement est retenté à la minute suivante.
/// </summary>
internal sealed partial class DailyAlertsHostedService(
    IServiceScopeFactory scopes,
    BusinessCalendar calendar,
    TimeProvider clock,
    ILogger<DailyAlertsHostedService> logger) : BackgroundService
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromMinutes(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(PollInterval, clock);
        DateOnly? handledDay = null;
        do
        {
            // Une fois le jour traité, plus aucune requête avant minuit.
            if (handledDay != calendar.Today && await TryRunAsync(stoppingToken))
            {
                handledDay = calendar.Today;
            }
        }
        while (await WaitNextAsync(timer, stoppingToken));
    }

    private static async Task<bool> WaitNextAsync(PeriodicTimer timer, CancellationToken cancellationToken)
    {
        try
        {
            return await timer.WaitForNextTickAsync(cancellationToken);
        }
        catch (OperationCanceledException)
        {
            return false;
        }
    }

    /// <summary>Renvoie <c>true</c> si le jour est traité (maintenant ou avant), <c>false</c> s'il reste à faire ou en cas d'erreur.</summary>
    private async Task<bool> TryRunAsync(CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var result = await scope.ServiceProvider.GetRequiredService<RunDailyAlerts>().ExecuteAsync(cancellationToken);
            return result.Outcome != DailyRunOutcome.NotYet;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            LogRunFailed(ex);
            return false;
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Traitement quotidien des alertes en échec, nouvelle tentative dans une minute")]
    private partial void LogRunFailed(Exception ex);
}
