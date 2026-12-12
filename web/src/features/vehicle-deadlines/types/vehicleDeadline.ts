export type DeadlineStatus = "UpToDate" | "DueSoon" | "Overdue";

export interface VehicleDeadline {
  id: string;
  vehicleId: string;
  deadlineTypeId: string;
  typeName: string | null;
  intervalMonths: number | null;
  intervalKm: number | null;
  /** Date ISO AAAA-MM-JJ. */
  lastDoneDate: string | null;
  lastDoneKm: number | null;
  dueDate: string | null;
  dueKm: number | null;
  isClosed: boolean;
  /** Null pour une échéance close. */
  status: DeadlineStatus | null;
  /** Seulement dans la réponse d'une réalisation : l'intervention créée. */
  interventionId?: string | null;
}

export interface VehicleDeadlineInput {
  deadlineTypeId: string;
  intervalMonths: number | null;
  intervalKm: number | null;
  lastDoneDate: string | null;
  lastDoneKm: number | null;
  dueDate: string | null;
  dueKm: number | null;
}

export interface DeadlineCompletionInput {
  date: string;
  kilometers: number | null;
  garageId: string | null;
  amount: number | null;
  comment: string | null;
  reason: string | null;
  confirmHighMileage: boolean;
}

export const deadlineStatusLabels: Record<DeadlineStatus, string> = {
  UpToDate: "À jour",
  DueSoon: "Proche",
  Overdue: "Dépassée",
};
