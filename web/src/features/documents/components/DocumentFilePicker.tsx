import CameraAltIcon from "@mui/icons-material/CameraAlt";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { Button, FormHelperText, Stack, Typography, useMediaQuery } from "@mui/material";
import { useRef, type ChangeEvent } from "react";
import { ACCEPTED_TYPES, formatFileSize, validateDocumentFile } from "./documentFile";

interface DocumentFilePickerProps {
  file: File | null;
  /** Message à afficher sous le sélecteur (contrôle avant envoi ou champ manquant). */
  error: string | null;
  onChange: (file: File | null, error: string | null) => void;
}

/** Choix du fichier ; sur appareil tactile, un second bouton ouvre directement l'appareil photo. */
export default function DocumentFilePicker({ file, error, onChange }: DocumentFilePickerProps) {
  const touch = useMediaQuery("(pointer: coarse)");
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!picked) return;
    const problem = validateDocumentFile(picked);
    onChange(problem ? null : picked, problem);
  };

  return (
    <Stack gap={1}>
      <Stack direction="row" gap={1} flexWrap="wrap">
        <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => fileInput.current?.click()} sx={{ minHeight: 44 }}>
          Choisir un fichier
        </Button>
        {touch && (
          <Button variant="outlined" startIcon={<CameraAltIcon />} onClick={() => cameraInput.current?.click()} sx={{ minHeight: 44 }}>
            Prendre une photo
          </Button>
        )}
      </Stack>
      <input ref={fileInput} type="file" hidden accept={ACCEPTED_TYPES} onChange={pick} data-testid="document-file-input" />
      {touch && (
        <input ref={cameraInput} type="file" hidden accept={ACCEPTED_TYPES} capture="environment" onChange={pick} data-testid="document-camera-input" />
      )}
      <FormHelperText sx={{ marginTop: 0 }}>PDF, JPEG ou PNG, 10 Mo max</FormHelperText>
      {file && (
        <Typography variant="body2">
          {file.name} ({formatFileSize(file.size)})
        </Typography>
      )}
      {error && (
        <Typography variant="body2" color="error" role="alert">
          {error}
        </Typography>
      )}
    </Stack>
  );
}
