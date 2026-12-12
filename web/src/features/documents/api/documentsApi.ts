import { isAxiosError } from "axios";
import { apiClient } from "../../../api/client";
import type { DocumentUpload, InvoiceTarget, VehicleDocument } from "../types/document";

/** Un envoi de 10 Mo sur une connexion mobile dépasse le délai par défaut du client. */
const TRANSFER_TIMEOUT_MS = 120000;

const base = (vehicleId: string) => `api/vehicles/${vehicleId}/documents`;

const invoicesBase = (vehicleId: string, target: InvoiceTarget) =>
  `api/vehicles/${vehicleId}/${target.kind === "intervention" ? "interventions" : "expenses"}/${target.id}/invoices`;

/** `categoryId` et `invoicesOnly` ne se combinent pas : l'API refuse ce cas (une facture n'a pas de catégorie). */
export async function listDocuments(vehicleId: string, categoryId: string | null, invoicesOnly = false): Promise<VehicleDocument[]> {
  const params = invoicesOnly ? { invoicesOnly: true } : categoryId ? { categoryId } : undefined;
  const { data } = await apiClient.get<VehicleDocument[]>(base(vehicleId), { params });
  return data;
}

function uploadForm(upload: DocumentUpload): FormData {
  const form = new FormData();
  form.append("file", upload.file);
  if (upload.categoryId) form.append("categoryId", upload.categoryId);
  if (upload.label.trim() !== "") form.append("label", upload.label.trim());
  return form;
}

export async function addDocument(vehicleId: string, upload: DocumentUpload): Promise<VehicleDocument> {
  const { data } = await apiClient.post<VehicleDocument>(base(vehicleId), uploadForm(upload), { timeout: TRANSFER_TIMEOUT_MS });
  return data;
}

export async function listInvoices(vehicleId: string, target: InvoiceTarget): Promise<VehicleDocument[]> {
  const { data } = await apiClient.get<VehicleDocument[]>(invoicesBase(vehicleId, target));
  return data;
}

export async function addInvoice(vehicleId: string, target: InvoiceTarget, upload: DocumentUpload): Promise<VehicleDocument> {
  const { data } = await apiClient.post<VehicleDocument>(invoicesBase(vehicleId, target), uploadForm(upload), {
    timeout: TRANSFER_TIMEOUT_MS,
  });
  return data;
}

export async function deleteDocument(vehicleId: string, documentId: string): Promise<void> {
  await apiClient.delete(`${base(vehicleId)}/${documentId}`);
}

/** Récupère le contenu avec le jeton (client authentifié) : jamais de jeton dans une URL. */
export async function fetchDocumentContent(vehicleId: string, documentId: string): Promise<Blob> {
  try {
    const { data } = await apiClient.get<Blob>(`${base(vehicleId)}/${documentId}/content`, {
      responseType: "blob",
      timeout: TRANSFER_TIMEOUT_MS,
    });
    return data;
  } catch (error) {
    throw await readBlobProblem(error);
  }
}

/** Avec `responseType: "blob"`, le ProblemDetails d'une erreur arrive en Blob : on le relit en JSON. */
async function readBlobProblem(error: unknown): Promise<unknown> {
  if (isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      error.response.data = JSON.parse(await error.response.data.text());
    } catch {
      // Corps illisible : l'erreur reste telle quelle.
    }
  }
  return error;
}
