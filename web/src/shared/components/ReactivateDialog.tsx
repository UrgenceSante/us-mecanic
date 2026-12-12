import ConfirmDialog from "./ConfirmDialog";

interface ReactivateDialogProps {
  /** Référentiel avec article défini, ex. « la société » ou « le garage ». */
  definite: string;
  /** Nom de la valeur à réactiver. */
  name: string;
  /** Accorde le texte au féminin (« Elle sera de nouveau proposée »). */
  feminine?: boolean;
  submitting: boolean;
  /** Erreur de l'API, affichée dans le dialogue (qui reste ouvert). */
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Confirmation légère de réactivation d'une valeur de référentiel (action non destructrice, bouton non rouge). */
export default function ReactivateDialog({ definite, name, feminine = false, submitting, error, onConfirm, onClose }: ReactivateDialogProps) {
  return (
    <ConfirmDialog
      title={`Réactiver ${definite}`}
      confirmLabel="Réactiver"
      definitive={false}
      destructive={false}
      submitting={submitting}
      error={error}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      Réactiver {definite}&nbsp;«&nbsp;{name}&nbsp;»&nbsp;? {feminine ? "Elle sera de nouveau proposée" : "Il sera de nouveau proposé"} à la saisie.
    </ConfirmDialog>
  );
}
