import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import { Button, IconButton, List, ListItem, ListItemText } from "@mui/material";
import { useState } from "react";
import { formatDateOnly } from "../../vehicles/components/vehicleForm";
import { formatKm } from "../types/format";
import type { MileageReading } from "../types/mileageReading";

interface MileageHistoryProps {
  readings: MileageReading[];
  /** Faux pour un véhicule sorti du parc : plus de correction possible. */
  editable: boolean;
  onEdit: (reading: MileageReading) => void;
  onDelete: (reading: MileageReading) => void;
}

/** Nombre de relevés montrés avant « Voir tout ». */
export const RECENT_READINGS = 5;

/** Historique des relevés, du plus récent au plus ancien : les 5 derniers, puis « Voir tout ». */
export default function MileageHistory({ readings, editable, onEdit, onDelete }: MileageHistoryProps) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? readings : readings.slice(0, RECENT_READINGS);
  return (
    <>
      <List dense aria-label="Historique des relevés">
        {shown.map((r) => (
          <ListItem
            key={r.id}
            disableGutters
            secondaryAction={
              editable ? (
                <>
                  <IconButton aria-label={`Modifier le relevé du ${formatDateOnly(r.date)}`} onClick={() => onEdit(r)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton aria-label={`Supprimer le relevé du ${formatDateOnly(r.date)}`} onClick={() => onDelete(r)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </>
              ) : undefined
            }
          >
            <ListItemText
              primary={`${formatDateOnly(r.date)} : ${formatKm(r.kilometers)}`}
              secondary={r.reason ? `Motif : ${r.reason}` : undefined}
            />
          </ListItem>
        ))}
      </List>
      {readings.length > RECENT_READINGS && (
        <Button onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Voir moins" : `Voir tout (${readings.length} relevés)`}
        </Button>
      )}
    </>
  );
}
