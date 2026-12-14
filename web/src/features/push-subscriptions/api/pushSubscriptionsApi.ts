import { apiClient } from "../../../api/client";
import type { PushSubscription } from "../types/pushSubscription";

const BASE = "api/push-subscriptions";

export async function listPushSubscriptions(): Promise<PushSubscription[]> {
  const { data } = await apiClient.get<PushSubscription[]>(BASE);
  return data;
}

export async function deletePushSubscription(id: string): Promise<void> {
  await apiClient.delete(`${BASE}/${id}`);
}
