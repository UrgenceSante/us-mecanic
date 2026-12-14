using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;
using UsMecanic.Infrastructure.Persistence;

namespace UsMecanic.Api.IntegrationTests;

/// <summary>Traitement quotidien des alertes sur PostgreSQL : exécution unique par jour, amorçage, purge du journal.</summary>
public class DailyAlertRunTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private async Task<T> WithScopeAsync<T>(Func<IServiceProvider, Task<T>> action)
    {
        await using var scope = factory.WithWebHostBuilder(b => b.UseSetting("Push:DailyRunAt", "00:00")).Services.CreateAsyncScope();
        return await action(scope.ServiceProvider);
    }

    [Fact]
    public async Task Une_execution_n_est_enregistree_qu_une_fois_par_jour()
    {
        var day = new DateOnly(2030, 1, 15);
        var now = DateTimeOffset.UtcNow;

        await WithScopeAsync(async sp =>
        {
            var runs = sp.GetRequiredService<IDailyAlertRunRepository>();
            await runs.RecordAsync(DailyAlertRun.Create(day, now, now, 3), CancellationToken.None);
            await runs.RecordAsync(DailyAlertRun.Create(day, now, now, 9), CancellationToken.None);
            return 0;
        });

        var (exists, any, stored) = await WithScopeAsync(async sp =>
        {
            var runs = sp.GetRequiredService<IDailyAlertRunRepository>();
            var db = sp.GetRequiredService<UsMecanicDbContext>();
            return (await runs.ExistsAsync(day, CancellationToken.None), await runs.AnyAsync(CancellationToken.None), await db.DailyAlertRuns.AsNoTracking().Where(r => r.BusinessDate == day).ToListAsync());
        });
        Assert.True(exists);
        Assert.True(any);
        Assert.Equal(3, Assert.Single(stored).AlertCount);
    }

    [Fact]
    public async Task La_purge_supprime_les_alertes_anterieures_a_la_date_limite_seulement()
    {
        var now = DateTimeOffset.UtcNow;
        var old = EmittedAlert.Create(PushEventType.DeadlineOverdue, Guid.NewGuid(), Guid.NewGuid(), now.AddMonths(-14));
        var kept = EmittedAlert.Create(PushEventType.DeadlineOverdue, Guid.NewGuid(), Guid.NewGuid(), now.AddMonths(-20));
        var recent = EmittedAlert.Create(PushEventType.DeadlineOverdue, Guid.NewGuid(), Guid.NewGuid(), now.AddMonths(-12));

        var remaining = await WithScopeAsync(async sp =>
        {
            var journal = sp.GetRequiredService<IEmittedAlertRepository>();
            await journal.TryRecordAsync(old, CancellationToken.None);
            await journal.TryRecordAsync(recent, CancellationToken.None);
            await journal.TryRecordAsync(kept, CancellationToken.None);
            await journal.PurgeEmittedBeforeAsync(now.AddMonths(-13), [kept.ObjectId], CancellationToken.None);
            var db = sp.GetRequiredService<UsMecanicDbContext>();
            return await db.EmittedAlerts.AsNoTracking().Where(a => a.ObjectId == old.ObjectId || a.ObjectId == recent.ObjectId || a.ObjectId == kept.ObjectId).Select(a => a.ObjectId).ToListAsync();
        });

        Assert.Equal(new[] { recent.ObjectId, kept.ObjectId }.Order(), remaining.Order());
    }

    [Fact]
    public async Task Le_traitement_s_execute_une_fois_puis_signale_le_jour_deja_traite()
    {
        var first = await WithScopeAsync(sp => sp.GetRequiredService<RunDailyAlerts>().ExecuteAsync(CancellationToken.None));
        var second = await WithScopeAsync(sp => sp.GetRequiredService<RunDailyAlerts>().ExecuteAsync(CancellationToken.None));

        Assert.Contains(first.Outcome, new[] { DailyRunOutcome.Seeded, DailyRunOutcome.Completed });
        Assert.Equal(DailyRunOutcome.AlreadyDone, second.Outcome);
    }
}
