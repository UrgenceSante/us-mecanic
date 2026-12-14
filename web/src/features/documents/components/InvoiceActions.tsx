import NoteAddIcon from "@mui/icons-material/NoteAdd";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import { Button, Stack, Typography } from "@mui/material";
import { useState } from "react";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { documentErrorMessage } from "../api/documentErrors";
import { useAddInvoice } from "../api/documentQueries";
import type { InvoiceTarget } from "../types/document";
import AddDocumentDialog from "./AddDocumentDialog";
import InvoiceListDialog from "./InvoiceListDialog";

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
        <Typography
          variant="body2"
          color="text.secondary"
          title="Une dépense d'utilisation courante ou importée n'a pas de facture"
          aria-label="Facture non applicable : une dépense d'utilisation courante ou importée n'a pas de facture"
        >
          Facture non applicable
        </Typography>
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
