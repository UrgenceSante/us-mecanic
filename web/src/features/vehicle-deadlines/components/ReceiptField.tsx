import { Button, FormHelperText, FormLabel } from "@mui/material";
import DocumentFilePicker from "../../documents/components/DocumentFilePicker";

interface ReceiptFieldProps {
  file: File | null;
  error: string | null;
  onChange: (file: File | null, error: string | null) => void;
}

/** Justificatif facultatif de la réalisation ; « Retirer » efface le fichier et l'erreur éventuelle. */
export default function ReceiptField({ file, error, onChange }: ReceiptFieldProps) {
  return (
    <div role="group" aria-labelledby="receipt-label" style={{ marginTop: 8 }}>
      <FormLabel id="receipt-label" component="div">
        Justificatif (facultatif)
      </FormLabel>
      <FormHelperText sx={{ marginTop: 0, marginBottom: 0.5 }}>PDF, JPEG ou PNG, 10 Mo max</FormHelperText>
      <DocumentFilePicker file={file} error={error} onChange={onChange} />
      {(file || error) && (
        <Button size="small" onClick={() => onChange(null, null)}>
          Retirer
        </Button>
      )}
    </div>
  );
}
