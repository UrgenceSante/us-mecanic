namespace UsMecanic.Domain.Notifications;

/// <summary>Type d'événement pour lequel un appareil peut recevoir une notification push.</summary>
public enum PushEventType
{
    /// <summary>Une échéance devient proche.</summary>
    DeadlineApproaching = 1,

    /// <summary>Une échéance est dépassée.</summary>
    DeadlineOverdue = 2,

    /// <summary>Un problème est signalé.</summary>
    ProblemReported = 3,

    /// <summary>Un problème rend le véhicule immobilisé.</summary>
    ProblemImmobilizing = 4,

    /// <summary>Une action de résolution est en retard.</summary>
    ActionOverdue = 5,
}
