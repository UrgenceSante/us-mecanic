import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardDeadlines from "./DashboardDeadlines";

const api = vi.hoisted(() => ({ listDashboardDeadlines: vi.fn() }));
const vehiclesApi = vi.hoisted(() => ({ listVehicles: vi.fn() }));
const typesApi = vi.hoisted(() => ({ listDeadlineTypes: vi.fn() }));
const vehicleTypesApi = vi.hoisted(() => ({ listVehicleTypes: vi.fn() }));
const companiesApi = vi.hoisted(() => ({ listCompanies: vi.fn() }));
const deadlinesApi = vi.hoisted(() => ({ completeVehicleDeadline: vi.fn() }));
const documentsApi = vi.hoisted(() => ({ addInvoice: vi.fn(), listDocuments: vi.fn() }));
const notif = vi.hoisted(() => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), notifyWarning: vi.fn() }));
vi.mock("../api/dashboardApi", () => api);
vi.mock("../../vehicles/api/vehiclesApi", () => vehiclesApi);
vi.mock("../../deadline-types/api/deadlineTypesApi", () => typesApi);
vi.mock("../../vehicle-types/api/vehicleTypesApi", () => vehicleTypesApi);
vi.mock("../../companies/api/companiesApi", () => companiesApi);
vi.mock("../../vehicle-deadlines/api/vehicleDeadlinesApi", () => deadlinesApi);
vi.mock("../../documents/api/documentsApi", () => documentsApi);
vi.mock("../../../hooks/useNotifSnack", () => ({ default: () => notif }));

const row = {
  id: "d2",
  vehicle: { id: "v2", licensePlate: "DM-002-AA", internalNumber: null, typeId: null, typeName: null },
  deadlineType: { id: "t2", name: "Contrôle technique" },
  status: "DueSoon",
  dueDate: "2026-12-01",
  dueKm: null,
  currentKm: null,
};

describe("DashboardDeadlines : justificatif", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.listDashboardDeadlines.mockResolvedValue([row]);
    vehiclesApi.listVehicles.mockResolvedValue([]);
    typesApi.listDeadlineTypes.mockResolvedValue([]);
    vehicleTypesApi.listVehicleTypes.mockResolvedValue([]);
    companiesApi.listCompanies.mockResolvedValue([]);
    documentsApi.listDocuments.mockResolvedValue([]);
    deadlinesApi.completeVehicleDeadline.mockResolvedValue({ id: "d2", interventionId: "i9" });
  });

  it("échec de l'envoi : avertissement avec la plaque du véhicule", async () => {
    documentsApi.addInvoice.mockRejectedValue(new Error("réseau"));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <DashboardDeadlines />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Marquer réalisée : Contrôle technique DM-002-AA" }));
    const file = new File(["%PDF"], "pv.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByTestId("document-file-input"), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitFor(() =>
      expect(notif.notifyWarning).toHaveBeenCalledWith(
        "Échéance réalisée ; le document n'a pas pu être joint, ajoutez-le depuis le carnet d'entretien. (DM-002-AA)",
        10000,
      ),
    );
    expect(notif.notifySuccess).not.toHaveBeenCalled();
  });
});
