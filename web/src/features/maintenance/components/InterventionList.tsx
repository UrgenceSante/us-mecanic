import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { Button, Chip, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import Amount from "../../../shared/components/Amount";
import InvoiceActions from "../../documents/components/InvoiceActions";
import { formatKm } from "../../mileage/types/format";
import { formatDateOnly } from "../../vehicles/components/vehicleForm";
import type { Intervention } from "../types/intervention";

interface InterventionListProps {
  vehicleId: string;
  interventions: Intervention[];
  /** Absent pour un véhicule sorti du parc : l'action « Supprimer » est alors masquée. */
  onDelete?: (intervention: Intervention) => void;
  /** Absent pour un véhicule sorti du parc : l'action « Modifier le montant » est alors masquée. */
  onEditAmount?: (intervention: Intervention) => void;
}

const touchTarget = { minWidth: 44, minHeight: 44 };

/** Carnet d'entretien : interventions du plus récent au plus ancien (ordre fourni par l'API). */
export default function InterventionList({ vehicleId, interventions, onDelete, onEditAmount }: InterventionListProps) {
  return (
    <Stack gap={1} component="ul" sx={{ listStyle: "none", margin: 0, padding: 0 }}>
      {interventions.map((i, index) => (
        // Séparateur en bordure : un Divider `li` porterait role=separator, interdit dans une liste (axe « list »).
        <Stack key={i.id} component="li" gap={0.5} sx={index > 0 ? { borderTop: 1, borderColor: "divider", pt: 1 } : undefined}>
            <Stack direction="row" alignItems="center" gap={0.5}>
              <Stack flexGrow={1}>
                <Typography fontWeight="bold">{formatDateOnly(i.date)}</Typography>
                {(i.kilometers != null || i.garage) && (
                  <Typography variant="body2" color="text.secondary">
                    {[i.kilometers != null ? formatKm(i.kilometers) : null, i.garage?.name].filter(Boolean).join(" · ")}
                  </Typography>
                )}
              </Stack>
              {i.amount != null && (
                <Amount value={i.amount} fontWeight={500} />
              )}
              {i.amount == null && onEditAmount && (
                <Button
                  size="small"
                  aria-label="Ajouter un montant"
                  sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
                  onClick={() => onEditAmount(i)}
                >
                  + Montant
                </Button>
              )}
              <InvoiceActions
                vehicleId={vehicleId}
                target={{ kind: "intervention", id: i.id }}
                date={formatDateOnly(i.date)}
                documentCount={i.documentCount}
                canAdd
              />
              {onEditAmount && (
                <Tooltip title="Modifier le montant">
                  <IconButton
                    aria-label={`Modifier le montant de l'intervention du ${formatDateOnly(i.date)}`}
                    sx={touchTarget}
                    onClick={() => onEditAmount(i)}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              {onDelete && (
                <Tooltip title="Supprimer">
                  <IconButton
                    aria-label={`Supprimer l'intervention du ${formatDateOnly(i.date)}`}
                    color="error"
                    sx={touchTarget}
                    onClick={() => onDelete(i)}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
            <Typography sx={{ whiteSpace: "pre-wrap" }}>{i.work}</Typography>
            {i.deadlines.length > 0 && (
              <Stack direction="row" gap={0.5} flexWrap="wrap">
                {i.deadlines.map((d) => (
                  <Chip key={d.id} size="small" label={d.typeName ?? "Échéance"} />
                ))}
              </Stack>
            )}
        </Stack>
      ))}
    </Stack>
  );
}
