export interface VehicleDocument {
  id: string;
  vehicleId: string;
  categoryId: string | null;
  interventionId: string | null;
  expenseId: string | null;
  label: string | null;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  addedAt: string;
  /** Facture seulement, dans la liste du véhicule : « Facture — intervention du JJ/MM/AAAA ». */
  attachmentLabel?: string | null;
  attachmentDate?: string | null;
}

export interface DocumentUpload {
  file: File;
  /** Absente pour une facture (rattachée à une intervention ou à une dépense). */
  categoryId: string | null;
  label: string;
}

/** Intervention ou dépense qui porte des factures. */
export interface InvoiceTarget {
  kind: "intervention" | "expense";
  id: string;
}

/** Nom affiché : libellé, à défaut nom du fichier d'origine. */
export function documentDisplayName(document: VehicleDocument): string {
  return document.label?.trim() || document.fileName;
}

/** Suite de la confirmation de suppression d'une intervention ou d'une dépense : « et ses 2 documents » quand il y en a. */
export function withDocuments(count: number | undefined): string {
  if (!count) return "";
  return count === 1 ? " et son document" : ` et ses ${count} documents`;
}
