import ReactivateDialog from "../../../shared/components/ReactivateDialog";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { useReactivateDeadlineType } from "../api/deadlineTypeQueries";
import { deadlineTypeErrorMessage } from "../api/deadlineTypeErrors";
import type { DeadlineType } from "../types/deadlineType";

interface Props {
  type: DeadlineType;
  onClose: () => void;
}

/** Confirmation et réactivation d'un type d'échéance désactivé. */
export default function ReactivateDeadlineTypeDialog({ type, onClose }: Props) {
  const { notifySuccess, notifyError } = useNotifSnack();
  const reactivate = useReactivateDeadlineType();

  const handleConfirm = () =>
    reactivate.mutate(type.id, {
      onSuccess: () => notifySuccess(`Type « ${type.name} » réactivé`),
      onError: (error) => notifyError(deadlineTypeErrorMessage(error)),
      onSettled: onClose,
    });

  return <ReactivateDialog definite="le type d'échéance" name={type.name} submitting={reactivate.isPending} onConfirm={handleConfirm} onClose={onClose} />;
}
