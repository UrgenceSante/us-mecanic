namespace UsMecanic.Application.Notifications;

/// <summary>Navigateur et système déduits d'un en-tête User-Agent ; <c>null</c> si non détectable.</summary>
public sealed record DeviceInfo(string? Browser, string? Os);

/// <summary>
/// Détection simple du navigateur et du système depuis l'en-tête User-Agent. Seuls les libellés sont conservés,
/// jamais l'en-tête complet.
/// </summary>
public static class DeviceInfoParser
{
    public static DeviceInfo Parse(string? userAgent)
    {
        if (string.IsNullOrWhiteSpace(userAgent))
        {
            return new DeviceInfo(null, null);
        }

        return new DeviceInfo(DetectBrowser(userAgent), DetectOs(userAgent));
    }

    // L'ordre compte : Edge, Samsung et Chrome iOS contiennent aussi « Chrome » ou « Safari ».
    private static string? DetectBrowser(string ua)
    {
        if (Has(ua, "Edg/") || Has(ua, "EdgA/") || Has(ua, "EdgiOS/") || Has(ua, "Edge/"))
        {
            return "Edge";
        }

        if (Has(ua, "SamsungBrowser"))
        {
            return "Samsung";
        }

        if (Has(ua, "Firefox/") || Has(ua, "FxiOS/"))
        {
            return "Firefox";
        }

        if (Has(ua, "Chrome/") || Has(ua, "CriOS/"))
        {
            return "Chrome";
        }

        return Has(ua, "Safari/") ? "Safari" : null;
    }

    private static string? DetectOs(string ua)
    {
        // iPadOS déclare un Mac dans son User-Agent par défaut : seul « iPad » explicite est reconnu.
        if (Has(ua, "iPad"))
        {
            return "iPadOS";
        }

        if (Has(ua, "iPhone") || Has(ua, "iPod"))
        {
            return "iOS";
        }

        if (Has(ua, "Android"))
        {
            return "Android";
        }

        if (Has(ua, "Windows"))
        {
            return "Windows";
        }

        if (Has(ua, "Macintosh") || Has(ua, "Mac OS X"))
        {
            return "macOS";
        }

        return Has(ua, "Linux") || Has(ua, "X11") ? "Linux" : null;
    }

    private static bool Has(string ua, string token) => ua.Contains(token, StringComparison.Ordinal);
}
