import { isAxiosError } from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteCurrentSubscription,
  saveSubscription,
  sendTestNotification,
} from "../api/pushApi";
import { pushKeys, useCurrentSubscription } from "../api/pushQueries";
import type { BrowserSubscription, PushSettings } from "../types/push";
import { urlBase64ToUint8Array } from "../../../shared/pwa/pushSupport";

const SW_READY_TIMEOUT_MS = 10000;

/** Service worker prêt, ou erreur claire au bout de 10 s (au lieu d'un chargement infini). */
async function readyRegistration(): Promise<ServiceWorkerRegistration> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new Error("Le service worker n'est pas prêt. Rechargez la page."),
        ),
      SW_READY_TIMEOUT_MS,
    );
  });
  try {
    return await Promise.race([navigator.serviceWorker.ready, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function currentBrowserSubscription(): Promise<PushSubscription | null> {
  const registration = await readyRegistration();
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
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["push"] }),
      queryClient.invalidateQueries({ queryKey: ["push-subscriptions"] }),
    ]);

  const activate = useMutation({
    mutationFn: async (settings: PushSettings) => {
      if ((await Notification.requestPermission()) !== "granted")
        throw new PermissionDeniedError();
      const registration = await readyRegistration();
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
      try {
        await deleteCurrentSubscription(sub.endpoint);
      } catch (error) {
        // 404 : déjà supprimé côté API, l'objectif est atteint.
        if (!(isAxiosError(error) && error.response?.status === 404))
          throw error;
      }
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
    // Un 404 (abonnement expiré) doit ramener l'écran à « Activer ».
    onSettled: invalidate,
  });

  return {
    loading: browser.isLoading || (endpoint !== null && current.isLoading),
    loadError: browser.isError
      ? browser.error
      : current.isError
        ? current.error
        : null,
    /** Abonnement enregistré côté API pour cet appareil, sinon null. */
    subscription: endpoint !== null ? (current.data ?? null) : null,
    activate,
    update,
    deactivate,
    test,
  };
}
