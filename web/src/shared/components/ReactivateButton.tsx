import RestoreIcon from "@mui/icons-material/Restore";
import { IconButton, Tooltip } from "@mui/material";

interface ReactivateButtonProps {
  /** Nom de la valeur, repris dans le nom accessible (« Réactiver X »). */
  name: string;
  disabled?: boolean;
  /** Zone tactile agrandie (44 px) pour les cartes mobiles. */
  touch?: boolean;
  onClick: () => void;
}

/** Bouton icône « Réactiver » d'une ligne désactivée d'un écran d'administration. */
export default function ReactivateButton({ name, disabled = false, touch = false, onClick }: ReactivateButtonProps) {
  return (
    <Tooltip title="Réactiver">
      <IconButton sx={touch ? { width: 44, height: 44 } : undefined} aria-label={`Réactiver ${name}`} disabled={disabled} onClick={onClick}>
        <RestoreIcon />
      </IconButton>
    </Tooltip>
  );
}
