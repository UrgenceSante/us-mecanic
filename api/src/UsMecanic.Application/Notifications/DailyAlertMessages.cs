using System.Globalization;
using UsMecanic.Domain.Notifications;
using UsMecanic.Domain.Vehicles;

namespace UsMecanic.Application.Notifications;

/// <summary>
/// Contenu des notifications quotidiennes : titre = type d'alerte ; corps = immatriculation, n° interne et objet
/// (nom du type, date ou km dû). Jamais de texte libre ni de donnée personnelle.
/// </summary>
internal static class DailyAlertMessages
{
    public static PushMessage Deadline(PushEventType eventType, Vehicle vehicle, string typeName, DateOnly? dueDate, int? dueKm)
    {
        var title = eventType == PushEventType.DeadlineOverdue ? "Échéance dépassée" : "Échéance proche";
        var due = new List<string>(2);
        if (dueDate is { } date)
        {
            due.Add($"le {Format(date)}");
        }

        if (dueKm is { } km)
        {
            due.Add($"à {km.ToString(CultureInfo.InvariantCulture)} km");
        }

        var body = $"{Label(vehicle)} : {typeName} ({string.Join(" ou ", due)})";
        return new PushMessage(title, body, Url(vehicle), null);
    }

    public static PushMessage Action(Vehicle vehicle, string? typeName, DateOnly dueDate) =>
        new("Action en retard", $"{Label(vehicle)} : {typeName ?? "action"} (prévue le {Format(dueDate)})", Url(vehicle), null);

    private static string Label(Vehicle vehicle) =>
        string.IsNullOrWhiteSpace(vehicle.InternalNumber) ? vehicle.LicensePlate.Value : $"{vehicle.LicensePlate.Value} (n° {vehicle.InternalNumber})";

    private static string Format(DateOnly date) => date.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);

    private static string Url(Vehicle vehicle) => $"#/vehicles/{vehicle.Id}";
}
