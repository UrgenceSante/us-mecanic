import { isAxiosError } from "axios";
import { problemMessage } from "../../../shared/api/problemMessage";
import { mileageErrorCode } from "../../mileage/api/mileageErrors";

const messages: Record<string, string> = {
  "document.not_found": "Ce document n'existe plus.",
  "document.category_required": "La catégorie est obligatoire.",
  "document.label_too_long": "Le libellé est limité à 200 caractères.",
  "document.file_required": "Le fichier est obligatoire.",
  "document.file_empty": "Le fichier est vide.",
  "document.file_too_large": "Fichier trop volumineux (10 Mo maximum).",
  "document.file_type_unsupported": "Format non accepté : PDF, JPEG ou PNG uniquement.",
  "document_category.inactive": "Cette catégorie est désactivée : choisissez une catégorie active.",
  "document.expense_not_attachable": "Cette dépense ne peut pas recevoir de facture (utilisation courante ou importée).",
  "intervention.not_found": "Cette intervention n'existe plus.",
  "expense.not_found": "Cette dépense n'existe plus.",
  "vehicle.not_found": "Ce véhicule n'existe plus.",
};

const FALLBACK = "Une erreur est survenue, réessayez.";

/** Message français d'une erreur de document, selon le code métier (repli français, jamais un titre HTTP anglais). */
export function documentErrorMessage(error: unknown): string {
  const code = mileageErrorCode(error);
  if (code && messages[code]) return messages[code];
  if (isAxiosError(error) && error.response) return FALLBACK;
  return problemMessage(error, FALLBACK);
}
