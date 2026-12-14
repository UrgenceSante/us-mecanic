import { useQuery } from "@tanstack/react-query";
import { getCurrentSubscription, getVapidPublicKey } from "./pushApi";

export const pushKeys = {
  vapid: ["push", "vapid"] as const,
  browser: ["push", "browser"] as const,
  current: (endpoint: string | null) =>
    ["push", "current", { endpoint }] as const,
};

export function useVapidPublicKey() {
  return useQuery({ queryKey: pushKeys.vapid, queryFn: getVapidPublicKey });
}

/** Abonnement API correspondant à l'endpoint du navigateur ; inactif sans abonnement navigateur. */
export function useCurrentSubscription(endpoint: string | null) {
  return useQuery({
    queryKey: pushKeys.current(endpoint),
    queryFn: () => getCurrentSubscription(endpoint as string),
    enabled: endpoint !== null,
  });
}
