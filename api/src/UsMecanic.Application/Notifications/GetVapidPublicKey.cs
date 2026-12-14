namespace UsMecanic.Application.Notifications;

/// <summary>Donne au front la clé publique VAPID, ou l'état « désactivé » quand aucune clé n'est configurée.</summary>
public sealed class GetVapidPublicKey(PushOptions options)
{
    public VapidPublicKeyDto Execute() =>
        options.IsEnabled ? new VapidPublicKeyDto(true, options.PublicKey!.Trim()) : new VapidPublicKeyDto(false, null);
}
