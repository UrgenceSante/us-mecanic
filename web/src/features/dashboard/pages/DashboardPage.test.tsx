import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "./DashboardPage";

const api = vi.hoisted(() => ({ listDashboardDeadlines: vi.fn() }));
const vehiclesApi = vi.hoisted(() => ({ listVehicles: vi.fn() }));
const typesApi = vi.hoisted(() => ({ listDeadlineTypes: vi.fn() }));
const vehicleTypesApi = vi.hoisted(() => ({ listVehicleTypes: vi.fn() }));
const companiesApi = vi.hoisted(() => ({ listCompanies: vi.fn() }));
const deadlinesApi = vi.hoisted(() => ({ completeVehicleDeadline: vi.fn() }));
vi.mock("../api/dashboardApi", () => api);
vi.mock("../../vehicles/api/vehiclesApi", () => vehiclesApi);
vi.mock("../../deadline-types/api/deadlineTypesApi", () => typesApi);
vi.mock("../../vehicle-types/api/vehicleTypesApi", () => vehicleTypesApi);
vi.mock("../../companies/api/companiesApi", () => companiesApi);
vi.mock("../../vehicle-deadlines/api/vehicleDeadlinesApi", () => deadlinesApi);
vi.mock("../../issues/components/DashboardProblems", () => ({ default: () => <div>Liste des problèmes</div> }));
vi.mock("../../../hooks/useNotifSnack", () => ({
  default: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));

const rows = [
  {
    id: "d1",
    vehicle: { id: "v1", licensePlate: "AB-123-CD", internalNumber: null, typeId: null, typeName: null },
    deadlineType: { id: "t1", name: "Vidange" },
    status: "Overdue",
    dueDate: null,
    dueKm: 80000,
    currentKm: 85000,
  },
  {
    id: "d2",
    vehicle: { id: "v2", licensePlate: "EF-456-GH", internalNumber: "A12", typeId: null, typeName: null },
    deadlineType: { id: "t2", name: "Contrôle technique" },
    status: "DueSoon",
    dueDate: "2026-12-01",
    dueKm: null,
    currentKm: null,
  },
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.listDashboardDeadlines.mockResolvedValue(rows);
    vehiclesApi.listVehicles.mockResolvedValue([{ id: "v1", licensePlate: "AB-123-CD" }]);
    typesApi.listDeadlineTypes.mockResolvedValue([{ id: "t1", name: "Vidange", isActive: true }]);
    vehicleTypesApi.listVehicleTypes.mockResolvedValue([]);
    companiesApi.listCompanies.mockResolvedValue([
      { id: "c1", name: "Ambulances Nord", isActive: true },
      { id: "c2", name: "Ancienne société", isActive: false },
    ]);
  });

  it("affiche les échéances, leur statut et un lien vers la fiche véhicule", async () => {
    renderPage();
    const link = await screen.findByRole("link", { name: "AB-123-CD" });
    expect(link).toHaveAttribute("href", "/vehicles/v1");
    expect(screen.getByText("Dépassée")).toBeInTheDocument();
    expect(screen.getByText("Proche")).toBeInTheDocument();
    expect(screen.getByText("Contrôle technique")).toBeInTheDocument();
    expect(screen.getByText("85 000 km")).toBeInTheDocument();
    expect(screen.getByText("01/12/2026")).toBeInTheDocument();
  });

  it("affiche l'alerte de succès quand il n'y a aucune échéance et aucun filtre", async () => {
    api.listDashboardDeadlines.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("Rien d'urgent : toutes les échéances sont à jour")).toBeInTheDocument();
  });

  it("affiche un message neutre quand les filtres ne donnent aucun résultat", async () => {
    renderPage();
    await screen.findByText("Vidange");
    api.listDashboardDeadlines.mockResolvedValue([]);
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Statut" }));
    fireEvent.click(within(await screen.findByRole("listbox")).getByText("Dépassée"));
    expect(await screen.findByText("Aucune échéance ne correspond aux filtres")).toBeInTheDocument();
    expect(screen.queryByText(/Rien d'urgent/)).toBeNull();
  });

  it("relie les onglets à leur panneau (rôles ARIA)", async () => {
    renderPage();
    await screen.findByText("Vidange");
    const tab = screen.getByRole("tab", { name: "Échéances" });
    expect(screen.getByRole("tabpanel", { name: "Échéances" })).toHaveAttribute("id", tab.getAttribute("aria-controls"));
  });

  it("regroupe les échéances sous des titres h2 avec leur compteur", async () => {
    renderPage();
    expect(await screen.findByRole("heading", { level: 2, name: "Dépassées (1)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Proches (1)" })).toBeInTheDocument();
  });

  it("transmet les filtres à l'API", async () => {
    renderPage();
    await screen.findByText("Vidange");
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Statut" }));
    fireEvent.click(within(await screen.findByRole("listbox")).getByText("Dépassée"));
    await waitFor(() =>
      expect(api.listDashboardDeadlines).toHaveBeenLastCalledWith(expect.objectContaining({ status: "Overdue" })),
    );
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Véhicule" }));
    fireEvent.click(within(await screen.findByRole("listbox")).getByText("AB-123-CD"));
    await waitFor(() =>
      expect(api.listDashboardDeadlines).toHaveBeenLastCalledWith({
        vehicleId: "v1",
        vehicleTypeId: "",
        deadlineTypeId: "",
        companyId: "",
        status: "Overdue",
      }),
    );
  });

  it("filtre par société, y compris désactivée, et garde le message neutre sans résultat", async () => {
    renderPage();
    await screen.findByText("Vidange");
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Société" }));
    const options = within(await screen.findByRole("listbox"));
    expect(options.queryByText("À renseigner")).not.toBeInTheDocument();
    api.listDashboardDeadlines.mockResolvedValue([]);
    fireEvent.click(options.getByText("Ancienne société (désactivée)"));
    await waitFor(() =>
      expect(api.listDashboardDeadlines).toHaveBeenLastCalledWith(expect.objectContaining({ companyId: "c2" })),
    );
    expect(await screen.findByText("Aucune échéance ne correspond aux filtres")).toBeInTheDocument();
    api.listDashboardDeadlines.mockResolvedValue([]);
    fireEvent.click(screen.getByRole("button", { name: "Réinitialiser les filtres" }));
    await waitFor(() =>
      expect(api.listDashboardDeadlines).toHaveBeenLastCalledWith(expect.objectContaining({ companyId: "" })),
    );
    expect(screen.getByRole("combobox", { name: "Société" })).not.toHaveTextContent("Ancienne");
  });

  it("explique la règle du filtre Société", async () => {
    renderPage();
    await screen.findByText("Vidange");
    const combobox = screen.getByRole("combobox", { name: "Société" });
    const help = screen.getByText("Véhicules dont la société est propriétaire ou utilisatrice actuelle");
    expect(combobox.getAttribute("aria-describedby")).toBe(help.id);
  });

  it("marque une échéance réalisée avec le km obligatoire", async () => {
    deadlinesApi.completeVehicleDeadline.mockResolvedValue({});
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Marquer réalisée : Vidange AB-123-CD" }));
    expect(screen.getByLabelText(/Kilométrage/)).toBeRequired();
    expect(screen.getByLabelText(/Kilométrage/)).toHaveValue(85000);
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() =>
      expect(deadlinesApi.completeVehicleDeadline).toHaveBeenCalledWith(
        "v1",
        "d1",
        expect.objectContaining({ kilometers: 85000 }),
      ),
    );
    await waitFor(() => expect(api.listDashboardDeadlines).toHaveBeenCalledTimes(2));
  });

  it("affiche la liste des problèmes dans l'onglet Problèmes", async () => {
    renderPage();
    await screen.findByText("Vidange");
    fireEvent.click(screen.getByRole("tab", { name: "Problèmes" }));
    expect(screen.getByText("Liste des problèmes")).toBeInTheDocument();
  });
});
