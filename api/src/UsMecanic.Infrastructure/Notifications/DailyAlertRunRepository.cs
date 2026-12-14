using Microsoft.EntityFrameworkCore;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;
using UsMecanic.Infrastructure.Persistence;

namespace UsMecanic.Infrastructure.Notifications;

internal sealed class DailyAlertRunRepository(UsMecanicDbContext db) : IDailyAlertRunRepository
{
    public Task<bool> ExistsAsync(DateOnly businessDate, CancellationToken cancellationToken) =>
        db.DailyAlertRuns.AnyAsync(r => r.BusinessDate == businessDate, cancellationToken);

    public Task<bool> AnyAsync(CancellationToken cancellationToken) => db.DailyAlertRuns.AnyAsync(cancellationToken);

    public async Task RecordAsync(DailyAlertRun run, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(run);

        await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            INSERT INTO daily_alert_runs (business_date, started_at, finished_at, alert_count)
            VALUES ({run.BusinessDate}, {run.StartedAt}, {run.FinishedAt}, {run.AlertCount})
            ON CONFLICT (business_date) DO NOTHING
            """,
            cancellationToken);
    }
}
