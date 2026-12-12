import { addInvoice } from "../../documents/api/documentsApi";
import type { DeadlineCompletionInput } from "../types/vehicleDeadline";
import { completeVehicleDeadline } from "./vehicleDeadlinesApi";

export interface CompletionResult {
  /** Le justificatif n'a pas pu être joint : la réalisation, elle, est enregistrée. */
  receiptFailed: boolean;
}

export const RECEIPT_FAILED_MESSAGE =
  "Échéance enregistrée, mais le justificatif n'a pas pu être joint : ajoutez-le depuis le carnet d'entretien.";

/**
 * Réalise l'échéance, puis joint le justificatif comme facture de l'intervention créée. Un échec de l'envoi ne fait
 * pas échouer la réalisation (déjà enregistrée) : il est signalé dans le résultat.
 */
export async function completeWithReceipt(
  vehicleId: string,
  deadlineId: string,
  input: DeadlineCompletionInput,
  receipt: File | null,
): Promise<CompletionResult> {
  const completed = await completeVehicleDeadline(vehicleId, deadlineId, input);
  if (!receipt) return { receiptFailed: false };
  try {
    if (!completed.interventionId) throw new Error("Intervention créée introuvable");
    await addInvoice(vehicleId, { kind: "intervention", id: completed.interventionId }, { file: receipt, categoryId: null, label: "" });
    return { receiptFailed: false };
  } catch {
    return { receiptFailed: true };
  }
}
