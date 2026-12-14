using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace UsMecanic.Api.IntegrationTests;

/// <summary>Réactivation d'une valeur désactivée, commune à tous les référentiels administrables.</summary>
public class ReferenceReactivationEndpointsTests : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _client;
    private readonly HttpClient _anonymous;

    public ReferenceReactivationEndpointsTests(ApiFactory factory)
    {
        _client = factory.CreateAuthenticatedClient();
        _anonymous = factory.CreateClient();
    }

    private sealed record ReferenceDto(Guid Id, string Name, bool IsActive);

    private static Uri Url(string route, string suffix = "") => new($"{route}{suffix}", UriKind.Relative);

    private async Task<ReferenceDto> CreateAsync(string route)
    {
        var response = await _client.PostAsJsonAsync(Url(route), new { name = $"Ref {Guid.NewGuid():N}" });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ReferenceDto>(Json))!;
    }

    [Theory]
    [InlineData("/api/companies")]
    [InlineData("/api/garages")]
    [InlineData("/api/vehicle-types")]
    [InlineData("/api/deadline-types")]
    [InlineData("/api/expense-categories")]
    [InlineData("/api/document-categories")]
    [InlineData("/api/problem-natures")]
    [InlineData("/api/problem-elements")]
    [InlineData("/api/problem-actors")]
    [InlineData("/api/problem-action-types")]
    [InlineData("/api/problem-constraints")]
    public async Task Une_valeur_desactivee_peut_etre_reactivee_puis_reactivee_sans_effet(string route)
    {
        var item = await CreateAsync(route);
        var deactivated = await _client.PostAsync(Url(route, $"/{item.Id}/deactivate"), null);
        Assert.False((await deactivated.Content.ReadFromJsonAsync<ReferenceDto>(Json))!.IsActive);

        var reactivated = await _client.PostAsync(Url(route, $"/{item.Id}/reactivate"), null);
        var again = await _client.PostAsync(Url(route, $"/{item.Id}/reactivate"), null);

        Assert.Equal(HttpStatusCode.OK, reactivated.StatusCode);
        Assert.True((await reactivated.Content.ReadFromJsonAsync<ReferenceDto>(Json))!.IsActive);
        Assert.Equal(HttpStatusCode.OK, again.StatusCode);
        Assert.True((await again.Content.ReadFromJsonAsync<ReferenceDto>(Json))!.IsActive);
        var proposed = await _client.GetFromJsonAsync<List<ReferenceDto>>(Url(route), Json);
        Assert.Contains(proposed!, i => i.Id == item.Id);
    }

    [Theory]
    [InlineData("/api/companies")]
    [InlineData("/api/garages")]
    [InlineData("/api/vehicle-types")]
    [InlineData("/api/deadline-types")]
    [InlineData("/api/expense-categories")]
    [InlineData("/api/document-categories")]
    [InlineData("/api/problem-natures")]
    [InlineData("/api/problem-elements")]
    [InlineData("/api/problem-actors")]
    [InlineData("/api/problem-action-types")]
    [InlineData("/api/problem-constraints")]
    public async Task Reactiver_une_valeur_inconnue_renvoie_introuvable_et_sans_jeton_non_autorise(string route)
    {
        var id = Guid.NewGuid();

        var unknown = await _client.PostAsync(Url(route, $"/{id}/reactivate"), null);
        var anonymous = await _anonymous.PostAsync(Url(route, $"/{id}/reactivate"), null);

        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
    }
}
