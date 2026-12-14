import { MenuItem, Stack, TextField } from "@mui/material";
import { useState } from "react";
import FormDialog from "../../../shared/components/FormDialog";
import { useDocumentCategories } from "../../document-categories/api/documentCategoryQueries";
import type { DocumentUpload } from "../types/document";
import DocumentFilePicker from "./DocumentFilePicker";

interface AddDocumentDialogProps {
  /** Facture d'une intervention ou d'une dépense : pas de catégorie. */
  invoice?: boolean;
  submitting: boolean;
  /** Erreur de l'API : la saisie est conservée. */
  error: string | null;
  onSubmit: (upload: DocumentUpload) => void;
  onClose: () => void;
}

export default function AddDocumentDialog({ invoice = false, submitting, error, onSubmit, onClose }: AddDocumentDialogProps) {
  const categories = useDocumentCategories(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [label, setLabel] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const missingFile = submitted && !file && !fileError;
  const missingCategory = !invoice && submitted && categoryId === "";

  const submit = () => {
    setSubmitted(true);
    if (!file || (!invoice && categoryId === "")) return;
    onSubmit({ file, categoryId: invoice ? null : categoryId, label });
  };

  return (
    <FormDialog
      title={invoice ? "Ajouter une facture" : "Ajouter un document"}
      submitLabel={submitting ? "Envoi en cours…" : "Ajouter"}
      submitting={submitting}
      error={error}
      onSubmit={submit}
      onClose={() => !submitting && onClose()}
    >
      <Stack gap={2} paddingTop={1}>
        <DocumentFilePicker
          file={file}
          error={fileError ?? (missingFile ? "Le fichier est obligatoire." : null)}
          onChange={(picked, problem) => {
            setFile(picked);
            setFileError(problem);
          }}
        />
        {!invoice && (
          <TextField
            select
            required
            label="Catégorie"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            error={missingCategory}
            helperText={missingCategory ? "La catégorie est obligatoire." : undefined}
          >
            {(categories.data ?? []).map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.name}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          label="Libellé (facultatif)"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />
      </Stack>
    </FormDialog>
  );
}
