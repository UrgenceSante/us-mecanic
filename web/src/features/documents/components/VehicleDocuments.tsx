import AddIcon from "@mui/icons-material/Add";
import { Alert, Button, CircularProgress, ListSubheader, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMemo, useState } from "react";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { useDocumentCategories } from "../../document-categories/api/documentCategoryQueries";
import { documentErrorMessage } from "../api/documentErrors";
import { useAddDocument, useDocuments } from "../api/documentQueries";
import AddDocumentDialog from "./AddDocumentDialog";
import DocumentList from "./DocumentList";
import useDocumentActions from "./useDocumentActions";

/** Valeur du filtre « Factures » : ne peut pas être un identifiant de catégorie. */
const INVOICES_FILTER = "invoices";

interface VehicleDocumentsProps {
  vehicleId: string;
}

/** Section « Documents » de la fiche véhicule. Un véhicule sorti du parc peut recevoir des documents. */
export default function VehicleDocuments({ vehicleId }: VehicleDocumentsProps) {
  const { notifySuccess } = useNotifSnack();
  // Une seule entrée de filtre : une catégorie, « Factures » ou rien. Les deux filtres ne se combinent jamais.
  const [filter, setFilter] = useState<string>("");
  const invoicesOnly = filter === INVOICES_FILTER;
  const categoryId = filter === "" || invoicesOnly ? null : filter;
  const [adding, setAdding] = useState(false);
  const documents = useDocuments(vehicleId, categoryId, invoicesOnly);
  const categories = useDocumentCategories(true);
  const add = useAddDocument(vehicleId);
  const { deleteDialog, ...handlers } = useDocumentActions(vehicleId);

  const categoryNames = useMemo(() => new Map((categories.data ?? []).map((c) => [c.id, c.name])), [categories.data]);

  const closeAdd = () => {
    setAdding(false);
    add.reset();
  };

  return (
    <Paper sx={{ padding: 2 }}>
      <Stack gap={1}>
        <Stack direction="row" alignItems="center" gap={2} flexWrap="wrap">
          <Typography variant="h6" component="h2">Documents</Typography>
          <Stack flexGrow={1} />
          <TextField
            select
            size="small"
            label="Catégorie"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">Toutes les catégories</MenuItem>
            <MenuItem value={INVOICES_FILTER}>Factures</MenuItem>
            <ListSubheader>Catégories</ListSubheader>
            {(categories.data ?? []).map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.name}
              </MenuItem>
            ))}
          </TextField>
          <Button startIcon={<AddIcon />} onClick={() => setAdding(true)}>
            Ajouter un document
          </Button>
        </Stack>
        {documents.isLoading && <CircularProgress size={24} aria-label="Chargement des documents" />}
        {documents.isError && <Alert severity="error">{documentErrorMessage(documents.error)}</Alert>}
        {documents.data?.length === 0 && <Typography color="text.secondary">Aucun document</Typography>}
        {documents.data && documents.data.length > 0 && (
          <DocumentList documents={documents.data} categoryNames={categoryNames} {...handlers} />
        )}
      </Stack>
      {adding && (
        <AddDocumentDialog
          submitting={add.isPending}
          error={add.isError ? documentErrorMessage(add.error) : null}
          onSubmit={(upload) =>
            add.mutate(upload, {
              onSuccess: () => {
                notifySuccess("Document ajouté");
                closeAdd();
              },
            })
          }
          onClose={closeAdd}
        />
      )}
      {deleteDialog}
    </Paper>
  );
}
