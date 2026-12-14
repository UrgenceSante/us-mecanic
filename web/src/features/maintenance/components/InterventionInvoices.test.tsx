import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VehicleMaintenanceLog from "./VehicleMaintenanceLog";

const api = vi.hoisted(() => ({ listInterventions: vi.fn(), deleteIntervention: vi.fn() }));
const deadlinesApi = vi.hoisted(() => ({ listVehicleDeadlines: vi.fn() }));
vi.mock("../api/interventionsApi", () => api);
vi.mock("../../vehicle-deadlines/api/vehicleDeadlinesApi", () => deadlinesApi);
vi.mock("../../documents/api/documentsApi", () => ({ listInvoices: vi.fn().mockResolvedValue([]), addInvoice: vi.fn() }));
vi.mock("../../../hooks/useNotifSnack", () => ({ default: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }) }));

const intervention = {
  id: "i1", vehicleId: "v1", date: "2026-05-01", kilometers: 70000, garage: null, work: "Vidange complète",
  amount: 100, recordedAt: "2026-05-01T10:00:00Z", deadlines: [], documentCount: 2,
};

function renderLog(status: "Active" | "Retired" = "Active") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <VehicleMaintenanceLog vehicleId="v1" status={status} currentMileage={75000} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  api.listInterventions.mockResolvedValue([intervention]);
  deadlinesApi.listVehicleDeadlines.mockResolvedValue([]);
});

describe("factures dans le carnet d'entretien", () => {
  it("affiche l'indicateur et l'action d'ajout sur la ligne", async () => {
    renderLog();
    expect(await screen.findByRole("button", { name: "2 factures" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ajouter une facture à l'intervention du 01/05/2026" })).toBeInTheDocument();
  });

  it("garde l'ajout de facture pour un véhicule sorti du parc", async () => {
    renderLog("Retired");
    expect(await screen.findByRole("button", { name: "Ajouter une facture à l'intervention du 01/05/2026" })).toBeInTheDocument();
  });

  it("précise « et ses 2 documents » dans la confirmation de suppression", async () => {
    renderLog();
    fireEvent.click(await screen.findByRole("button", { name: "Supprimer l'intervention du 01/05/2026" }));
    expect(screen.getByText(/\(Vidange complète\) et ses 2 documents \?/)).toBeInTheDocument();
  });

  it("n'ajoute rien à la confirmation sans document", async () => {
    api.listInterventions.mockResolvedValue([{ ...intervention, documentCount: 0 }]);
    renderLog();
    fireEvent.click(await screen.findByRole("button", { name: "Supprimer l'intervention du 01/05/2026" }));
    expect(screen.getByText(/\(Vidange complète\) \?/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /facture/ })).toBeNull();
  });
});
