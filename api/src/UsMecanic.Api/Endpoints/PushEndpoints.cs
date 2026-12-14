using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using UsMecanic.Application.Notifications;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Api.Endpoints;

/// <summary>
/// Abonnements push par appareil. L'endpoint d'un abonnement est une donnée sensible : il circule uniquement dans
/// le corps des requêtes (jamais dans l'URL, que les journaux d'accès enregistrent) et n'est jamais renvoyé.
/// </summary>
internal static class PushEndpoints
{
    public sealed record PushKeysRequest(string? P256dh, string? Auth);

    public sealed record PushSubscriptionRequest(
        string? Endpoint,
        PushKeysRequest? Keys,
        string? Label,
        IReadOnlyList<PushEventType>? EventTypes,
        IReadOnlyList<Guid>? CompanyIds);

    public sealed record DeviceRequest(string? Endpoint);

    public static IEndpointRouteBuilder MapPushEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/push/vapid-public-key", (GetVapidPublicKey useCase) => TypedResults.Ok(useCase.Execute()))
            .WithTags("Notifications")
            .WithSummary("Clé publique VAPID ; enabled=false quand les notifications ne sont pas configurées");

        var group = app.MapGroup("/api/push-subscriptions").WithTags("Notifications");

        group.MapGet("/", async (ListPushSubscriptions useCase, CancellationToken ct) =>
                TypedResults.Ok(await useCase.ExecuteAsync(ct)))
            .WithSummary("Liste les abonnements (administration) : libellé et filtres, jamais l'endpoint ni l'utilisateur");

        group.MapPut("/", async (PushSubscriptionRequest request, HttpContext http, ClaimsPrincipal user, UpsertPushSubscription useCase, CancellationToken ct) =>
            {
                var device = DeviceInfoParser.Parse(http.Request.Headers.UserAgent.ToString());
                var details = new PushSubscriptionDetails(
                    request.Endpoint, request.Keys?.P256dh, request.Keys?.Auth, request.Label, request.EventTypes, request.CompanyIds,
                    device.Browser, device.Os);
                var result = await useCase.ExecuteAsync(details, user.FindFirstValue(ClaimTypes.NameIdentifier), ct);
                if (result.IsFailure)
                {
                    return result.Error!.ToProblem();
                }

                var upsert = result.Value;
                return upsert.Created
                    ? TypedResults.Created($"/api/push-subscriptions/{upsert.Subscription.Id}", upsert.Subscription)
                    : TypedResults.Ok(upsert.Subscription);
            })
            .WithSummary("Crée ou met à jour l'abonnement de l'appareil (même endpoint = même abonnement) ; 409 si les notifications sont désactivées");

        group.MapPost("/current", async (DeviceRequest request, GetDevicePushSubscription useCase, CancellationToken ct) =>
                (await useCase.ExecuteAsync(request.Endpoint, ct)).ToOk())
            .WithSummary("Lit l'abonnement de cet appareil (POST : l'endpoint ne doit pas figurer dans l'URL)");

        group.MapPost("/current/test", async (DeviceRequest request, SendTestPush useCase, CancellationToken ct) =>
            {
                var result = await useCase.ExecuteAsync(request.Endpoint, ct);
                return result.IsSuccess ? TypedResults.NoContent() : result.Error!.ToProblem();
            })
            .WithSummary("Envoie « Notification de test » à cet appareil (endpoint dans le corps) ; 409 push.disabled sans clé VAPID");

        group.MapDelete("/current", async ([FromBody] DeviceRequest request, DeletePushSubscription useCase, CancellationToken ct) =>
            {
                var result = await useCase.ExecuteByEndpointAsync(request.Endpoint, ct);
                return result.IsSuccess ? TypedResults.NoContent() : result.Error!.ToProblem();
            })
            .WithSummary("Supprime l'abonnement de cet appareil (endpoint dans le corps)");

        group.MapDelete("/{id:guid}", async (Guid id, DeletePushSubscription useCase, CancellationToken ct) =>
            {
                var result = await useCase.ExecuteAsync(id, ct);
                return result.IsSuccess ? TypedResults.NoContent() : result.Error!.ToProblem();
            })
            .WithSummary("Supprime un abonnement (administration)");

        return app;
    }
}
