import { useState, type ReactNode } from "react";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { documentErrorMessage } from "../api/documentErrors";
import { useDeleteDocument } from "../api/documentQueries";
import type { VehicleDocument } from "../types/document";
import DeleteDocumentDialog from "./DeleteDocumentDialog";
import { downloadDocument, openDocument } from "./documentBlob";

interface DocumentActions {
  onOpen: (document: VehicleDocument) => void;
  onDownload: (document: VehicleDocument) => void;
  onDelete: (document: VehicleDocument) => void;
  /** Confirmation de suppression, à rendre dans le composant appelant (null tant qu'aucune suppression n'est demandée). */
  deleteDialog: ReactNode;
}

/** Ouvrir, télécharger et supprimer un document : partagé par la section Documents et les factures d'une ligne. */
export default function useDocumentActions(vehicleId: string): DocumentActions {
  const { notifySuccess, notifyError } = useNotifSnack();
  const [deleting, setDeleting] = useState<VehicleDocument | null>(null);
  const remove = useDeleteDocument(vehicleId);

  const closeDelete = () => {
    setDeleting(null);
    remove.reset();
  };

  // Pas de async/await ici : l'ouverture de l'onglet doit rester synchrone dans le clic (iOS).
  const run = (action: Promise<void>) => action.catch((error: unknown) => notifyError(documentErrorMessage(error)));

  const confirmDelete = () =>
    deleting &&
    remove.mutate(deleting.id, {
      onSuccess: () => {
        notifySuccess("Document supprimé");
        closeDelete();
      },
    });

  return {
    onOpen: (document) => void run(openDocument(document)),
    onDownload: (document) => void run(downloadDocument(document)),
    onDelete: setDeleting,
    deleteDialog: deleting && (
      <DeleteDocumentDialog
        document={deleting}
        submitting={remove.isPending}
        error={remove.isError ? documentErrorMessage(remove.error) : null}
        onConfirm={confirmDelete}
        onClose={closeDelete}
      />
    ),
  };
}
