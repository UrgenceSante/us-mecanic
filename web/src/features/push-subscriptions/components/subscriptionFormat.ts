import { formatParisDate } from "../../../shared/format/formatParisDate";
import type { PushEventType, PushSubscription } from "../types/pushSubscription";

export const eventTypeLabels: Record<PushEventType, string> = {
  DeadlineApproaching: "Échéance proche",
  DeadlineOverdue: "Échéance dépassée",
  ProblemReported: "Problème signalé",
  ProblemImmobilizing: "Problème immobilisant",
  ActionOverdue: "Action en retard",
};

/** Nom de l'appareil pour l'affichage et les confirmations. */
export function deviceName(subscription: PushSubscription): string {
  return subscription.label?.trim() || "Appareil sans libellé";
}

/** « Chrome sur Android », ou « Inconnu » quand le navigateur n'a pas pu être déduit. */
export function deviceSystem(subscription: PushSubscription): string {
  const { browser, os } = subscription;
  if (browser && os) return `${browser} sur ${os}`;
  return browser ?? os ?? "Inconnu";
}

export function formatLastSuccess(subscription: PushSubscription): string {
  return subscription.lastSuccessAt ? formatParisDate(subscription.lastSuccessAt) : "Jamais";
}

/** Résumé des filtres : types d'événement et sociétés (toutes quand la liste est vide). */
export function filtersSummary(subscription: PushSubscription, companyNames: Map<string, string>): string {
  const types = subscription.eventTypes.length
    ? subscription.eventTypes.map((t) => eventTypeLabels[t] ?? t).join(", ")
    : "Aucun type d'événement";
  const companies = subscription.companyIds.length
    ? subscription.companyIds.map((id) => companyNames.get(id) ?? "Société inconnue").join(", ")
    : "Toutes les sociétés";
  return `${types} — ${companies}`;
}
