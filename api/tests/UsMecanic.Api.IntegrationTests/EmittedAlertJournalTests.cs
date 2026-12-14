using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;
using UsMecanic.Infrastructure.Persistence;

namespace UsMecanic.Api.IntegrationTests;

/// <summary>Journal des alertes émises : écriture sans doublon et alertes de problèmes, sur PostgreSQL.</summary>
public class EmittedAlertJournalTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private sealed record IdDto(Guid Id);

    private async Task<bool> RecordAsync(EmittedAlert alert)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<IEmittedAlertRepository>().TryRecordAsync(alert, CancellationToken.None);
    }

    private async Task<List<EmittedAlert>> JournalOfAsync(Guid objectId)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<UsMecanicDbContext>();
        return await db.EmittedAlerts.AsNoTracking().Where(a => a.ObjectId == objectId).ToListAsync();
    }

    [Fact]
    public async Task La_meme_cle_n_est_inscrite_qu_une_fois_et_un_autre_etat_est_accepte()
    {
        var objectId = Guid.NewGuid();
        var vehicleId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;

        Assert.True(await RecordAsync(EmittedAlert.Create(PushEventType.ProblemReported, objectId, vehicleId, now)));
        Assert.False(await RecordAsync(EmittedAlert.Create(PushEventType.ProblemReported, objectId, vehicleId, now)));
        Assert.True(await RecordAsync(EmittedAlert.Create(PushEventType.ProblemImmobilizing, objectId, vehicleId, now)));

        var journal = await JournalOfAsync(objectId);
        Assert.Equal(2, journal.Count);
        Assert.Equal(vehicleId, journal[0].VehicleId);
    }

    [Fact]
    public async Task Signaler_puis_immobiliser_un_probleme_inscrit_chaque_alerte_une_seule_fois()
    {
        var client = factory.CreateAuthenticatedClient();
        var plate = $"{(char)('A' + Random.Shared.Next(26))}{(char)('A' + Random.Shared.Next(26))}-{Random.Shared.Next(100, 999)}-{(char)('A' + Random.Shared.Next(26))}{(char)('A' + Random.Shared.Next(26))}";
        var vehicle = await client.PostAsJsonAsync(new Uri("/api/vehicles", UriKind.Relative), new { licensePlate = plate, details = new { brand = "Renault" } });
        Assert.Equal(HttpStatusCode.Created, vehicle.StatusCode);
        var report = await client.PostAsJsonAsync(
            new Uri("/api/problems", UriKind.Relative),
            new { licensePlate = plate, date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-1), description = "Voyant moteur", author = "D. Martin" });
        Assert.Equal(HttpStatusCode.Created, report.StatusCode);
        var problemId = (await report.Content.ReadFromJsonAsync<IdDto>(Json))!.Id;

        var nature = (await (await client.PostAsJsonAsync(new Uri("/api/problem-natures", UriKind.Relative), new { name = $"N {Guid.NewGuid():N}" })).Content.ReadFromJsonAsync<IdDto>(Json))!.Id;
        var element = (await (await client.PostAsJsonAsync(new Uri("/api/problem-elements", UriKind.Relative), new { name = $"E {Guid.NewGuid():N}" })).Content.ReadFromJsonAsync<IdDto>(Json))!.Id;
        var analysis = await client.PutAsJsonAsync(new Uri($"/api/problems/{problemId}/analysis", UriKind.Relative), new { natureId = nature, elementId = element, analysis = "HS", immobilized = true });
        Assert.Equal(HttpStatusCode.OK, analysis.StatusCode);

        var journal = await JournalOfAsync(problemId);
        Assert.Equal(
            [PushEventType.ProblemReported, PushEventType.ProblemImmobilizing],
            journal.Select(a => a.EventType).Order().ToArray());
    }
}
