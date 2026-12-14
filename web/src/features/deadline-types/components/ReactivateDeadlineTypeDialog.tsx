import ReactivateDialog from "../../../shared/components/ReactivateDialog";
import type { DeadlineTypeReactivation } from "../hooks/useDeadlineTypeReactivation";

/** Confirmation de réactivation d'un type d'échéance désactivé (rien si aucun type n'est en cours de réactivation). */
export default function ReactivateDeadlineTypeDialog({ reactivation }: { reactivation: DeadlineTypeReactivation }) {
  const { target, pending, confirm, cancel } = reactivation;
  if (!target) return null;
  return <ReactivateDialog definite="le type d'échéance" name={target.name} submitting={pending} onConfirm={confirm} onClose={cancel} />;
}
