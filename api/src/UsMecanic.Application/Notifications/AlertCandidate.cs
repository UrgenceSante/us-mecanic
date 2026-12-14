using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>Alerte détectée par le traitement quotidien : l'objet concerné, le véhicule, sa société utilisatrice du jour et le message.</summary>
public sealed record AlertCandidate(
    PushEventType EventType,
    Guid ObjectId,
    Guid VehicleId,
    Guid? OwnerCompanyId,
    Guid? UserCompanyId,
    PushMessage Message);
