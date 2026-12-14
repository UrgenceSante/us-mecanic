import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import { documentDisplayName, type VehicleDocument } from "../types/document";

interface DeleteDocumentDialogProps {
  document: VehicleDocument;
  submitting: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export default function DeleteDocumentDialog({ document, submitting, error, onConfirm, onClose }: DeleteDocumentDialogProps) {
  return (
    <ConfirmDialog
      title="Supprimer le document"
      confirmLabel="Supprimer"
      submitting={submitting}
      error={error}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      Supprimer « {documentDisplayName(document)} » ?
    </ConfirmDialog>
  );
}
