import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deletePushSubscription, listPushSubscriptions } from "./pushSubscriptionsApi";

export const pushSubscriptionKeys = {
  all: ["push-subscriptions"] as const,
  list: () => ["push-subscriptions", "list"] as const,
};

export function usePushSubscriptions() {
  return useQuery({ queryKey: pushSubscriptionKeys.list(), queryFn: listPushSubscriptions });
}

export function useDeletePushSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePushSubscription(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pushSubscriptionKeys.all }),
  });
}
