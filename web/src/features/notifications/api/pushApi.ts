import { isAxiosError } from "axios";
import { apiClient } from "../../../api/client";
import type {
  BrowserSubscription,
  PushSettings,
  PushSubscriptionInfo,
  VapidPublicKey,
} from "../types/push";

const BASE = "api/push-subscriptions";

export async function getVapidPublicKey(): Promise<VapidPublicKey> {
  const { data } = await apiClient.get<VapidPublicKey>(
    "api/push/vapid-public-key",
  );
  return data;
}

/** Abonnement de cet appareil, ou null s'il n'est pas (ou plus) enregistré côté API. */
export async function getCurrentSubscription(
  endpoint: string,
): Promise<PushSubscriptionInfo | null> {
  try {
    const { data } = await apiClient.post<PushSubscriptionInfo>(
      `${BASE}/current`,
      { endpoint },
    );
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}

/** Crée ou met à jour l'abonnement (même endpoint = même abonnement). */
export async function saveSubscription(
  sub: BrowserSubscription,
  settings: PushSettings,
): Promise<PushSubscriptionInfo> {
  const label = settings.label.trim();
  const { data } = await apiClient.put<PushSubscriptionInfo>(BASE, {
    endpoint: sub.endpoint,
    keys: sub.keys,
    label: label === "" ? null : label,
    eventTypes: settings.eventTypes,
    companyIds: settings.companyIds,
  });
  return data;
}

export async function deleteCurrentSubscription(
  endpoint: string,
): Promise<void> {
  await apiClient.delete(`${BASE}/current`, { data: { endpoint } });
}

export async function sendTestNotification(endpoint: string): Promise<void> {
  await apiClient.post(`${BASE}/current/test`, { endpoint });
}
