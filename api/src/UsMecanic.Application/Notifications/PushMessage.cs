namespace UsMecanic.Application.Notifications;

/// <summary>Contenu d'une notification push. Aucune donnée personnelle : titre et corps courts, URL relative de clic.</summary>
/// <param name="Title">Titre (type d'alerte).</param>
/// <param name="Body">Corps court.</param>
/// <param name="Url">URL ouverte au clic, relative à l'application.</param>
/// <param name="Tag">Étiquette qui remplace une notification précédente de même tag ; facultative.</param>
public sealed record PushMessage(string Title, string Body, string Url, string? Tag = null);
