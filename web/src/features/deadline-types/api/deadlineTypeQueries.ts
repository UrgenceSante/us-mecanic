import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "../../dashboard/api/dashboardQueries";
import { vehicleDeadlineKeys } from "../../vehicle-deadlines/api/vehicleDeadlineKeys";
import {
  assignDeadlineType,
  createDeadlineType,
  deactivateDeadlineType,
  getDeadlineThresholds,
  listDeadlineTypes,
  reactivateDeadlineType,
  updateDeadlineThresholds,
  updateDeadlineType,
} from "./deadlineTypesApi";
import type { AssignDeadlineTypeInput, DeadlineThresholds, DeadlineTypeInput } from "../types/deadlineType";

export const deadlineTypeKeys = {
  all: ["deadline-types"] as const,
  list: (includeInactive: boolean) => ["deadline-types", "list", { includeInactive }] as const,
};

export const deadlineThresholdKeys = {
  all: ["deadline-thresholds"] as const,
};

export function useDeadlineTypes(includeInactive = false) {
  return useQuery({
    queryKey: deadlineTypeKeys.list(includeInactive),
    queryFn: () => listDeadlineTypes(includeInactive),
  });
}

export function useDeadlineThresholds() {
  return useQuery({
    queryKey: deadlineThresholdKeys.all,
    queryFn: getDeadlineThresholds,
  });
}

function useInvalidateTypes() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: deadlineTypeKeys.all });
}

export function useCreateDeadlineType() {
  const onSuccess = useInvalidateTypes();
  return useMutation({
    mutationFn: (input: DeadlineTypeInput) => createDeadlineType(input),
    onSuccess,
  });
}

export function useUpdateDeadlineType() {
  const onSuccess = useInvalidateTypes();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: DeadlineTypeInput }) => updateDeadlineType(id, input),
    onSuccess,
  });
}

export function useDeactivateDeadlineType() {
  const onSuccess = useInvalidateTypes();
  return useMutation({
    mutationFn: (id: string) => deactivateDeadlineType(id),
    onSuccess,
  });
}

export function useReactivateDeadlineType() {
  const onSuccess = useInvalidateTypes();
  return useMutation({
    mutationFn: (id: string) => reactivateDeadlineType(id),
    onSuccess,
  });
}

/** L'ajout en lot crée des échéances : on invalide celles des véhicules et le tableau de bord. */
export function useAssignDeadlineType(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AssignDeadlineTypeInput) => assignDeadlineType(id, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: vehicleDeadlineKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });
}

/** Les seuils globaux changent l'état « proche » des types sans seuil propre : on invalide aussi les types. */
export function useUpdateDeadlineThresholds() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (thresholds: DeadlineThresholds) => updateDeadlineThresholds(thresholds),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: deadlineThresholdKeys.all }),
        queryClient.invalidateQueries({ queryKey: deadlineTypeKeys.all }),
      ]),
  });
}
