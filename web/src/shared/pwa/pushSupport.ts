/** État du navigateur vis-à-vis des notifications push, pour choisir le message à afficher. */
export type PushSupport =
  | "unsupported" // pas de Web Push
  | "ios-install" // iPhone / iPad : installer d'abord l'application sur l'écran d'accueil
  | "denied" // autorisation refusée dans le navigateur
  | "available";

function isIos(): boolean {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  // iPadOS se présente comme un Mac, mais avec un écran tactile.
  return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
}

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    (typeof matchMedia === "function" &&
      matchMedia("(display-mode: standalone)").matches)
  );
}

export function detectPushSupport(): PushSupport {
  if (typeof navigator === "undefined") return "unsupported";
  // Sur iOS, Web Push n'existe que pour une application ajoutée à l'écran d'accueil (iOS 16.4 et plus).
  if (isIos() && !isStandalone()) return "ios-install";
  if (
    !("serviceWorker" in navigator) ||
    typeof window === "undefined" ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return "unsupported";
  }
  return Notification.permission === "denied" ? "denied" : "available";
}

/** Convertit la clé publique VAPID (base64url) au format attendu par pushManager.subscribe. */
export function urlBase64ToUint8Array(
  base64Url: string,
): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
