namespace UsMecanic.Domain.Notifications;

/// <summary>
/// Entrée du journal des alertes émises. La clé (type d'événement, objet) est unique : chaque type d'événement
/// correspond à un seul état de l'objet (ex. problème « signalé », problème « immobilisant »), donc un objet n'est
/// jamais alerté deux fois pour le même état, y compris après un retour en arrière. Aucune donnée personnelle.
/// </summary>
public sealed class EmittedAlert
{
    private EmittedAlert(Guid id, PushEventType eventType, Guid objectId, Guid vehicleId, DateTimeOffset emittedAt)
    {
        Id = id;
        EventType = eventType;
        ObjectId = objectId;
        VehicleId = vehicleId;
        EmittedAt = emittedAt;
    }

    public Guid Id { get; }

    public PushEventType EventType { get; }

    /// <summary>Identifiant de l'objet concerné (problème, échéance, action).</summary>
    public Guid ObjectId { get; }

    public Guid VehicleId { get; }

    public DateTimeOffset EmittedAt { get; }

    public static EmittedAlert Create(PushEventType eventType, Guid objectId, Guid vehicleId, DateTimeOffset now) =>
        new(Guid.CreateVersion7(), eventType, objectId, vehicleId, now);
}
