import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteCurrentSubscription,
  saveSubscription,
  sendTestNotification,
} from "../api/pushApi";
import { pushKeys, useCurrentSubscription } from "../api/pushQueries";
import type { BrowserSubscription, PushSettings } from "../types/push";
import { urlBase64ToUint8Array } from "../../../shared/pwa/pushSupport";

async function currentBrowserSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

function toBrowserSubscription(sub: PushSubscription): BrowserSubscription {
  const json = sub.toJSON();
  return {
    endpoint: sub.endpoint,
    keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" },
  };
}

/** Résultat d'une demande d'activation : permission refusée par l'utilisateur ou abonnement créé. */
export class PermissionDeniedError extends Error {}

/** Abonnement push de l'appareil courant : état, activation, mise à jour des réglages, désactivation, test. */
export function useDevicePush(enabled: boolean, publicKey: string | null) {
  const queryClient = useQueryClient();
  // Endpoint de l'abonnement navigateur (null sans abonnement) ; le service worker doit être prêt.
  const browser = useQuery({
    queryKey: pushKeys.browser,
    queryFn: async () => (await currentBrowserSubscription())?.endpoint ?? null,
    enabled,
    retry: false,
  });
  const endpoint = browser.data ?? null;

  const current = useCurrentSubscription(endpoint);
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["push"] });

  const activate = useMutation({
    mutationFn: async (settings: PushSettings) => {
      if ((await Notification.requestPermission()) !== "granted")
        throw new PermissionDeniedError();
      const registration = await navigator.serviceWorker.ready;
      const sub =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey ?? ""),
        }));
      const saved = await saveSubscription(
        toBrowserSubscription(sub),
        settings,
      );
      return saved;
    },
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: async (settings: PushSettings) => {
      const sub = await currentBrowserSubscription();
      if (!sub) throw new Error("Aucun abonnement sur cet appareil.");
      return saveSubscription(toBrowserSubscription(sub), settings);
    },
    onSuccess: invalidate,
  });

  const deactivate = useMutation({
    mutationFn: async () => {
      const sub = await currentBrowserSubscription();
      if (!sub) return;
      await deleteCurrentSubscription(sub.endpoint);
      await sub.unsubscribe();
    },
    onSuccess: invalidate,
  });

  const test = useMutation({
    mutationFn: async () => {
      const sub = await currentBrowserSubscription();
      if (!sub) throw new Error("Aucun abonnement sur cet appareil.");
      await sendTestNotification(sub.endpoint);
    },
  });

  return {
    loading: browser.isLoading || (endpoint !== null && current.isLoading),
    loadError: current.isError ? current.error : null,
    /** Abonnement enregistré côté API pour cet appareil, sinon null. */
    subscription: endpoint !== null ? (current.data ?? null) : null,
    activate,
    update,
    deactivate,
    test,
  };
}
