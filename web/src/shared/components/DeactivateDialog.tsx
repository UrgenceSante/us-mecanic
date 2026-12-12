import ConfirmDialog from "./ConfirmDialog";

interface DeactivateDialogProps {
  /** Référentiel avec article défini, ex. « la société » ou « le garage ». */
  definite: string;
  /** Nom de la valeur à désactiver. */
  name: string;
  /** Accorde le texte au féminin (« Elle ne sera plus proposée »). */
  feminine?: boolean;
  /** Précision sur ce qui reste affiché, ex. « mais restera affichée sur les dépenses existantes ». */
  detail?: string;
  submitting: boolean;
  /** Erreur de l'API, affichée dans le dialogue (qui reste ouvert). */
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Confirmation de désactivation d'une valeur de référentiel (la réactivation passe par `ReactivateDialog`). */
export default function DeactivateDialog({ definite, name, feminine = false, detail, submitting, error, onConfirm, onClose }: DeactivateDialogProps) {
  return (
    <ConfirmDialog
      title={`Désactiver ${definite}`}
      confirmLabel="Désactiver"
      definitive={false}
      submitting={submitting}
      error={error}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      Désactiver {definite}&nbsp;«&nbsp;{name}&nbsp;»&nbsp;? {feminine ? "Elle ne sera plus proposée" : "Il ne sera plus proposé"} à la
      saisie{detail ? `, ${detail}` : ""}.
    </ConfirmDialog>
  );
}
