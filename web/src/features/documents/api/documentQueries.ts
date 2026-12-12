import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { expenseKeys } from "../../costs/api/expenseKeys";
import { interventionKeys } from "../../maintenance/api/interventionKeys";
import type { DocumentUpload, InvoiceTarget } from "../types/document";
import { addDocument, addInvoice, deleteDocument, listDocuments, listInvoices } from "./documentsApi";

export const documentKeys = {
  list: (vehicleId: string, categoryId: string | null, invoicesOnly: boolean) =>
    ["documents", vehicleId, { categoryId, invoicesOnly }] as const,
  invoices: (vehicleId: string, target: InvoiceTarget) => ["documents", vehicleId, "invoices", target.kind, target.id] as const,
  vehicle: (vehicleId: string) => ["documents", vehicleId] as const,
};

export function useDocuments(vehicleId: string, categoryId: string | null, invoicesOnly = false) {
  return useQuery({
    queryKey: documentKeys.list(vehicleId, categoryId, invoicesOnly),
    queryFn: () => listDocuments(vehicleId, categoryId, invoicesOnly),
    enabled: vehicleId !== "",
  });
}

export function useInvoices(vehicleId: string, target: InvoiceTarget) {
  return useQuery({
    queryKey: documentKeys.invoices(vehicleId, target),
    queryFn: () => listInvoices(vehicleId, target),
    enabled: vehicleId !== "",
  });
}

/** Documents du véhicule, et carnet et dépenses (leur `documentCount` change avec une facture). */
function useInvalidateDocuments(vehicleId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: documentKeys.vehicle(vehicleId) }),
      queryClient.invalidateQueries({ queryKey: interventionKeys.list(vehicleId) }),
      queryClient.invalidateQueries({ queryKey: expenseKeys.list(vehicleId) }),
    ]);
}

export function useAddDocument(vehicleId: string) {
  const onSuccess = useInvalidateDocuments(vehicleId);
  return useMutation({ mutationFn: (upload: DocumentUpload) => addDocument(vehicleId, upload), onSuccess });
}

export function useAddInvoice(vehicleId: string, target: InvoiceTarget) {
  const onSuccess = useInvalidateDocuments(vehicleId);
  return useMutation({ mutationFn: (upload: DocumentUpload) => addInvoice(vehicleId, target, upload), onSuccess });
}

export function useDeleteDocument(vehicleId: string) {
  const onSuccess = useInvalidateDocuments(vehicleId);
  return useMutation({ mutationFn: (documentId: string) => deleteDocument(vehicleId, documentId), onSuccess });
}
