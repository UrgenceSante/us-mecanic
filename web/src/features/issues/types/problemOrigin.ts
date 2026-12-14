/** Page d'où l'on vient d'ouvrir un problème, transmise dans l'état de navigation pour le lien « retour ». */
export interface ProblemOrigin {
  to: string;
  label: string;
}

export const dashboardOrigin: ProblemOrigin = { to: "/", label: "Tableau de bord" };

export const vehicleOrigin = (vehicleId: string): ProblemOrigin => ({ to: `/vehicles/${vehicleId}`, label: "Fiche du véhicule" });

/** Origine lue dans l'état de navigation ; le tableau de bord par défaut (accès direct, lien partagé). */
export function originFromState(state: unknown): ProblemOrigin {
  const origin = (state as { origin?: Partial<ProblemOrigin> } | null)?.origin;
  return typeof origin?.to === "string" && typeof origin.label === "string" ? { to: origin.to, label: origin.label } : dashboardOrigin;
}
