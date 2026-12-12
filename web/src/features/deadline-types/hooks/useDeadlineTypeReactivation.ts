import { useState } from "react";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { useReactivateDeadlineType } from "../api/deadlineTypeQueries";
import { deadlineTypeErrorMessage } from "../api/deadlineTypeErrors";
import type { DeadlineType } from "../types/deadlineType";

/** Réactivation d'un type d'échéance : type en cours de confirmation, confirmation et état d'envoi. */
export default function useDeadlineTypeReactivation() {
  const { notifySuccess, notifyError } = useNotifSnack();
  const [target, setTarget] = useState<DeadlineType | undefined>(undefined);
  const reactivate = useReactivateDeadlineType();

  const cancel = () => setTarget(undefined);
  const confirm = () => {
    if (!target) return;
    reactivate.mutate(target.id, {
      onSuccess: () => notifySuccess(`Type « ${target.name} » réactivé`),
      onError: (error) => notifyError(deadlineTypeErrorMessage(error)),
      onSettled: cancel,
    });
  };

  return { target, request: setTarget, cancel, confirm, pending: reactivate.isPending };
}

export type DeadlineTypeReactivation = ReturnType<typeof useDeadlineTypeReactivation>;
