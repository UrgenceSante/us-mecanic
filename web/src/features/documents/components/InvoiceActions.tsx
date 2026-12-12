import NoteAddIcon from "@mui/icons-material/NoteAdd";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import { Box, Button, Stack } from "@mui/material";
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
          sx={{ ...touchTarget, "& .MuiButton-startIcon": { marginRight: { xs: 0, sm: 0.5 }, marginLeft: { xs: 0, sm: -0.5 } } }}
          onClick={() => setAdding(true)}
        >
          <Box component="span" aria-hidden sx={{ display: { xs: "none", sm: "inline" } }}>
            Facture
          </Box>
        </Button>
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
