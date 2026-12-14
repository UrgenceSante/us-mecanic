import NoteAddIcon from "@mui/icons-material/NoteAdd";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import { Box, Button, Stack, Tooltip, Typography } from "@mui/material";
import { useId, useState } from "react";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { documentErrorMessage } from "../api/documentErrors";
import { useAddInvoice } from "../api/documentQueries";
import type { InvoiceTarget } from "../types/document";
import AddDocumentDialog from "./AddDocumentDialog";
import InvoiceListDialog from "./InvoiceListDialog";

/** Masqué à l'écran, lu par les lecteurs d'écran (équivalent de `visuallyHidden`). */
const visuallyHidden = { border: 0, clip: "rect(0 0 0 0)", height: "1px", margin: "-1px", overflow: "hidden", padding: 0, position: "absolute", whiteSpace: "nowrap", width: "1px" } as const;

interface InvoiceActionsProps {
  vehicleId: string;
  target: InvoiceTarget;
  /** Date de la ligne, déjà formatée (JJ/MM/AAAA). */
  date: string;
  documentCount: number;
  /** Faux pour une dépense d'utilisation courante ou importée : pas d'ajout (l'API répond 409). */
  canAdd: boolean;
}

const touchTarget = { minWidth: 44, minHeight: 44 };

/** Indicateur du nombre de documents (ouvre la liste) et action « Ajouter une facture » d'une ligne du carnet ou des dépenses. */
export default function InvoiceActions({ vehicleId, target, date, documentCount, canAdd }: InvoiceActionsProps) {
  const { notifySuccess } = useNotifSnack();
  const helpId = useId();
  const [listing, setListing] = useState(false);
  const [adding, setAdding] = useState(false);
  const add = useAddInvoice(vehicleId, target);
  const ownerPhrase = `${target.kind === "intervention" ? "l'intervention" : "la dépense"} du ${date}`;
  const countLabel = `${documentCount} ${documentCount > 1 ? "factures" : "facture"}`;

  const closeAdd = () => {
    setAdding(false);
    add.reset();
  };

  return (
    <Stack direction="row" alignItems="center" sx={{ whiteSpace: "nowrap" }}>
      {documentCount > 0 && (
        <Button
          size="small"
          color="inherit"
          aria-label={countLabel}
          startIcon={<AttachFileIcon fontSize="small" />}
          sx={touchTarget}
          onClick={() => setListing(true)}
        >
          {documentCount}
        </Button>
      )}
      {canAdd && (
        <Button
          size="small"
          aria-label={`Ajouter une facture à ${ownerPhrase}`}
          title="Ajouter une facture"
          startIcon={<NoteAddIcon fontSize="small" />}
          sx={touchTarget}
          onClick={() => setAdding(true)}
        >
          Facture
        </Button>
      )}
      {!canAdd && documentCount === 0 && (
        <>
          <Tooltip title="Une dépense d'utilisation courante ou importée n'a pas de facture">
            <Typography variant="body2" color="text.secondary" tabIndex={0} aria-describedby={helpId}>
              Facture non applicable
            </Typography>
          </Tooltip>
          <Box component="span" id={helpId} sx={visuallyHidden}>Une dépense d'utilisation courante ou importée n'a pas de facture</Box>
        </>
      )}
      {listing && <InvoiceListDialog vehicleId={vehicleId} target={target} ownerPhrase={ownerPhrase} onClose={() => setListing(false)} />}
      {adding && (
        <AddDocumentDialog
          invoice
          submitting={add.isPending}
          error={add.isError ? documentErrorMessage(add.error) : null}
          onSubmit={(upload) =>
            add.mutate(upload, {
              onSuccess: () => {
                notifySuccess("Facture ajoutée");
                closeAdd();
              },
            })
          }
          onClose={closeAdd}
        />
      )}
    </Stack>
  );
}
