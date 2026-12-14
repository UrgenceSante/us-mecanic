export const PUSH_EVENT_TYPES = [
  { value: "DeadlineApproaching", label: "Échéance proche" },
  { value: "DeadlineOverdue", label: "Échéance dépassée" },
  { value: "ProblemReported", label: "Problème signalé" },
  { value: "ProblemImmobilizing", label: "Problème immobilisant" },
  { value: "ActionOverdue", label: "Action en retard" },
] as const;

export type PushEventType = (typeof PUSH_EVENT_TYPES)[number]["value"];

export const ALL_EVENT_TYPES: PushEventType[] = PUSH_EVENT_TYPES.map(
  (t) => t.value,
);

export const LABEL_MAX_LENGTH = 50;

/** Abonnement de l'appareil tel que renvoyé par l'API (jamais d'endpoint ni de clés). */
export interface PushSubscriptionInfo {
  id: string;
  label: string | null;
  browser: string | null;
  os: string | null;
  eventTypes: PushEventType[];
  /** Vide = toutes les sociétés. */
  companyIds: string[];
}

export interface VapidPublicKey {
  enabled: boolean;
  publicKey: string | null;
}

/** Réglages saisis par le gestionnaire pour cet appareil. */
export interface PushSettings {
  label: string;
  eventTypes: PushEventType[];
  companyIds: string[];
}

/** Abonnement navigateur (PushSubscription.toJSON) envoyé à l'API. */
export interface BrowserSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export const DEFAULT_SETTINGS: PushSettings = {
  label: "",
  eventTypes: ALL_EVENT_TYPES,
  companyIds: [],
};

/** Une saisie est valide avec au moins un type, et au moins une société si le filtre société est actif. */
export function isSettingsValid(
  settings: PushSettings,
  selecting: boolean,
): boolean {
  return (
    settings.eventTypes.length > 0 &&
    (!selecting || settings.companyIds.length > 0)
  );
}
