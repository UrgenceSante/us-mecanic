using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using UsMecanic.Application.Documents;
using UsMecanic.Domain.Documents;
using UsMecanic.Infrastructure.Persistence;

namespace UsMecanic.Api.IntegrationTests;

/// <summary>
/// Un échec au moment du commit (intercepteur de test) doit tout annuler : la suppression d'une intervention ou
/// d'une dépense ne doit perdre ni la ligne, ni ses documents, ni leur contenu.
/// </summary>
public class FailedCommitTests : IClassFixture<ApiFactory>
{
    private static readonly byte[] Pdf = [.. "%PDF-1.7\n"u8, 0x00, 0xFF, 0x10];
    private static readonly DateOnly Day = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-2);

    private readonly ApiFactory _factory;
    private readonly HttpClient _client;

    public FailedCommitTests(ApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateAuthenticatedClient();
    }

    private sealed record IdDto(Guid Id);

    /// <summary>
    /// EF n'ouvre pas de transaction pour une seule commande (rien à intercepter au commit) : on en ouvre une avant
    /// l'enregistrement, puis on échoue une fois les commandes exécutées et avant tout commit.
    /// </summary>
    private sealed class FailingBeforeCommitInterceptor : SaveChangesInterceptor
    {
        public volatile bool Armed;

        public override async ValueTask<InterceptionResult<int>> SavingChangesAsync(
            DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
        {
            if (Armed)
            {
                await eventData.Context!.Database.BeginTransactionAsync(cancellationToken);
            }

            return result;
        }

        public override ValueTask<int> SavedChangesAsync(SaveChangesCompletedEventData eventData, int result, CancellationToken cancellationToken = default) =>
            Armed ? throw new InvalidOperationException("Échec simulé avant le commit") : ValueTask.FromResult(result);
    }

    private static string NewPlate()
    {
        var n = Random.Shared.Next(0, 26 * 26 * 1000 * 26 * 26);
        static char L(int i) => (char)('A' + (i % 26));
        return $"{L(n)}{L(n / 26)}-{n / 676 % 1000:000}-{L(n / 676000)}{L(n / 17576000)}";
    }

    private async Task<Guid> PostIdAsync(string uri, object body)
    {
        var response = await _client.PostAsJsonAsync(new Uri(uri, UriKind.Relative), body);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<IdDto>())!.Id;
    }

    private async Task<Guid> StoreInvoiceAsync(Guid vehicleId, Guid? interventionId, Guid? expenseId)
    {
        var document = Document.CreateInvoice(vehicleId, interventionId, expenseId, null, new DocumentFile("facture.pdf", DocumentContentType.Pdf, Pdf.Length), DateTimeOffset.UtcNow).Value;
        await using var scope = _factory.Services.CreateAsyncScope();
        scope.ServiceProvider.GetRequiredService<IDocumentRepository>().Add(document);
        await scope.ServiceProvider.GetRequiredService<IDocumentStorage>().SaveAsync(document.Id, Pdf, CancellationToken.None);
        return document.Id;
    }

    private async Task<int> CountAsync(string table, string column, Guid id)
    {
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<UsMecanicDbContext>();
        var sql = $"SELECT count(*)::int AS \"Value\" FROM {table} WHERE {column} = {{0}}";
        return await db.Database.SqlQueryRaw<int>(sql, id).SingleAsync();
    }

    private async Task<HttpStatusCode> DeleteWithFailingCommitAsync(string uri)
    {
        var interceptor = new FailingBeforeCommitInterceptor();
        await using var failing = _factory.WithWebHostBuilder(b => b.ConfigureServices(s => s.ConfigureDbContext<UsMecanicDbContext>(o => o.AddInterceptors(interceptor))));
        using var client = failing.CreateClient();
        client.DefaultRequestHeaders.Add(ApiFactory.UserHeader, "testeur");
        interceptor.Armed = true;
        var response = await client.DeleteAsync(new Uri(uri, UriKind.Relative));
        interceptor.Armed = false;
        return response.StatusCode;
    }

    [Fact]
    public async Task Un_echec_du_commit_conserve_l_intervention_ses_documents_et_leur_contenu()
    {
        var vehicleId = await PostIdAsync("/api/vehicles", new { licensePlate = NewPlate(), details = new { brand = "Renault" } });
        var interventionId = await PostIdAsync($"/api/vehicles/{vehicleId}/interventions", new { date = Day, work = "Vidange" });
        var documentId = await StoreInvoiceAsync(vehicleId, interventionId, null);

        var status = await DeleteWithFailingCommitAsync($"/api/vehicles/{vehicleId}/interventions/{interventionId}");

        Assert.True(status == HttpStatusCode.InternalServerError, $"statut {status}");
        Assert.Equal(1, await CountAsync("interventions", "id", interventionId));
        Assert.Equal(1, await CountAsync("documents", "id", documentId));
        Assert.Equal(1, await CountAsync("document_contents", "document_id", documentId));
    }

    [Fact]
    public async Task Un_echec_du_commit_conserve_la_depense_ses_documents_et_leur_contenu()
    {
        var vehicleId = await PostIdAsync("/api/vehicles", new { licensePlate = NewPlate(), details = new { brand = "Renault" } });
        var categoryId = await PostIdAsync("/api/expense-categories", new { name = $"Catégorie {Guid.NewGuid():N}" });
        var expenseId = await PostIdAsync($"/api/vehicles/{vehicleId}/expenses", new { date = Day, categoryId, amount = 42.5m });
        var documentId = await StoreInvoiceAsync(vehicleId, null, expenseId);

        var status = await DeleteWithFailingCommitAsync($"/api/vehicles/{vehicleId}/expenses/{expenseId}");

        Assert.True(status == HttpStatusCode.InternalServerError, $"statut {status}");
        Assert.Equal(1, await CountAsync("expenses", "id", expenseId));
        Assert.Equal(1, await CountAsync("documents", "id", documentId));
        Assert.Equal(1, await CountAsync("document_contents", "document_id", documentId));
    }
}
