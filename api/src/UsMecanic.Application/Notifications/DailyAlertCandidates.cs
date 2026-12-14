using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using UsMecanic.Application.Dashboard;
using UsMecanic.Application.Problems;
using UsMecanic.Application.Problems.References;
using UsMecanic.Application.Rentals;
using UsMecanic.Application.Vehicles;
using UsMecanic.Domain.Deadlines;
using UsMecanic.Domain.Notifications;
using UsMecanic.Domain.Problems;
using UsMecanic.Domain.Vehicles;

namespace UsMecanic.Application.Notifications;

/// <summary>
/// Détecte l'état du jour : échéances « Proche » et « Dépassée » (règles du tableau de bord) et actions de résolution
/// non closes dont l'échéance est strictement antérieure à aujourd'hui (règle <see cref="Problem.BlockingLevelAt"/>).
/// Les véhicules sortis du parc sont ignorés ; les échéances désactivées ou closes ne sont jamais remontées.
/// </summary>
public sealed class DailyAlertCandidates(
    ListDashboardDeadlines deadlines,
    IVehicleRepository vehicles,
    IRentalRepository rentals,
    IProblemRepository problems,
    IProblemReferenceRepository<ProblemActionType> actionTypes,
    BusinessCalendar calendar)
{
    public async Task<IReadOnlyList<AlertCandidate>> CollectAsync(CancellationToken cancellationToken)
    {
        var today = calendar.Today;
        var fleet = (await vehicles.ListAsync(new VehicleFilter(), cancellationToken))
            .Where(v => v.Status != VehicleStatus.Retired)
            .ToDictionary(v => v.Id);
        var covering = (await rentals.ListCoveringAsync(today, null, cancellationToken)).ToLookup(r => r.VehicleId);
        var candidates = new List<AlertCandidate>();

        foreach (var line in await deadlines.ExecuteAsync(new DashboardDeadlineFilter(), cancellationToken))
        {
            var eventType = line.Status == DeadlineStatus.Overdue ? PushEventType.DeadlineOverdue : PushEventType.DeadlineApproaching;
            if (fleet.TryGetValue(line.Vehicle.Id, out var vehicle))
            {
                var message = DailyAlertMessages.Deadline(eventType, vehicle, line.DeadlineType.Name, line.DueDate, line.DueKm);
                candidates.Add(ToCandidate(eventType, OccurrenceKey(line), vehicle, covering, today, message));
            }
        }

        var overdue = new List<(ProblemAction Action, Vehicle Vehicle)>();
        foreach (var problem in await problems.ListFleetAsync(new FleetProblemFilter(), cancellationToken))
        {
            if (fleet.TryGetValue(problem.VehicleId, out var vehicle))
            {
                overdue.AddRange(problem.Actions
                    .Where(a => !a.IsClosed && a.DueDate < today)
                    .Select(a => (a, vehicle)));
            }
        }

        if (overdue.Count > 0)
        {
            var typeNames = (await actionTypes.ListAsync(includeInactive: true, cancellationToken)).ToDictionary(t => t.Id, t => t.Name);
            foreach (var (action, vehicle) in overdue)
            {
                var message = DailyAlertMessages.Action(vehicle, typeNames.GetValueOrDefault(action.TypeId), action.DueDate!.Value);
                candidates.Add(ToCandidate(PushEventType.ActionOverdue, action.Id, vehicle, covering, today, message));
            }
        }

        return candidates;
    }

    /// <summary>
    /// Clé d'occurrence d'une échéance : une échéance périodique garde son identifiant après réalisation, mais change de
    /// date et de km dus ; chaque occurrence a donc sa propre clé au journal (déterministe, stable d'un jour à l'autre).
    /// </summary>
    public static Guid OccurrenceKey(DashboardDeadlineDto line)
    {
        var text = string.Create(CultureInfo.InvariantCulture, $"{line.Id:N}|{line.DueDate:yyyy-MM-dd}|{line.DueKm}");
        return new Guid(SHA256.HashData(Encoding.UTF8.GetBytes(text)).AsSpan(0, 16));
    }

    private static AlertCandidate ToCandidate(
        PushEventType eventType,
        Guid objectId,
        Vehicle vehicle,
        ILookup<Guid, Domain.Rentals.Rental> covering,
        DateOnly today,
        PushMessage message)
    {
        var userCompanyId = VehicleUserAtDate.Resolve(vehicle.OwnerCompanyId, covering[vehicle.Id], today).CompanyId;
        return new AlertCandidate(eventType, objectId, vehicle.Id, vehicle.OwnerCompanyId, userCompanyId, message);
    }
}
