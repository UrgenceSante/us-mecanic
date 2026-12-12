import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VehicleExpenses from "./VehicleExpenses";

const api = vi.hoisted(() => ({ listExpenses: vi.fn() }));
const cats = vi.hoisted(() => ({ listExpenseCategories: vi.fn() }));
vi.mock("../api/expensesApi", () => api);
vi.mock("../api/expenseCategoriesApi", () => cats);
vi.mock("../../documents/api/documentsApi", () => ({ listInvoices: vi.fn().mockResolvedValue([]), addInvoice: vi.fn() }));
vi.mock("../../../hooks/useNotifSnack", () => ({ default: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }) }));

const base = {
  vehicleId: "v1", family: "OneOff", categoryId: "c1", categoryName: "Lavage", label: null,
  source: "Manual", recordedAt: "2026-05-01T10:00:00Z", isPlanned: false, documentCount: 0,
};
const manual = { ...base, id: "e1", date: "2026-05-10", amount: 25.5, documentCount: 3 };
const fuel = { ...base, id: "e2", date: "2026-05-02", amount: 60, source: "Total", family: "Running", documentCount: 0 };
const manualRunning = { ...base, id: "e3", date: "2026-05-03", amount: 10, family: "Running" };

function stubMobile(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  }));
}

function renderExpenses(status: "Active" | "Retired" = "Active") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <VehicleExpenses vehicleId="v1" status={status} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  api.listExpenses.mockResolvedValue([manual, fuel, manualRunning]);
  cats.listExpenseCategories.mockResolvedValue([]);
});

describe("dépenses d'un véhicule sorti du parc", () => {
  it("permet toujours d'ajouter une facture, et affiche « — » sur une ligne sans facture possible", async () => {
    stubMobile(false);
    renderExpenses("Retired");
    expect(await screen.findByRole("button", { name: "Ajouter une facture à la dépense du 10/05/2026" })).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });
});

describe.each([
  ["tableau", false],
  ["cartes mobiles", true],
])("factures des dépenses (%s)", (_name, mobile) => {
  beforeEach(() => stubMobile(mobile));

  it("affiche l'indicateur et l'ajout sur une dépense ponctuelle manuelle", async () => {
    renderExpenses();
    expect(await screen.findByRole("button", { name: "3 factures" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ajouter une facture à la dépense du 10/05/2026" })).toBeInTheDocument();
  });

  it("ne propose pas l'ajout sur une dépense d'utilisation courante ou importée", async () => {
    renderExpenses();
    await screen.findByRole("button", { name: "3 factures" });
    expect(screen.queryByRole("button", { name: /Ajouter une facture à la dépense du 02\/05\/2026/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Ajouter une facture à la dépense du 03\/05\/2026/ })).toBeNull();
    expect(screen.getAllByRole("button", { name: /^Ajouter une facture/ })).toHaveLength(1);
  });

  it("précise « et ses 3 documents » avant de supprimer", async () => {
    renderExpenses();
    fireEvent.click(await screen.findByRole("button", { name: "Supprimer la dépense du 10/05/2026" }));
    expect(screen.getByText(/du 10\/05\/2026 et ses 3 documents \?/)).toBeInTheDocument();
  });
});
