using Microsoft.Extensions.Logging;
using UsMecanic.Application.Rentals;
using UsMecanic.Application.Vehicles;
using UsMecanic.Domain.Notifications;
using UsMecanic.Domain.Problems;
using UsMecanic.Domain.Vehicles;

namespace UsMecanic.Application.Notifications;

/// <summary>
/// Alertes immédiates de problèmes (signalé, immobilisant). L'alerte est inscrite au journal (sans doublon) puis
/// envoyée aux abonnements concernés. Le contenu se limite à l'immatriculation et au n° interne : jamais de texte
/// libre ni de nom. Toute erreur est journalisée (sans donnée personnelle) et avalée : la saisie réussit.
/// </summary>
public sealed partial class ProblemAlertNotifier(
    IEmittedAlertRepository journal,
    IPushSubscriptionRepository subscriptions,
    IVehicleRepository vehicles,
    IRentalRepository rentals,
    PushDelivery delivery,
    PushOptions options,
    TimeProvider clock,
    BusinessCalendar calendar,
    ILogger<ProblemAlertNotifier> logger) : IProblemAlertNotifier
{
    public Task NotifyReportedAsync(Problem problem, CancellationToken cancellationToken) =>
        NotifyAsync(problem, PushEventType.ProblemReported, "Problème signalé", cancellationToken);

    public Task NotifyImmobilizingAsync(Problem problem, CancellationToken cancellationToken) =>
        NotifyAsync(problem, PushEventType.ProblemImmobilizing, "Véhicule immobilisé", cancellationToken);

    private async Task NotifyAsync(Problem problem, PushEventType eventType, string title, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(problem);

        try
        {
            // Journal d'abord : l'alerte est consignée même sans push configuré ou sans abonné concerné.
            var isNew = await journal.TryRecordAsync(EmittedAlert.Create(eventType, problem.Id, problem.VehicleId, clock.GetUtcNow()), cancellationToken);
            if (!isNew || !options.IsEnabled)
            {
                return;
            }

            var vehicle = await vehicles.GetByIdAsync(problem.VehicleId, cancellationToken);
            if (vehicle is null)
            {
                return;
            }

            var today = calendar.Today;
            var covering = await rentals.ListCoveringAsync(today, [vehicle.Id], cancellationToken);
            var userCompanyId = VehicleUserAtDate.Resolve(vehicle.OwnerCompanyId, covering, today).CompanyId;
            var message = BuildMessage(vehicle, problem, title);
            foreach (var subscription in await subscriptions.ListAsync(cancellationToken))
            {
                if (PushAudience.Matches(subscription, eventType, vehicle.OwnerCompanyId, userCompanyId))
                {
                    await SendAsync(subscription, message, eventType, cancellationToken);
                }
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            LogAlertFailed(ex, eventType, problem.Id);
        }
    }

    private async Task SendAsync(PushSubscription subscription, PushMessage message, PushEventType eventType, CancellationToken cancellationToken)
    {
        try
        {
            var status = await delivery.DeliverAsync(subscription, message, cancellationToken);
            if (status == PushSendStatus.Failed)
            {
                LogSendFailed(eventType, subscription.Id);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            LogSendError(ex, eventType, subscription.Id);
        }
    }

    private static PushMessage BuildMessage(Vehicle vehicle, Problem problem, string title)
    {
        var body = string.IsNullOrWhiteSpace(vehicle.InternalNumber)
            ? vehicle.LicensePlate.Value
            : $"{vehicle.LicensePlate.Value} (n° {vehicle.InternalNumber})";
        return new PushMessage(title, body, $"#/vehicles/{vehicle.Id}", $"problem-{problem.Id}");
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Alerte {EventType} non émise pour le problème {ProblemId}")]
    private partial void LogAlertFailed(Exception ex, PushEventType eventType, Guid problemId);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Envoi push {EventType} échoué pour l'abonnement {SubscriptionId}")]
    private partial void LogSendFailed(PushEventType eventType, Guid subscriptionId);

    [LoggerMessage(Level = LogLevel.Error, Message = "Envoi push {EventType} en erreur pour l'abonnement {SubscriptionId}")]
    private partial void LogSendError(Exception ex, PushEventType eventType, Guid subscriptionId);
}
