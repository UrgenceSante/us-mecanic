import { isAxiosError } from "axios";
import {
  problemMessage,
  type ProblemDetails,
} from "../../../shared/api/problemMessage";

const messages: Record<string, string> = {
  "push.disabled": "Les notifications sont désactivées sur le serveur.",
  "push_subscription.expired":
    "Cet appareil n'est plus abonné : activez de nouveau les notifications.",
  "push.delivery_failed":
    "L'envoi de la notification de test a échoué. Réessayez dans un instant.",
  "push_subscription.label_too_long":
    "Le libellé est trop long (50 caractères au plus).",
};

/** Message français d'une erreur liée aux notifications, selon le code métier. */
export function pushErrorMessage(error: unknown): string {
  const code = isAxiosError<ProblemDetails>(error)
    ? error.response?.data?.code
    : undefined;
  if (code && messages[code]) return messages[code];
  return problemMessage(error);
}
