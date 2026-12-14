export type PushEventType =
  | "DeadlineApproaching"
  | "DeadlineOverdue"
  | "ProblemReported"
  | "ProblemImmobilizing"
  | "ActionOverdue";

/** Abonnement tel qu'exposé par l'API : ni endpoint, ni clés, ni identifiant d'utilisateur. */
export interface PushSubscription {
  id: string;
  label: string | null;
  browser: string | null;
  os: string | null;
  eventTypes: PushEventType[];
  /** Vide : toutes les sociétés. */
  companyIds: string[];
  createdAt: string;
  updatedAt: string;
  lastSuccessAt: string | null;
}
