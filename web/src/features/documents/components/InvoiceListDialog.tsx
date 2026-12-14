import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { useId } from "react";
import useBelow from "../../../shared/hooks/useBelow";
import { documentErrorMessage } from "../api/documentErrors";
import { useInvoices } from "../api/documentQueries";
import type { InvoiceTarget } from "../types/document";
import DocumentList from "./DocumentList";
import useDocumentActions from "./useDocumentActions";

interface InvoiceListDialogProps {
  vehicleId: string;
  target: InvoiceTarget;
  /** Ex. « l'intervention du 10/05/2026 ». */
  ownerPhrase: string;
  onClose: () => void;
}

const noCategories = new Map<string, string>();

/** Documents d'une intervention ou d'une dépense : ouvrir, télécharger, supprimer comme dans la section Documents. */
export default function InvoiceListDialog({ vehicleId, target, ownerPhrase, onClose }: InvoiceListDialogProps) {
  const titleId = useId();
  const fullScreen = useBelow("sm");
  const invoices = useInvoices(vehicleId, target);
  const actions = useDocumentActions(vehicleId);
  const { deleteDialog, ...handlers } = actions;

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen} aria-labelledby={titleId}>
      <DialogTitle id={titleId}>Factures de {ownerPhrase}</DialogTitle>
      <DialogContent>
        {invoices.isLoading && <CircularProgress size={24} aria-label="Chargement des factures" />}
        {invoices.isError && <Alert severity="error">{documentErrorMessage(invoices.error)}</Alert>}
        {invoices.data?.length === 0 && <Typography color="text.secondary">Aucune facture</Typography>}
        {invoices.data && invoices.data.length > 0 && (
          <DocumentList documents={invoices.data} categoryNames={noCategories} showCategory={false} {...handlers} />
        )}
      </DialogContent>
      <DialogActions>
        <Button sx={{ minHeight: 44 }} onClick={onClose}>
          Fermer
        </Button>
      </DialogActions>
      {deleteDialog}
    </Dialog>
  );
}
