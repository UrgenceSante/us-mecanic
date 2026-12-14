using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.UnitTests.TestDoubles;

/// <summary>Exécutions du traitement quotidien en mémoire, avec la même unicité par jour que la base.</summary>
internal sealed class InMemoryDailyAlertRunRepository : IDailyAlertRunRepository
{
    public List<DailyAlertRun> Saved { get; } = [];

    public Task<bool> ExistsAsync(DateOnly businessDate, CancellationToken cancellationToken) =>
        Task.FromResult(Saved.Exists(r => r.BusinessDate == businessDate));

    public Task<bool> AnyAsync(CancellationToken cancellationToken) => Task.FromResult(Saved.Count > 0);

    public Task RecordAsync(DailyAlertRun run, CancellationToken cancellationToken)
    {
        if (!Saved.Exists(r => r.BusinessDate == run.BusinessDate))
        {
            Saved.Add(run);
        }

        return Task.CompletedTask;
    }
}
