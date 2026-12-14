namespace UsMecanic.Application.Notifications;

/// <summary>Issue d'une tentative de traitement quotidien.</summary>
public enum DailyRunOutcome
{
    /// <summary>L'heure d'exécution n'est pas atteinte.</summary>
    NotYet,

    /// <summary>Le jour a déjà été traité.</summary>
    AlreadyDone,

    /// <summary>Premier traitement : états existants inscrits au journal sans envoi.</summary>
    Seeded,

    /// <summary>Traitement normal : nouvelles alertes inscrites et envoyées.</summary>
    Completed,
}

public sealed record DailyRunResult(DailyRunOutcome Outcome, int NewAlerts = 0);
